// A repeatable CPU-side comparison. Track requested matrix transfers,
// reconstruct the visible GPU prefix and hash only what would be drawn.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import * as T from 'three'
import { createWilds } from '../src/render/world/wilds.js'
import { finishNow } from '../src/render/slices.js'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

for (const quality of [.75, 2]) {
  const settings = { quality, mobile: quality === .75 }
  globalThis.matchMedia = () => ({ matches: settings.mobile })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(57, 1.66, .25, 92)
  const update = createWilds(scene, camera, () => null, settings)
  finishNow(update.prepare(0, 0))
  const buffers = scene.children.map(mesh => mesh.instanceMatrix.array.slice())
  const digest = createHash('sha256')
  let transfers = 0, bytes = 0, instances = 0
  // Warm the same sectors. Walk 28 m north and rotate around the target.
  for (let frame = -100; frame < 80; frame++) {
    const k = Math.max(0, frame), z = -.7 * Math.min(k, 40), angle = Math.max(k - 40, 0) * .06
    camera.position.set(6 * Math.sin(angle), 5, z + 6 * Math.cos(angle))
    camera.lookAt(0, 1, z)
    camera.updateMatrixWorld()
    update(0, z, k / 30)
    for (const [i, mesh] of scene.children.entries()) {
      const matrix = mesh.instanceMatrix, gpu = buffers[i]
      for (const { start, count } of matrix.updateRanges) {
        gpu.set(matrix.array.subarray(start, start + count), start)
        if (frame >= 0) {
          transfers++
          bytes += count * matrix.array.BYTES_PER_ELEMENT
        }
      }
      matrix.clearUpdateRanges()
      const length = mesh.count * 16
      const visible = gpu.subarray(0, length)
      assert.deepEqual(visible, matrix.array.subarray(0, length), mesh.name + ' at frame ' + frame)
      if (frame >= 0) {
        instances += mesh.count
        digest.update(mesh.name + ':' + mesh.count + ':')
        digest.update(visible)
      }
    }
  }
  assert.ok(instances > 0 && transfers > 0)
  console.log({ quality, transfers, bytes, instances, digest: digest.digest('hex') })
}
