import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createWilds } from '../src/render/world/wilds.js'
import { instanceBatch, sceneryFrustum, stageVisibility } from '../src/render/world/visibility.js'
import { finishNow } from '../src/render/slices.js'

test('forest transfers preserve exact visible transforms and pending ranges across turns, fading and empty frames', () => {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 12)
  const batch = instanceBatch(mesh)
  const attribute = mesh.instanceMatrix
  const gpu = attribute.array.slice()
  const input = Float32Array.from(gpu, (x, i) => x + i / 13)
  function stage(count, scale = 1) {
    batch.begin()
    for (let i = 0; i < count; i++) batch.append(input, i * 16, scale)
    batch.commit()
    assert.equal(mesh.count, count)
  }
  function draw(scale = 1) {
    for (const { start, count } of attribute.updateRanges)
      gpu.set(attribute.array.subarray(start, start + count), start)
    attribute.clearUpdateRanges()
    assert.deepEqual(gpu.slice(0, mesh.count * 16),
      input.slice(0, mesh.count * 16).map((x, i) => i % 16 < 12 ? x * scale : x))
  }
  stage(12)
  draw()
  const version = attribute.version
  stage(12)
  stage(4)
  assert.equal(attribute.version, version)
  input[3 * 16 + 12] += 1
  stage(4)
  assert.deepEqual(attribute.updateRanges, [{ start: 48, count: 16 }])
  stage(0)
  input[8 * 16 + 5] -= .1
  stage(12)
  assert.deepEqual(attribute.updateRanges, [{ start: 48, count: 96 }])
  draw()
  stage(12, .48)
  draw(.48)
  stage(12, .48)
  assert.equal(attribute.updateRanges.length, 0)
  stage(12)
  draw()
})

test('A turn restores hidden masonry and a live shadow override restores all casters', () => {
  const camera = new T.PerspectiveCamera(54, 1.6, 0.1, 60)
  const settings = { mobile: true, quality: 0.75 }
  const view = sceneryFrustum(camera, settings)
  const offset = new T.Vector3(200, 0, 0)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([
    -1, 0, 12, 0, 1, 12, 1, 0, 12,
    -1, 0, -12, 0, 1, -12, 1, 0, -12,
  ], 3))
  // Two separate runs, with a partial run at the end.
  g.setIndex([...Array(128).fill([0, 1, 2]).flat(), 3, 4, 5])
  const original = g.index.array.slice()
  const cull = finishNow(stageVisibility(g, offset))
  camera.position.copy(offset)
  function face(target) {
    camera.lookAt(target)
    camera.updateMatrixWorld()
    cull(view())
    return g.index.array.slice(g.drawRange.start, g.drawRange.start + g.drawRange.count)
  }
  const north = new T.Vector3(200, 0, -12)
  assert.deepEqual(face(north), original.slice(-3))
  const version = g.index.version
  face(north)
  assert.equal(g.index.version, version, 'stationary frames must not upload unchanged indices')
  assert.deepEqual(face(new T.Vector3(200, 0, 12)), original.slice(0, -3))
  assert.equal(g.index.version, 0, 'contiguous changes only move the draw range')
  assert.equal(face(new T.Vector3(220, 0, 0)).length, 0)
  settings.shadow = 1024
  assert.deepEqual(face(north), original)
  settings.shadow = 0
  assert.deepEqual(face(north), original.slice(-3))
  settings.quality = 1
  assert.deepEqual(face(north), original)
  settings.mobile = false
  settings.quality = 0.75
  assert.equal(view(), null)
})

test('Noncontiguous visible runs share one upload and restore the original topology', () => {
  const g = new T.PlaneGeometry(10, 10, 64, 3)
  const original = g.index.array.slice()
  const cull = finishNow(stageVisibility(g, new T.Vector3()))
  const outer = { intersectsBox: (box) => box.min.y > 0 || box.max.y < 0 }
  cull(outer)
  assert.equal(g.drawRange.count, 2 * 128 * 3)
  assert.deepEqual(g.index.array.slice(0, g.drawRange.count),
    new Uint16Array([...original.slice(0, 384), ...original.slice(-384)]))
  assert.equal(g.index.version, 1)
  cull(outer)
  assert.equal(g.index.version, 1)
  cull({ intersectsBox: () => false })
  assert.equal(g.drawRange.count, 0)
  cull(null)
  assert.equal(g.drawRange.count, original.length)
  assert.deepEqual(g.index.array, original)
})

test('Mobile Low keeps obstacles and tree positions, with less geometry and fewer decorative instances', (t) => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  globalThis.matchMedia = () => ({ matches: true })
  t.after(() => {
    delete globalThis.document
    delete globalThis.matchMedia
  })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(57, 1.6, 0.25, 92)
  const settings = { mobile: true, quality: 0.75 }
  const update = createWilds(scene, camera, () => null, settings)
  function sample(x) {
    camera.position.set(x, 5, 8)
    camera.lookAt(x, 1, 0)
    camera.updateMatrixWorld()
    for (let frame = 0; frame < 100; frame++) update(x, 0, frame / 30)
    let triangles = 0, count = 0
    const obstacles = []
    for (const mesh of scene.children) {
      const { geometry, instanceMatrix } = mesh
      const { start, count: length } = geometry.drawRange
      const index = geometry.index
      const indices = Math.min(length, index?.count ?? geometry.attributes.position.count)
      assert.equal(indices % 3, 0)
      if (index) {
        assert.ok(start + indices <= index.count)
        assert.ok(index.array.subarray(start, start + indices).every((n) => n < geometry.attributes.position.count))
      }
      count += mesh.count
      triangles += mesh.count * indices / 3
      const instances = instanceMatrix.array.slice(0, mesh.count * 16)
      assert.ok(instances.every(Number.isFinite))
      if (mesh.castShadow) obstacles.push(instances)
    }
    return { triangles, count, obstacles }
  }
  finishNow(update.prepare(0, 0))
  const low = sample(0)
  settings.quality = 1.25
  const high = sample(0)
  assert.ok(low.count < high.count / 2)
  assert.ok(low.triangles < high.triangles * 0.75)
  assert.ok(low.obstacles.some((a) => a.length))
  assert.deepEqual(low.obstacles, high.obstacles)
  settings.quality = 0.75
  assert.deepEqual(sample(0), low)
  sample(-125)
  sample(125)
  assert.deepEqual(sample(0), low)
})
