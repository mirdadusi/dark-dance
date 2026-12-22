// Run once with --cold and again without it, each in a fresh Node process:
// node --expose-gc tests/streaming-profile.mjs [--cold]
// Measures JavaScript only. No WebGL, canvas rasterization or image decoding.
import * as T from 'three'
import { createWorld, join } from '../src/core/sim.js'
import { createWilds } from '../src/render/world/wilds.js'
import { createArchitecture } from '../src/render/world/architecture.js'
import { BUILDINGS } from '../src/world/houses.js'
import { DUNGEONS } from '../src/world/places.js'

const cold = process.argv.includes('--cold')
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
globalThis.matchMedia = () => ({ matches: false })
T.TextureLoader.prototype.load = () => new T.Texture()
const { createRealm } = await import('../src/render/realm.js')
const camera = new T.PerspectiveCamera(39, 1, 0.25, 92)
const world = createWorld()
join(world, 'me', 'Moss')
const elapsed = (start) => Number((performance.now() - start).toFixed(2))

async function arrival() {
  const update = createRealm(new T.Scene(), camera, {})
  let start = performance.now()
  if (!cold) await update.prepare(0, 0)
  const prepareMs = elapsed(start)
  start = performance.now()
  update(0, 0, 1, world, null, world.players.me, { kind: 'clear', intensity: 0 })
  return { prepareMs, firstUpdateMs: elapsed(start) }
}

function doors() {
  const scene = new T.Scene()
  const step = createArchitecture(
    scene,
    () => null,
    () => new T.Sprite(),
    () => new T.Mesh(),
    camera,
  )
  return [BUILDINGS[0], DUNGEONS[0]].map((hall) => {
    const { x, z, cx, name } = hall
    const frames = []
    for (let i = 0; i < (cold ? 1 : 90); ++i) {
      const now = performance.now()
      step(x, z, i / 30, world, { x, z })
      frames.push(elapsed(now))
    }
    const now = performance.now()
    step(cx, 0, 3, world, { x: cx, z: 0 })
    const entryMs = elapsed(now)
    let triangles = 0
    scene.traverseVisible((mesh) => {
      if (mesh.geometry?.attributes.plot) triangles += mesh.geometry.index.count / 3
    })
    return { name, entryMs, triangles, peakApproachMs: Math.max(...frames) }
  })
}

function memory() {
  // Allow finalization of array buffers from discarded sectors.
  for (let i = 0; i < 4; ++i) global.gc?.()
  const { heapUsed, arrayBuffers } = process.memoryUsage()
  return heapUsed + arrayBuffers
}

function forest() {
  const eye = new T.PerspectiveCamera(72, 1.45, 0.1, 95)
  const scene = new T.Scene()
  const update = createWilds(scene, eye, () => null)
  const start = memory(),
    frames = [],
    counts = []
  for (let i = 0; i < 1000; ++i) {
    const x = i < 125 ? 0 : Math.min(i - 125, 1000 - i) * 0.5
    const z = -x * 0.55
    eye.position.set(x, 7, z + 5)
    eye.lookAt(x + Math.sin(i / 50) * 6, 1, z)
    eye.updateMatrixWorld()
    const now = performance.now()
    update(x, z, i * 0.04)
    frames.push(elapsed(now))
    if ([100, 300, 450, 970].includes(i))
      counts.push(scene.children.reduce((sum, mesh) => sum + mesh.count, 0))
  }
  frames.sort((a, b) => a - b)
  const retainedMiB = global.gc ? Number(((memory() - start) / 2 ** 20).toFixed(2)) : null
  update(0, 0, 0) // Keep the sector cache live through the memory sample.
  return { p50Ms: frames[500], p99Ms: frames[990], retainedMiB, counts }
}

console.log(JSON.stringify({ cold, arrival: await arrival(), doors: doors(), forest: forest() }, null, 2))
