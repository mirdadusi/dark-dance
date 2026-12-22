// The release archive and the notices check use the same deliberately selected
// preview list. Other local renders in previews/ stay out of distribution.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

export const inventory = JSON.parse(readFileSync(new URL('./asset-rights.json', import.meta.url), 'utf8'))
export function previewFiles(manifest) {
  const keys = Object.keys(manifest.assets).filter(path => path.startsWith('previews/'))
  for (const path of keys) {
    assert.match(path, /^previews\/(?:[\w-]+\/)*[\w-]+\.(?:jpg|jpeg|png|webp|mp4|webm)$/i)
  }
  return keys
}

// Outside known source and configuration files, require individual review even
// for unknown extensions. Never enumerate player files or unselected renders.
function* media(root, directory) {
  for (const file of readdirSync(join(root, directory), { withFileTypes: true })) {
    const path = directory + '/' + file.name
    if (['.DS_Store', 'xcuserdata', 'DerivedData', 'build'].includes(file.name)) continue
    if (file.isDirectory()) yield* media(root, path)
    else if (
      file.isSymbolicLink() ||
      path.startsWith('public/assets/') ||
      path.startsWith('src/portraits/') ||
      !/\.(?:[mc]?js|css|html|jsonl?|md|txt|xml|sh|py|plist|pbxproj|xcprivacy|swift|java|webmanifest)$/i.test(file.name)
    ) yield path
  }
}

export function checkAssets(root, manifest = inventory) {
  const base = realpathSync(root)
  const paths = previewFiles(manifest)
  for (const directory of ['public', 'src', 'mobile', 'tests', 'tools', 'vault'])
    paths.push(...media(root, directory))
  for (const path of paths) {
    const record = manifest.assets[path]
    assert(record, 'Unreviewed asset ' + path)
    const source = manifest.sources[record.source]
    assert(source?.origin && source.evidence && source.terms, 'Missing source evidence for ' + path)
    for (const use of ['commercial', 'redistribution']) {
      assert(['documented', 'review'].includes(source[use]), 'Missing ' + use + ' review for ' + path)
    }
    const file = realpathSync(join(root, path))
    // Two iOS icon paths intentionally alias the same original crest files.
    const target = relative(base, file).split(sep).join('/')
    assert(!target.startsWith('../') && manifest.assets[target]?.sha256 === record.sha256,
      'Unreviewed asset target ' + path)
    assert(statSync(file).isFile(), 'Expected regular file ' + path)
    const sha256 = createHash('sha256').update(readFileSync(file)).digest('hex')
    assert.equal(sha256, record.sha256, 'Changed asset, review provenance and digest for ' + path)
  }
  const found = new Set(paths)
  for (const path of Object.keys(manifest.assets)) assert(found.has(path), 'Missing asset ' + path)
  return paths
}

// Vite has production dependencies that are only used by tooling. The npm
// "dev" flag alone does not distinguish shipped code from platform binaries.
export function checkComponents(packages, manifest, runtime) {
  const names = new Set(runtime)
  const direct = Object.keys(packages[''].dependencies)
  assert.deepEqual([...names].sort(), direct.sort(), 'Review direct runtime dependencies')
  const seen = new Set()
  for (const [path, pkg] of Object.entries(packages)) {
    if (!path) continue
    const name = path.split('node_modules/').pop()
    const record = manifest.components[path]
    assert(record, 'Unreviewed dependency ' + path)
    const scope = names.has(name) ? 'runtime' : 'tool'
    assert.equal(record.scope, scope, 'Review runtime use of ' + path)
    assert.equal(record.license, pkg.license, 'Review license for ' + path)
    assert.equal(record.version, pkg.version, 'Review dependency version for ' + path)
    seen.add(path)
  }
  for (const path of Object.keys(manifest.components)) assert(seen.has(path), 'Missing dependency ' + path)
}
