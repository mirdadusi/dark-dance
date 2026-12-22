import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createWorld, join } from '../src/core/sim.js'
import { drawMap, prepareChart } from '../src/client/chart.js'
import { createArchitecture } from '../src/render/world/architecture.js'
import { streetLife } from '../src/render/world/city.js'
import { masonryKit, stageMasonry } from '../src/render/world/masonry.js'
import { furnish, furnishSteps } from '../src/render/world/interiors.js'
import { finishNow, runSlices, stagedScene } from '../src/render/slices.js'
import { terrainCache } from '../src/render/terrain-cache.js'
import { createWilds } from '../src/render/world/wilds.js'
import { createActor, stageResident } from '../src/render/actors/actors.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'
import { BUILDINGS } from '../src/world/houses.js'
import { DUNGEONS } from '../src/world/places.js'
import { CAVES } from '../src/world/caverns.js'
import { ring } from '../src/world/arena.js'

const halo = () => new T.Sprite()
const glyph = () => new T.Mesh()

function canvasStub(t, methods = {}) {
  const ctx = new Proxy(
    {
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      ...methods,
    },
    { get: (target, key) => target[key] ?? (() => ctx) },
  )
  const canvas = () => ({ getContext: () => ctx, width: 400 })
  globalThis.document = { createElement: canvas }
  globalThis.matchMedia = () => ({ matches: false })
  t.after(() => {
    delete globalThis.document
    delete globalThis.matchMedia
  })
  return canvas()
}

test('A direct map draw during startup completes the same atlas exactly once', async (t) => {
  let plates = 0,
    draws = 0
  const canvas = canvasStub(t, {
    putImageData: () => plates++,
    drawImage: () => {
      assert.equal(plates, 1)
      draws++
    },
  })
  const world = createWorld()
  join(world, 'me', 'Moss')
  const ready = prepareChart()
  assert.equal(prepareChart(), ready)
  assert.equal(plates, 0)
  drawMap(canvas, world, 'me')
  await ready
  drawMap(canvas, world, 'me', true)
  assert.equal(plates, 1)
  assert.equal(draws, 2)
})

test('The arena minimap follows the mage and the atlas centers the fighting circle', (t) => {
  const arcs = [],
    labels = []
  const canvas = canvasStub(t, {
    arc: (x, z, r) => arcs.push([x, z, r]),
    fillText: (name) => labels.push(name),
    drawImage: () => assert.fail('Arena should not crop the outdoor map'),
  })
  const world = createWorld()
  join(world, 'me', 'Moss')
  Object.assign(world.players.me, { x: ring.cx + 2, z: 0 })
  drawMap(canvas, world, 'me')
  assert.ok(arcs.some(([x, z, r]) => x === 175 && z === 200 && r === (200 * ring.radius) / 16))
  drawMap(canvas, world, 'me', true)
  assert.ok(
    arcs.some(
      ([x, z, r]) => x === 200 && z === 200 && Math.abs(r - (200 * ring.radius) / (ring.radius + 6)) < 1e-6,
    ),
  )
  assert.ok(labels.includes(ring.name))
})

test('Sliced and immediate cathedral construction agree down to each packed vertex', () => {
  const { region } = masonryKit(() => null, halo)
  const job = stageMasonry(region, (make) => furnishSteps(make, BUILDINGS[0], 0, glyph))
  for (let i = 0; i < 10; ++i) assert.equal(job.next().done, false)
  const direct = furnish(region, BUILDINGS[0], 0, glyph)
  const staged = finishNow(job)
  const batches = (data) => data.group.children.filter((m) => m.geometry?.attributes.plot)
  const expected = batches(direct)
  assert.ok(expected.length > 4)
  assert.equal(batches(staged).length, expected.length)
  for (const [i, mesh] of batches(staged).entries()) {
    assert.ok(mesh.geometry.boundingSphere.radius > 0)
    assert.equal(mesh.material, expected[i].material)
    assert.deepEqual(mesh.geometry.index.array, expected[i].geometry.index.array)
    for (const [name, attr] of Object.entries(mesh.geometry.attributes))
      assert.deepEqual(attr.array, expected[i].geometry.attributes[name].array)
  }
})

test('Prewarmed halls stay detached until entry. The third large hall retires the oldest private buffers', async () => {
  const scene = new T.Scene()
  const step = createArchitecture(scene, () => null, halo, glyph, new T.PerspectiveCamera())
  const world = { time: 0, enemies: [], dungeons: [], abyss: [] }
  const visit = (x) => {
    step(x, 0, 0, world, { x, z: 0 })
    const zones = scene.children.filter((group) => group.children.some((m) => m.geometry?.attributes.plot))
    assert.equal(zones.length, 1)
    assert.equal(zones[0].position.x, x)
    return zones[0]
  }
  const crypt = DUNGEONS[0]
  await runSlices(step.prepare(crypt.cx, 0))
  assert.equal(scene.children.length, 1)
  const room = visit(crypt.cx)
  const mesh = room.children.find((child) => child.name === 'stone')
  let disposed = 0
  mesh.geometry.addEventListener('dispose', () => disposed++)
  mesh.material.addEventListener('dispose', () => assert.fail('Stone is shared by all rooms'))
  const floor = visit(floors[0].cx)
  assert.equal(room.parent, null)
  assert.equal(visit(crypt.cx), room)
  assert.equal(visit(floors[0].cx), floor)
  assert.equal(disposed, 0)
  visit(floors[1].cx)
  assert.equal(disposed, 1)
  assert.notEqual(visit(crypt.cx), room)
})

test('A partially prepared terrain patch can be abandoned on fast travel without evicting live tiles', () => {
  const live = new Set()
  const patch = terrainCache(
    function* (i, j) {
      yield
      const tile = { i, j }
      live.add(tile)
      return tile
    },
    (tile) => assert.ok(live.delete(tile)),
  )
  const job = patch.prepare(0, 0)
  assert.equal(job.next().done, false)
  patch(211, 199)
  assert.equal(job.next().done, true)
  assert.ok([...live].every((tile) => tile.i > 5 && tile.j > 5))
  assert.ok([...live].some((tile) => tile.visible && tile.i === 8 && tile.j === 8))
})

test('Packed forest sectors reproduce instance transforms after streaming beyond the retention radius', (t) => {
  canvasStub(t)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(49, 1.4, 0.1, 92)
  const step = createWilds(scene, camera, () => null)
  function visit(x) {
    camera.position.set(x, 6, 8)
    camera.lookAt(x, 1, 0)
    camera.updateMatrixWorld()
    for (let i = 0; i < 80; ++i) step(x, 0, i / 60)
    return scene.children.map((mesh) => mesh.instanceMatrix.array.slice(0, mesh.count * 16))
  }
  finishNow(step.prepare(0, 0))
  const local = visit(0)
  assert.ok(local.some((values) => values.length > 1024))
  visit(-135)
  visit(135)
  assert.deepEqual(visit(0), local)
})

test('A street outfit prepared across frames shares the portrait suit but owns a separate skeleton', () => {
  const job = stageResident('perrin')
  assert.equal(job.next().done, false)
  const portrait = createActor('perrin')
  const street = finishNow(job)
  const body = (actor) => actor.root.children.find((child) => child.isSkinnedMesh)
  assert.equal(body(street).geometry, body(portrait).geometry)
  assert.notEqual(body(street).skeleton, body(portrait).skeleton)
  portrait.dispose()
  street.animate(1, 0.016)
  street.dispose()
})

test('A prepared street rig becomes visible only on arrival and releases its skeleton after departure', () => {
  const scene = new T.Scene()
  const walk = streetLife(scene)
  const residents = scene.getObjectByName('City residents')
  const step = (x, t) => walk(x, 0, t, { time: 0 }, new T.Vector3(x, 8, 5))
  finishNow(walk.prepare(0, 0))
  assert.equal(residents.children.length, 0)
  step(0, 0)
  const actor = residents.children[0]
  const bones = actor.children.find((child) => child.isSkinnedMesh).skeleton
  let retired = false
  const release = bones.dispose.bind(bones)
  bones.dispose = () => {
    retired = true
    release()
  }
  step(300, 3)
  assert.equal(retired, false)
  step(0, 4)
  assert.equal(residents.children[0], actor)
  step(300, 14)
  assert.equal(retired, true)
  assert.equal(actor.parent, null)
})

test('A crossing overtaking an approach finishes one scene without a late warmup or second build', async () => {
  let builds = 0
  const scene = new T.Group()
  const chamber = stagedScene(function* () {
    builds++
    yield
    scene.add(new T.Mesh())
    yield
    return scene
  }, () => assert.fail('The chamber is already live'))
  const approach = chamber.prepare()
  assert.equal(approach.next().done, false)
  const pending = chamber.prime()
  assert.equal(chamber.prime(), pending)
  assert.equal(chamber.finish(), scene)
  assert.equal(approach.next().done, true)
  await pending
  assert.equal(chamber.finish(), scene)
  assert.equal(builds, 1)
  assert.equal(scene.children.length, 1)
})

test('Changing the map selection leaves visible terrain intact within the 42-tile budget', () => {
  const tiles = new Set()
  const patch = terrainCache(
    function* (i, j) {
      yield
      const tile = { i, j }
      tiles.add(tile)
      assert.ok(tiles.size <= 42)
      return tile
    },
    (tile) => assert.ok(tiles.delete(tile)),
    [{ x: 74, z: 24 }],
  )
  // First destination from an indoor login. No outdoor patch is live yet.
  finishNow(patch.prime(0, 0))
  assert.ok(tiles.size && [...tiles].every((tile) => !tile.visible))
  for (let i = 0; i < 100; i++) patch(0, 0)
  const visible = new Set([...tiles].filter((tile) => tile.visible))
  assert.ok(visible.size > 4)
  const stale = patch.prime(121, -122)
  assert.equal(stale.next().done, false)
  finishNow(patch.prime(-120, 120))
  assert.equal(stale.next().done, true)
  for (const tile of visible) assert.ok(tiles.has(tile) && tile.visible)
  const arrival = [...tiles].find((tile) => tile.i === -5 && tile.j === 5)
  assert.equal(arrival.visible, false)
  patch(-120, 120)
  assert.ok(tiles.has(arrival) && arrival.visible)
})

test('A preview of two dungeons never disposes the currently occupied hall', () => {
  const scene = new T.Scene()
  const architecture = createArchitecture(scene, () => null, halo, glyph, new T.PerspectiveCamera())
  const world = { time: 0, enemies: [], dungeons: [], abyss: [] }
  const x = DUNGEONS[0].cx
  architecture(x, 0, 0, world, { x, z: 0 })
  const hall = scene.children.find((group) => group.position.x === x)
  const stone = hall.children.find((mesh) => mesh.name === 'stone')
  stone.geometry.addEventListener('dispose', () => assert.fail('Live masonry was discarded'))
  finishNow(architecture.prime(floors[0].cx, 0))
  finishNow(architecture.prime(floors[1].cx, 0))
  assert.equal(hall.parent, scene)
  assert.equal(scene.children.length, 2)
  architecture(x, 0, 1, world, { x, z: 0 })
  assert.equal(hall.parent, scene)
})

test('Async realm startup attaches the initial view, travel previews leave it in place until the cut', async (t) => {
  canvasStub(t)
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const { createRealmAsync } = await import('../src/render/realm.js')
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(44, 1, 0.1, 92)
  camera.position.set(0, 8, 8)
  camera.lookAt(0, 1, 0)
  camera.updateMatrixWorld()
  const starting = createRealmAsync(scene, camera, {})
  assert.equal(scene.children.length, 0)
  const realm = await starting
  const ready = realm.prepare(0, 0)
  assert.equal(realm.prepare(0, 0), ready)
  await ready
  const visible = () => {
    const meshes = []
    scene.traverseVisible((mesh) => {
      if (mesh.geometry?.attributes.terrain || mesh.geometry?.attributes.plot) meshes.push(mesh)
    })
    return meshes
  }
  const before = visible()
  assert.ok(before.some((mesh) => mesh.geometry.attributes.terrain))
  assert.ok(before.some((mesh) => mesh.geometry.attributes.plot))
  const abandoned = realm.prime(74, 24)
  const { cx } = DUNGEONS[0]
  const preview = realm.prime(cx, 0)
  assert.equal(realm.prime(cx, 0), preview)
  await Promise.all([preview, abandoned])
  assert.deepEqual(visible(), before)
  const world = createWorld()
  const hero = join(world, 'me', 'Moss')
  realm(cx, 0, 1, world, null, hero, { kind: 'clear', intensity: 0 })
  const after = visible()
  assert.ok(after.some((mesh) => mesh.geometry.attributes.plot))
  assert.ok(!after.some((mesh) => before.includes(mesh)))
})

test('A waterfall approach prepares the original full-density cavern off scene and reuses it on return', async (t) => {
  canvasStub(t)
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const { createGrotto } = await import('../src/render/world/grotto.js')
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera()
  const ready = []
  const grotto = createGrotto(scene, camera, (root) => ready.push(root))
  const { x, z, cx, entryZ } = CAVES[0]
  const step = (x, z) => grotto(x, z, 0, {}, {})
  step(x, z)
  assert.equal(ready.length, 0)
  assert.equal(grotto.prime(x, z), grotto.prime(cx))
  await grotto.prime(cx)
  assert.equal(scene.children.length, 0)
  assert.equal(ready.length, 1)
  const [chamber] = ready
  const meshes = chamber.children.filter((mesh) => mesh.geometry?.attributes.color)
  assert.ok(meshes.some((mesh) => mesh.geometry.attributes.position.count === 70252))
  assert.ok(meshes.some((mesh) => mesh.geometry.index?.count === 151656))
  assert.ok(meshes.every((mesh) => mesh.geometry.boundingSphere?.radius > 0))
  step(cx, entryZ)
  assert.equal(chamber.parent, scene)
  step(x, z)
  assert.equal(chamber.parent, null)
  step(cx, entryZ)
  assert.equal(chamber.parent, scene)
  assert.equal(ready.length, 1)
})

test('A foreground suit built between shelter passes cannot overwrite a staged suit’s normals or shadows', async () => {
  const { MeshBuffer } = await import('../src/render/actors/mesh-buffer.js')
  function make(source) {
    const mesh = new MeshBuffer()
    mesh.vertexCount = source.attributes.position.count
    mesh.indexCount = source.index.count
    mesh.reserve(0)
    mesh.xyz.set(source.attributes.position.array)
    mesh.indices.set(source.index.array)
    return mesh
  }
  const rings = new T.TorusGeometry(1, 0.4, 48, 62)
  const expected = make(rings).geometry()
  const queued = make(rings).stageGeometry()
  // Advance past attribute copies and normals to the occupied voxel grid.
  for (let i = 0; i < 3; i++) assert.equal(queued.next().done, false)
  const nested = make(new T.SphereGeometry(3, 60, 60)).geometry()
  assert.ok(nested.attributes.shelter.count > 1500)
  const actual = finishNow(queued)
  for (const key of ['position', 'normal', 'shelter'])
    assert.deepEqual(actual.attributes[key].array, expected.attributes[key].array)
})

test('A dungeon waystone preview also warms the hall behind the gate before immediate entry', () => {
  const scene = new T.Scene()
  const warmed = []
  const architecture = createArchitecture(
    scene, () => null, halo, glyph, new T.PerspectiveCamera(), (group) => warmed.push(group),
  )
  const { x, z, cx } = DUNGEONS[0]
  finishNow(architecture.prime(x, z))
  const room = warmed.find((group) => group.position.x === cx)
  assert.ok(room)
  assert.equal(room.parent, null)
  architecture(cx, 18, 0, { time: 0, enemies: [], dungeons: [] }, { x: cx, z: 18 })
  assert.equal(room.parent, scene)
})

test('After idle exterior frames, a direct crypt crossing reuses one spare hall without a map preview', () => {
  const scene = new T.Scene()
  const warmed = []
  const architecture = createArchitecture(
    scene, () => null, halo, glyph, new T.PerspectiveCamera(), (group) => warmed.push(group),
  )
  const world = { time: 0, enemies: [], dungeons: [], abyss: [] }
  // Standing away from the city also avoids starting any street actors.
  const exterior = (i) => architecture(0, -150, i / 60, world, { x: 0, z: -150 })
  for (let i = 0; i < 2000; i++) exterior(i)
  const { cx } = DUNGEONS[0]
  const crypts = warmed.filter((group) => group.position.x === cx)
  assert.equal(crypts.length, 1)
  assert.equal(crypts[0].parent, null)
  assert.ok(!warmed.some((group) => group.position.x === DUNGEONS[1].cx))
  architecture(cx, 18, 5, world, { x: cx, z: 18 })
  assert.equal(crypts[0].parent, scene)
})
