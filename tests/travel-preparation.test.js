import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { CAVES, elders, FALLS } from '../src/world/caverns.js'
import { elderPreview } from '../src/render/actors/elder-preview.js'
import { BUILDINGS } from '../src/world/houses.js'
import { entrance, INTERIORS, ROOMS, WAYPOINTS } from '../src/world/places.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'
import { travelTarget, previewTravel } from '../src/client/travel-preview.js'
import { previewPrograms } from '../src/render/loading.js'
import { stagedScene } from '../src/render/slices.js'
import { lightingChanged } from '../src/render/frame-budget.js'

test('only changing shadow presence or crossing the reflection threshold needs new lighting', () => {
  assert.equal(lightingChanged(undefined, false, 1, true), false)
  assert.equal(lightingChanged(1, true, 2, true), false)
  assert.equal(lightingChanged(1, true, 1, false), true)
  assert.equal(lightingChanged(.6, false, .75, false), false)
  assert.equal(lightingChanged(.75, false, 1, false), true)
  assert.equal(lightingChanged(1, false, .75, false), true)
})

test('the approach owns the unfinished elder until 44 m and releases it on retreat', async () => {
  const built = [], warmed = []
  const preview = elderPreview(function* (kind) {
    built.push(kind)
    yield
    return { root: { kind } }
  }, root => warmed.push(root.kind))
  const at = distance => ({ x: FALLS[0].x + distance, z: FALLS[0].z })
  preview.approach(at(37))
  const abandoned = preview.prime(FALLS[0])
  const other = preview.prime(FALLS[1])
  preview.approach(at(44))
  await Promise.all([abandoned, other])
  assert.deepEqual(built, [elders[1].kind])
  preview.approach(at(37))
  const kept = preview.prime(FALLS[0])
  preview.approach(at(43))
  preview.prime({ x: 0, z: 0 })
  await kept
  assert.deepEqual(warmed, [elders[1].kind, elders[0].kind])
  assert.equal(preview.arrive(0).root.kind, elders[0].kind)
  assert.equal(built.length, 2)
})

test('a surprise crossing or a session change wins over queued elder preparation', async () => {
  let built = 0
  const preview = elderPreview(function* () {
    yield
    return { root: { number: ++built } }
  }, () => assert.fail('obsolete preview published'))
  const queued = preview.prime(FALLS[0])
  const actor = preview.arrive(0)
  const abandoned = preview.prime(FALLS[1])
  preview.clear()
  await Promise.all([queued, abandoned])
  assert.equal(preview.arrive(0), actor)
  assert.equal(built, 1)
})

test('door, descent, waterfall, scroll and return hints use the real landing points', () => {
  for (const [verb, locations] of [['door', BUILDINGS], ['enter', INTERIORS], ['grotto', CAVES]]) {
    for (const [i, location] of locations.entries()) {
      const expected = entrance(ROOMS.indexOf(location))
      assert.deepEqual(travelTarget(verb + ':' + i), expected)
      assert.equal(travelTarget('exit', expected), location)
    }
  }
  for (const floor of floors) assert.deepEqual(travelTarget('abyss:' + floor.i), floor.points[4])
  for (const verb of ['travel', 'scroll:1'])
    WAYPOINTS.forEach((point, i) => assert.equal(travelTarget(verb + ':' + i), point))
  assert.equal(travelTarget('scroll:0'), WAYPOINTS[0])
  assert.ok(Number.isFinite(travelTarget('scroll:2:1').x))
  for (const id of ['scroll:1:0:1', 'enter:5', 'door:8000', 'exit', 'grotto:2', 'abyss:6', 'spell:2'])
    assert.equal(travelTarget(id), undefined)
  const requests = []
  const preview = previewTravel(point => requests.push(point))
  for (const id of ['travel:1', 'scroll:1:1', 'cast', 'scroll:1:1', 'travel:0']) preview(id)
  assert.deepEqual(requests, [WAYPOINTS[1], WAYPOINTS[1], WAYPOINTS[0]])
})

test('queued previews cannot restart a cancelled build or publish over its replacement', async () => {
  let builds = 0
  const scene = stagedScene(function* () { builds++; yield; return {} })
  const stale = scene.prime()
  scene.cancel()
  const current = scene.prime()
  assert.notEqual(current, stale)
  await Promise.all([stale, current])
  assert.equal(builds, 1)
})

test('room programs defer submission and skip pending, unrelated, retired and failed jobs', async () => {
  const calls = []
  const entry = name => ({ isReady: () => true, program: {}, getUniforms: () => calls.push(name) })
  const programs = [entry('old')]
  const warnings = []
  const prepare = previewPrograms({ info: { programs } }, async id => {
    calls.push(id)
    if (id === 'failed') throw Error('unavailable')
    programs.push(entry('bindings'), { ...entry('pending'), isReady: () => false }, { ...entry('gone'), program: null })
    await Promise.resolve()
    programs.push(entry('other room'))
  }, e => warnings.push(e.message))
  await prepare('cancelled', () => false)
  await prepare('failed')
  const scheduled = prepare('new')
  assert.deepEqual(calls, ['failed'])
  await scheduled
  assert.deepEqual(calls, ['failed', 'new', 'bindings'])
  assert.deepEqual(warnings, ['unavailable'])
})

test('large cavern grids yield through finalization and preserve the original normals, indices and bounds', async () => {
  const { batch } = await import('../src/render/world/cavern-batch.js')
  const art = batch(), group = new T.Group(), mat = new T.MeshBasicMaterial()
  const shade = new T.Color(0.56, 1, 0.4)
  art.grid(260, 260, (u, v) => [u - .5, Math.cos(5 * v + u), v, shade])
  const job = art.finish(group, mat)
  let steps = 0
  while (!job.next().done) {
    assert.equal(group.children.length, 0)
    steps++
  }
  assert.ok(steps > 5)
  const geometry = group.children[0].geometry
  assert.equal(geometry.attributes.position.count, 261 * 261)
  assert.equal(geometry.index.count, 260 * 260 * 6)
  assert.ok(geometry.index.array instanceof Uint32Array)
  const native = geometry.clone()
  native.computeVertexNormals()
  native.computeBoundingSphere()
  assert.deepEqual(geometry.boundingSphere, native.boundingSphere)
  assert.deepEqual(geometry.attributes.normal.array, native.attributes.normal.array)
})
