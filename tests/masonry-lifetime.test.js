import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createArchitecture } from '../src/render/world/architecture.js'
import { finishNow } from '../src/render/slices.js'
import { CASTLES, DUNGEONS } from '../src/world/places.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'

function fixture(t) {
  // Exactly one generator step per slice, independent of host speed.
  let clock = 0
  t.mock.method(performance, 'now', () => (clock += 2))
  const scene = new T.Scene(), lamps = [], warmed = []
  const glyphPlane = new T.PlaneGeometry()
  const step = createArchitecture(
    scene, () => null,
    () => {
      const lamp = new T.Sprite()
      lamps.push(lamp)
      return lamp
    },
    () => new T.Mesh(glyphPlane, new T.MeshBasicMaterial()),
    new T.PerspectiveCamera(),
    (group, current) => warmed.push({ group, current }),
    { quality: 1 },
  )
  const world = { time: 0, enemies: [], dungeons: [], abyss: [] }
  function visit({ cx: x }, z = 0) {
    step(x, z, 0, world, { x, z })
    return scene.children.find((g) => g.position.x === x)
  }
  return { lamps, warmed, scene, visit, step, prime: (hall) => step.prime(hall.cx, 0) }
}

function until(job, check) {
  for (let i = 0; i < 5000; i++) {
    assert.equal(job.next().done, false)
    if (check()) return
  }
  assert.fail('Build did not reach the requested stage')
}

function observe(group) {
  const privateItems = new Set(), shared = new Set()
  for (const { material, geometry, name, isSprite } of group.children) {
    // All root masonry batches have names before their attributes are packed.
    if (name || material?.uniforms?.ink) privateItems.add(geometry)
    else shared.add(geometry)
    if (isSprite || name === 'banner' || !name) privateItems.add(material)
    else shared.add(material)
  }
  assert.ok(privateItems.size)
  const disposed = []
  for (const asset of privateItems) asset.addEventListener('dispose', () => disposed.push(asset))
  for (const asset of shared) asset.addEventListener('dispose', () => assert.fail('Disposed shared asset'))
  return {
    none: () => assert.equal(disposed.length, 0),
    once() {
      assert.equal(disposed.length, privateItems.size)
      assert.equal(new Set(disposed).size, privateItems.size)
    },
  }
}

test('Closing a hall preview releases its private resources during planning, packing and visibility', (t) => {
  for (const [hall, ready] of [
    [DUNGEONS[0], (meshes) => meshes.length === 0],
    [CASTLES[0], (meshes) => meshes.some((mesh) => mesh.geometry.attributes.plot)],
    [floors[3], (meshes) => meshes.length && meshes.every((m) => m.geometry.boundingSphere)],
  ]) {
    const { prime, lamps, warmed } = fixture(t)
    const job = prime(hall)
    until(job, () => lamps.length && ready(lamps[0].parent.children.filter((m) => m.name)))
    const room = lamps[0].parent
    if (hall === floors[3]) assert.equal(job.next().done, false)
    const assets = observe(room)
    job.return()
    assert.equal(job.next().done, true)
    assets.once()
    assert.equal(room.parent, null)
    assert.equal(warmed.length, 0)
  }
})

test('A replacement preview takes over the same hall and a crossing publishes it once without late warmup', (t) => {
  const { prime, lamps, warmed, visit } = fixture(t)
  const first = prime(floors[3])
  until(first, () => lamps.length)
  const room = lamps[0].parent
  const assets = observe(room)
  const replacement = prime(floors[3])
  assert.equal(replacement.next().done, false)
  first.return()
  // An unrelated frame must not discard the new owner's in-flight build.
  visit(DUNGEONS[1])
  assert.ok(visit(floors[3]) === room)
  assert.equal(replacement.next().done, true)
  assert.equal(warmed.length, 0)
  assets.none()
})

test('Retargeting stops stale hall work and keeps both visited rooms until a replacement is ready', (t) => {
  const { prime, lamps, warmed, visit, scene } = fixture(t)
  const previous = visit(DUNGEONS[0])
  const active = visit(floors[0])
  const old = observe(previous), live = observe(active)
  const start = lamps.length
  const stale = prime(floors[1])
  until(stale, () => lamps.length > start)
  const canceled = observe(lamps[start].parent)
  const latest = prime(floors[2])
  assert.equal(latest.next().done, false)
  canceled.once()
  assert.equal(stale.next().done, true)
  old.none()
  live.none()
  assert.equal(active.parent, scene)
  finishNow(latest)
  old.once()
  live.none()
  assert.equal(warmed.length, 1)
  assert.ok(visit(floors[2]) === warmed[0].group)
  assert.ok(visit(floors[0]) === active)
})

test('Retiring a warmed hall invalidates just its generation, including after rebuilding the same floor', (t) => {
  const { prime, warmed, visit } = fixture(t)
  const live = visit(DUNGEONS[0])
  const active = observe(live)
  finishNow(prime(floors[3]))
  const first = warmed[0], retired = observe(first.group)
  assert.ok(first.current())
  finishNow(prime(floors[4]))
  assert.equal(first.current(), false)
  retired.once()
  finishNow(prime(floors[3]))
  assert.equal(first.current(), false)
  assert.equal(warmed[1].current(), false)
  assert.ok(warmed[2].current())
  assert.ok(visit(floors[3]) === warmed[2].group)
  assert.ok(warmed[2].current())
  assert.ok(visit(DUNGEONS[0]) === live)
  active.none()
})

test('A canceled door preview releases the unfinished hall it inherited before building the gate', (t) => {
  const { prime, step, lamps, warmed } = fixture(t)
  const crypt = DUNGEONS[0]
  const interior = prime(crypt)
  until(interior, () => lamps.length)
  const assets = observe(lamps[0].parent)
  const exterior = step.prime(crypt.x, crypt.z)
  assert.equal(exterior.next().done, false)
  interior.return()
  assets.none()
  exterior.return()
  assets.once()
  assert.equal(warmed.length, 0)
})

test('Closing a map preview leaves an active approach or startup build available to the first live frame', (t) => {
  for (const startup of [false, true]) {
    const { prime, visit, step, lamps, warmed } = fixture(t)
    const hall = floors[0]
    const loading = step.prepare(hall.cx, 0)
    if (startup) until(loading, () => lamps.length)
    else {
      visit(DUNGEONS[0], -70)
      const n = lamps.length
      for (let i = 0; i < 500 && lamps.length === n; i++) visit(DUNGEONS[0], -70)
      assert.ok(lamps.length > n)
    }
    const room = lamps.at(-1).parent
    const assets = observe(room)
    const preview = prime(hall)
    assert.equal(preview.next().done, false)
    preview.return()
    assets.none()
    assert.ok(visit(hall) === room)
    assert.equal(loading.next().done, true)
    assert.equal(warmed.length, 0)
    assets.none()
  }
})

test('A queued preview that starts late cannot interrupt a newer hall selection', (t) => {
  const { prime, lamps, warmed } = fixture(t)
  const stale = prime(floors[0])
  const active = prime(floors[1])
  until(active, () => lamps.length)
  const room = lamps[0].parent
  assert.equal(stale.next().done, true)
  finishNow(active)
  assert.equal(warmed.length, 1)
  assert.ok(warmed[0].group === room)
})

test('A changed startup location keeps only one attached hall and one spare slot', (t) => {
  const { step, prime, scene } = fixture(t)
  const [a, b, c] = floors
  finishNow(step.prepare(a.cx, 0, true))
  const previous = scene.children.find((g) => g.position.x === a.cx)
  const old = observe(previous)
  finishNow(step.prepare(b.cx, 0, true))
  const active = scene.children.find((g) => g.position.x === b.cx)
  assert.ok(!previous.parent)
  finishNow(prime(c))
  old.once()
  assert.ok(active.parent === scene)
})

test('A direct cut after a speculative detour keeps the room just vacated for a quick return', (t) => {
  const { visit, prime, warmed } = fixture(t)
  const previous = visit(DUNGEONS[0])
  finishNow(prime(floors[0]))
  const detour = observe(warmed[0].group)
  visit(floors[1])
  detour.once()
  assert.ok(visit(DUNGEONS[0]) === previous)
})
