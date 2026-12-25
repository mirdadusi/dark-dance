// Fixed CPU-only city route. Replay this same file at each revision.
import assert from 'node:assert/strict'
import * as T from 'three'
import { createArchitecture } from '../src/render/world/architecture.js'
import { height } from '../src/world/land.js'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
globalThis.matchMedia = () => ({ matches: true })
T.TextureLoader.prototype.load = () => new T.Texture()
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(54, 1.66, 0.25, 92)
const settings = { mobile: true, quality: .75 }
const step = createArchitecture(scene, () => null, () => new T.Sprite(), () => new T.Group(), camera, undefined, settings)
const light = new T.DirectionalLight()
Object.assign(light.shadow.camera, { left: -22, right: 22, bottom: -22, top: 22, near: .5, far: 88 })
light.shadow.camera.updateProjectionMatrix()
const world = { time: 20, enemies: [], crowns: [], broken: {} }
const originals = new WeakMap()
const timing = process.env.VELTHRAIN_SCENERY_TIMING === '1'
for (const quality of [2, .75]) {
  settings.quality = quality
  settings.mobile = quality < 1
  let triangles = 0, bytes = 0, uploads = 0, draws = 0, shadows = 0, empty = 0
  const times = []
  for (let i = -1; i < (timing ? 640 : 80); i++) {
    const n = Math.max(0, i) % 80, x = -24 - .2 * n, z = 7
    const y = height(x, z), yaw = n * Math.PI / 40
    camera.position.set(x + 8 * Math.sin(yaw), y + 5, z + 8 * Math.cos(yaw))
    camera.lookAt(x, y + 1, z)
    camera.updateMatrixWorld()
    const eye = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    light.position.set(Math.round(x) - 16, 26, Math.round(z) - 15)
    light.target.position.set(Math.round(x), Math.round(y), Math.round(z))
    light.updateMatrixWorld()
    light.target.updateMatrixWorld()
    light.shadow.updateMatrices(light)
    const start = timing ? performance.now() : 0
    step(x, z, n / 30, world, { x, z }, y, i < 0 || settings.mobile ? null : light.shadow.getFrustum())
    if (timing && i >= 160) times.push(performance.now() - start)
    scene.updateMatrixWorld()
    if (timing) {
      scene.traverseVisible(mesh => mesh.geometry?.index?.clearUpdateRanges())
      continue
    }
    scene.traverseVisible(mesh => {
      if (!mesh.isMesh || !mesh.geometry.attributes.plot || mesh.parent.isMesh) return
      const g = mesh.geometry
      const count = Math.min(g.drawRange.count, g.index.count)
      if (!settings.mobile && mesh.castShadow) {
        const { start, count: before } = g.drawRange
        if (!originals.has(mesh)) originals.set(mesh, g.index.array.slice())
        mesh.onBeforeShadow()
        assert.equal(g.drawRange.start, 0)
        assert.equal(Math.min(g.drawRange.count, g.index.count), g.index.count)
        assert.deepEqual(g.index.array, originals.get(mesh))
        mesh.onAfterShadow()
        assert.equal(g.drawRange.start, start)
        assert.equal(g.drawRange.count, before)
        if (i >= 0) {
          shadows++
          if (!count) empty++
        }
      }
      if (i >= 0 && count && eye.intersectsObject(mesh)) {
        triangles += count / 3
        draws++
      }
      if (i >= 0) for (const range of g.index.updateRanges) {
        bytes += range.count * g.index.array.BYTES_PER_ELEMENT
        uploads++
      }
      g.index.clearUpdateRanges()
    })
  }
  if (timing) {
    times.sort((a, b) => a - b)
    const ms = p => +times[Math.ceil(times.length * p) - 1].toFixed(3)
    console.log({ quality, samples: times.length, medianMs: ms(.5), p95Ms: ms(.95) })
  } else console.log({ quality, triangles, draws, uploads, bytes, shadows, empty })
}
