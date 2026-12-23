import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createWorld, join } from '../src/core/sim.js'
import { height } from '../src/world/land.js'
import { DUNGEONS } from '../src/world/places.js'
import { terrainData, terrainDetail, terrainIndices } from '../src/render/terrain-data.js'
import { compactDrum, stageVisibility } from '../src/render/world/visibility.js'
import { finishNow } from '../src/render/slices.js'

test('Coarse terrain retains every boundary sample, waterline triangle and neighbouring edge', () => {
  const { position } = finishNow(terrainData(0, -1))
  const full = terrainIndices()
  const side = Math.sqrt(position.length / 3)
  const x = (n) => n % side, z = (n) => Math.floor(n / side)
  const shore = new Set()
  for (let i = 0; i < full.length; i += 3) {
    const tri = full.slice(i, i + 3)
    const heights = Array.from(tri, (n) => position[3 * n + 1])
    if (Math.min(...heights) <= -0.42 && Math.max(...heights) >= -0.42) shore.add(tri.join())
  }
  assert.ok(shore.size)
  for (const step of [2, 3]) {
    const index = terrainDetail(position, step)
    assert.ok(index.length < full.length * 0.65)
    const remaining = new Set(shore)
    const edges = new Map()
    let area = 0
    function edge(a, b) {
      const key = Math.min(a, b) * side ** 2 + Math.max(a, b)
      edges.set(key, (edges.get(key) || 0) + 1)
    }
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i], b = index[i + 1], c = index[i + 2]
      assert.ok(Math.max(a, b, c) < side ** 2)
      const twice = (z(b) - z(a)) * (x(c) - x(a)) - (x(b) - x(a)) * (z(c) - z(a))
      assert.ok(twice > 0, 'upward winding without degenerate faces')
      area += twice / 2
      remaining.delete([a, b, c].join())
      edge(a, b)
      edge(b, c)
      edge(c, a)
    }
    assert.equal(area, (side - 1) ** 2)
    assert.equal(remaining.size, 0)
    let perimeter = 0
    for (const [key, count] of edges) {
      if (count === 2) continue
      assert.equal(count, 1)
      const a = Math.floor(key / side ** 2), b = key % side ** 2
      assert.ok((x(a) === x(b) && [0, side - 1].includes(x(a)) && z(b) - z(a) === 1) ||
        (z(a) === z(b) && [0, side - 1].includes(z(a)) && x(b) - x(a) === 1))
      perimeter++
    }
    assert.equal(perimeter, 4 * (side - 1))
  }
})

test('Compact columns and spires retain caps, survive culling and restore original indices', () => {
  for (const [top, bottom] of [[1, 0], [0, 1], [1, 1]]) {
    const drum = new T.CylinderGeometry(top, bottom, 1, 16)
    const full = drum.index.array.slice()
    const compact = new Uint16Array(compactDrum(drum))
    assert.equal(compact.length, full.length / 2)
    const points = drum.attributes.position
    for (let i = 0; i < compact.length; i += 3) {
      const [a, b, c] = Array.from(compact.slice(i, i + 3), (n) => new T.Vector3().fromBufferAttribute(points, n))
      const face = new T.Triangle(a, b, c)
      assert.ok(face.getArea() > 0)
      assert.ok(face.getNormal(new T.Vector3()).dot(face.getMidpoint(new T.Vector3())) > 0)
    }
    const select = finishNow(stageVisibility(drum, new T.Vector3(), compact))
    select({ intersectsBox: () => false })
    assert.equal(drum.drawRange.count, 0)
    select(null, true)
    assert.deepEqual(drum.index.array.slice(0, drum.drawRange.count), compact)
    const version = drum.index.version
    select(null, true)
    assert.equal(drum.index.version, version)
    select(null, false)
    assert.deepEqual(drum.index.array, full)
    select(null, true)
    assert.deepEqual(drum.index.array.slice(0, drum.drawRange.count), compact)
  }
})

test('A live light scenery override cuts world geometry independently of screen resolution', async (t) => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  globalThis.matchMedia = () => ({ matches: true })
  t.after(() => {
    delete globalThis.document
    delete globalThis.matchMedia
  })
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const { createRealm } = await import('../src/render/realm.js')
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(57, 1.66, 0.25, 92)
  const settings = { mobile: true, quality: 0.75, shadow: 0 }
  const world = createWorld(), hero = join(world, 'me', 'Moss')
  const update = createRealm(scene, camera, {}, undefined, settings)
  const air = { kind: 'clear', intensity: 0 }
  function sample(x) {
    hero.x = x
    hero.z = 0
    const y = height(x, 0)
    camera.position.set(x, y + 5, 8)
    camera.lookAt(x, y + 1, 0)
    camera.updateMatrixWorld()
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (let frame = 0; frame < 100; frame++) update(x, 0, frame / 30, world, null, hero, air)
    scene.updateMatrixWorld()
    const result = { forest: 0, soil: 0, masonry: 0, obstacles: [] }
    scene.traverseVisible((mesh) => {
      if (!mesh.isMesh || (mesh.frustumCulled && !frustum.intersectsObject(mesh))) return
      const g = mesh.geometry
      const { start, count } = g.drawRange
      const size = g.index?.count ?? g.attributes.position.count
      const n = Math.min(count, size)
      assert.ok(start + n <= size && n % 3 === 0)
      if (g.index) assert.ok(g.index.array.subarray(start, start + n).every((i) => i < g.attributes.position.count))
      if (mesh.isInstancedMesh) {
        result.forest += mesh.count * n / 3
        if (mesh.castShadow) result.obstacles.push(mesh.instanceMatrix.array.slice(0, mesh.count * 16))
      } else if (g.attributes.terrain) result.soil += n / 3
      else if (g.attributes.plot) result.masonry += n / 3
    })
    return result
  }
  const low = sample(-125)
  settings.quality = 0.6
  const light = sample(-125)
  assert.ok(light.forest > 0 && light.forest < low.forest * 0.7)
  assert.ok(light.soil > 0 && light.soil < low.soil * 0.8)
  assert.deepEqual(light.obstacles, low.obstacles)
  settings.scenery = 'full'
  const full = sample(-125)
  assert.ok(full.forest > low.forest && full.soil > low.soil)
  assert.deepEqual(full.obstacles, low.obstacles)
  settings.mobile = false
  settings.quality = 1.25
  settings.scenery = 'light'
  assert.deepEqual(sample(-125), light)
  const crypt = sample(DUNGEONS[0].cx)
  settings.scenery = 'auto'
  const detailed = sample(DUNGEONS[0].cx)
  assert.ok(crypt.masonry > 0 && crypt.masonry < detailed.masonry * 0.8)
  settings.scenery = 'light'
  assert.equal(sample(DUNGEONS[0].cx).masonry, crypt.masonry)
})
