import test from 'node:test'
import assert from 'node:assert/strict'
import { watchAssets, textureJobs, finishUploads } from '../src/render/loading.js'
test('wait for the last image batch and restore existing three.js callbacks', async () => {
  const events = []
  const manager = { onStart: (v) => events.push(v), onLoad: () => events.push('end') }
  const original = { ...manager }
  const watch = watchAssets(manager)
  await watch.settled()
  manager.onStart('sky')
  manager.onLoad()
  manager.onStart('face')
  let done = false
  const latest = watch.settled().then(() => {
    done = true
  })
  await Promise.resolve()
  assert.equal(done, false)
  manager.onLoad()
  await latest
  assert.ok(done)
  watch.release()
  assert.deepEqual(manager, original)
  assert.deepEqual(events, ['sky', 'end', 'face', 'end'])
})
test('deduplicate identical maps, skip render targets, and retry images that were incomplete at first visit', async () => {
  const sent = []
  const map = { isTexture: true, image: { width: 64, height: 64, decode: () => Promise.resolve() } }
  const normalMap = { ...map, image: { ...map.image, complete: false } }
  const emissiveMap = { ...map, isRenderTargetTexture: true }
  const group = {
    traverseVisible: (cb) =>
      cb({
        material: [
          { map, normalMap },
          { map, emissiveMap },
        ],
      }),
  }
  const jobs = textureJobs({ initTexture: (t) => sent.push(t) })
  jobs.stage(group)
  assert.deepEqual(sent, [])
  await jobs.drain()
  assert.deepEqual(sent, [map])
  normalMap.image.complete = true
  jobs.stage(group)
  await jobs.drain()
  assert.deepEqual(sent, [map, normalMap])
})
test('GPU fences yield to the event loop, are released on error, and stop on context loss', async () => {
  let polls = 0,
    waits = 0,
    freed = 0
  const gl = {
    fenceSync: () => 1,
    flush() {},
    isContextLost: () => false,
    TIMEOUT_EXPIRED: 9,
    clientWaitSync(fence, flags, timeout) {
      assert.deepEqual([fence, flags, timeout], [1, 0, 0])
      return ++polls === 1 ? 9 : 1
    },
    deleteSync: () => freed++,
  }
  await finishUploads(gl, async () => waits++)
  assert.deepEqual([polls, waits, freed], [2, 1, 1])
  gl.isContextLost = () => true
  await finishUploads(gl)
  assert.deepEqual([polls, freed], [2, 2])
  gl.isContextLost = () => false
  gl.flush = () => {
    throw new Error('device lost')
  }
  await assert.rejects(finishUploads(gl), /device lost/)
  assert.equal(freed, 3)
})
