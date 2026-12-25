// node tests/falls-profile.mjs [path/to/previous-checkout]
// Each waterfall and checkout gets a fresh Node process, including Three's
// first use. Measure the generator only. No driver, textures or shader work.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as T from 'three'
import { FALLS } from '../src/world/caverns.js'
import { basins } from '../src/world/fallbanks.js'

function digest(root) {
  const hash = createHash('sha256')
  const positions = new Set()
  let vertices = 0, indices = 0
  root.updateMatrixWorld(true)
  root.traverse(object => {
    if (!object.isMesh && !object.isPoints) return
    const g = object.geometry
    // The soft cutaway shares the solid bank's vertex data, with its own
    // index. Check both draw ranges and all bytes, including spray motion.
    if (!positions.has(g.attributes.position)) vertices += g.attributes.position.count
    positions.add(g.attributes.position)
    indices += g.index?.count ?? 0
    hash.update(JSON.stringify([object.type, object.visible, object.matrixWorld.elements,
      g.groups, g.drawRange, g.boundingBox, g.boundingSphere]))
    const attributes = { ...g.attributes, index: g.index }
    for (const key of Object.keys(attributes).sort()) {
      const a = attributes[key]
      if (!a) continue
      hash.update(JSON.stringify([key, a.array.constructor.name, a.itemSize, a.count, a.normalized]))
      hash.update(a.array)
    }
  })
  assert.ok(vertices && indices)
  return { vertices, indices, sha256: hash.digest('hex') }
}

const rounded = n => +n.toFixed(2)
async function sample(path, index) {
  const { cataracts } = await import(pathToFileURL(resolve(path, 'src/render/world/cascade.js')))
  const { x, z } = basins[index]
  const sprite = () => new T.Sprite(new T.SpriteMaterial())
  const results = []
  let geometry
  for (let trial = 0; trial < 5; trial++) {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera()
    let root
    const update = cataracts(scene, () => new T.Texture(), sprite, sprite, { value: 0 }, { value: null },
      group => { root = group }, camera)
    const work = update.prepare(x, z)
    let steps = 0, cpu = 0, max = 0
    for (;;) {
      const start = performance.now()
      const { done } = work.next()
      const ms = performance.now() - start
      cpu += ms
      steps++
      max = Math.max(max, ms)
      if (done) break
    }
    results.push({ steps, cpu: rounded(cpu), max: rounded(max) })
    assert.ok(root && !root.parent && !scene.children.length)
    camera.position.set(x + 6, 2.8, z - 5)
    update(x + 8, z + 2, 1)
    assert.equal(root.parent, scene)
    assert.ok(root.children.some(piece => piece.children[0]?.visible), 'Missing ledge cutaway')
    const current = digest(root)
    geometry ??= current
    assert.deepEqual(current, geometry, 'Waterfall geometry changed on repeat')
  }
  return { fall: FALLS[index].name, ...geometry, results }
}

function run(path, label) {
  return FALLS.map((_, index) => {
    const output = execFileSync(process.execPath, [process.argv[1], '--sample', path, String(index)])
    const { results, ...geometry } = JSON.parse(output)
    console.log(JSON.stringify({ label, ...geometry, results }))
    return geometry
  })
}
if (process.argv[2] === '--sample') {
  console.log(JSON.stringify(await sample(process.argv[3], Number(process.argv[4]))))
} else {
  const before = process.argv[2] && run(process.argv[2], 'reference')
  const current = run('.', 'current')
  if (before) assert.deepEqual(current, before, 'Waterfall geometry or cutaway drifted')
}
