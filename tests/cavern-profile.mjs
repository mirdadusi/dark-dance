// Run from the checkout with node tests/cavern-profile.mjs [path/to/previous-checkout].
// Time generator slices independently from the WebGL renderer, transport and GPU.
// The temporary task boundary runs one browser-style port message per setImmediate.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as T from 'three'
import { CAVES } from '../src/world/caverns.js'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
T.ImageLoader.prototype.load = () => undefined
let tasks
globalThis.MessageChannel = class {
  constructor() {
    const port = () => ({
      close() {},
      postMessage() {
        setImmediate(() => {
          const start = performance.now()
          this.onmessage({ target: this })
          tasks.push(performance.now() - start)
        })
      },
    })
    this.port1 = port()
    this.port2 = port()
  }
}
function digest(root) {
  const hash = createHash('sha256')
  let vertices = 0, indices = 0
  root.traverse(({ geometry: g }) => {
    if (!g?.attributes.color) return
    vertices += g.attributes.position.count
    indices += g.index.count
    for (const attr of [g.index, ...Object.keys(g.attributes).sort().map(key => g.attributes[key])]) {
      hash.update(attr.array.constructor.name)
      hash.update(attr.array)
    }
    hash.update(JSON.stringify(g.boundingSphere))
  })
  return { vertices, indices, sha256: hash.digest('hex') }
}
const rounded = n => +n.toFixed(2)
async function run(path, label) {
  const { createGrotto } = await import(pathToFileURL(resolve(path, 'src/render/world/grotto.js')))
  const all = []
  for (const cave of CAVES) {
    const results = []
    let geometry
    for (let trial = 0; trial < 5; trial++) {
      const scene = new T.Scene()
      let root
      const grotto = createGrotto(scene, new T.PerspectiveCamera(), next => { root = next })
      tasks = []
      await grotto.prime(cave.cx, cave.entryZ)
      assert.equal(scene.children.length, 0)
      assert.ok(root && tasks.length)
      const current = digest(root)
      if (!geometry) geometry = current
      assert.deepEqual(current, geometry)
      grotto(cave.cx, cave.entryZ, 0, {}, {})
      assert.equal(root.parent, scene)
      results.push({ tasks: tasks.length, cpu: rounded(tasks.reduce((a, b) => a + b, 0)), max: rounded(Math.max(...tasks)) })
    }
    console.log(JSON.stringify({ label, cave: cave.name, ...geometry, results }))
    all.push(geometry)
  }
  return all
}
const before = process.argv[2] && await run(process.argv[2], 'reference')
const current = await run('.', 'current')
if (before) assert.deepEqual(current, before, 'Cavern geometry or bounds drifted')
