import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createWorld, join } from '../src/core/sim.js'
import { drawMap, prepareChart } from '../src/client/chart.js'
import { createArchitecture } from '../src/render/world/architecture.js'
import { streetLife } from '../src/render/world/city.js'
import { masonryKit, stageMasonry } from '../src/render/world/masonry.js'
import { furnish, furnishSteps } from '../src/render/world/interiors.js'
import { finishNow, runSlices } from '../src/render/slices.js'
import { terrainCache } from '../src/render/terrain-cache.js'
import { createWilds } from '../src/render/world/wilds.js'
import { createActor, stageResident } from '../src/render/actors/actors.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'
import { BUILDINGS } from '../src/world/houses.js'
import { DUNGEONS } from '../src/world/places.js'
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
