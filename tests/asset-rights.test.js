import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { isBuiltin } from 'node:module'
import { reachable, sourceGraph } from '../tools/code-atlas.mjs'
import { checkAssets, checkComponents } from '../tools/rights.mjs'

test('file rights reject missing, changed, unclassified and nested unreviewed content', t => {
  const root = mkdtempSync(join(tmpdir(), 'dark-dance-art-'))
  t.after(() => rmSync(root, { force: true, recursive: true }))
  for (const dir of ['public/assets/demo', 'src/props', 'tools', 'vault', 'mobile', 'tests', 'previews'])
    mkdirSync(join(root, dir), { recursive: true })
  const inventory = JSON.parse(readFileSync('tools/asset-rights.json'))
  const sha256 = createHash('sha256').update('reviewed').digest('hex')
  const prop = 'src/props/demo.glb'
  const image = 'previews/demo.jpg'
  inventory.assets = {
    [prop]: { source: 'prism', sha256 },
    [image]: { source: 'preview', sha256 },
  }
  writeFileSync(join(root, image), 'reviewed')
  assert.throws(() => checkAssets(root, inventory), /demo.glb/)
  writeFileSync(join(root, prop), 'reviewed')
  assert.equal(checkAssets(root, inventory).length, 2)
  writeFileSync(join(root, image), 'new artwork')
  assert.throws(() => checkAssets(root, inventory), /demo.jpg/)
  writeFileSync(join(root, image), 'reviewed')
  for (const path of ['public/assets/demo/other.webp', 'public/assets/demo/unknown', 'src/props/walk.fbx']) {
    writeFileSync(join(root, path), 'no reviewed source')
    assert.throws(() => checkAssets(root, inventory), /Unreviewed/)
    rmSync(join(root, path))
  }
  inventory.assets[prop].source = 'unknown'
  assert.throws(() => checkAssets(root, inventory), /source/)
})

test('tool and runtime dependency classification is explicit and versioned', () => {
  const inventory = JSON.parse(readFileSync('tools/asset-rights.json'))
  const { packages } = JSON.parse(readFileSync('package-lock.json'))
  const runtime = Object.keys(packages[''].dependencies)
  checkComponents(packages, inventory, runtime)
  assert.throws(() => checkComponents(packages, inventory, [...runtime, 'playwright']), /runtime/)
  const ws = packages['node_modules/ws']
  packages['node_modules/new-package'] = { ...ws }
  assert.throws(() => checkComponents(packages, inventory, runtime), /new-package/)
  delete packages['node_modules/new-package']
  ws.license = 'unreviewed'
  assert.throws(() => checkComponents(packages, inventory, runtime), /ws/)
})

test('browser, stylesheet and host imports never silently promote a tool to a shipped dependency', () => {
  const graph = sourceGraph()
  const inventory = JSON.parse(readFileSync('tools/asset-rights.json'))
  const shipped = new Set([...reachable(graph, 'src/main.js'), ...reachable(graph, 'server.js')])
  const used = new Set()
  for (const path of shipped) {
    const packages = new Set(graph.get(path)?.packages)
    if (path.endsWith('.css')) {
      for (const [, ref] of readFileSync(path, 'utf8').matchAll(/@import\s+["']([^"']+)["']/g))
        if (!ref.startsWith('.')) packages.add(ref)
    }
    for (const ref of packages) {
      if (isBuiltin(ref)) continue
      const pkg = ref.split('/').slice(0, ref.startsWith('@') ? 2 : 1).join('/')
      assert.equal(inventory.components['node_modules/' + pkg]?.scope, 'runtime', path + ' imports ' + ref)
      used.add(pkg)
    }
  }
  assert.deepEqual([...used].sort(), Object.keys(JSON.parse(readFileSync('package.json')).dependencies).sort())
})
