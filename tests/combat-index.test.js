import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as combat from '../src/core/battle-grid.js'
import { createWorld, join, step } from '../src/core/sim.js'
import { interiorAt, LIMIT, ROOMS } from '../src/world/places.js'
import { clearShot, walkable } from '../src/world/land.js'

test('Given a stationary pass, only local targets are visited and exact ties keep their original order', () => {
  const targets = Array.from({ length: 240 }, (_, i) => ({ id: i, x: i * 4 - 120, z: (i % 5) * 2 - 8 }))
  targets.push({ x: -0.5, z: 0 }, { x: 0.5, z: 0 })
  for (const radius of [0.81, 15, 36]) {
    const lookup = combat.stationaryTargets(targets, radius)
    for (const p of [
      { x: 0, z: 0 },
      { x: -radius, z: -radius },
      { x: radius * 2, z: 0 },
    ]) {
      const near = (a) => Math.hypot(a.x - p.x, a.z - p.z) <= radius
      const candidates = lookup(targets, p)
      assert.ok(candidates.length < targets.length / 2)
      assert.deepEqual(candidates.filter(near), targets.filter(near))
    }
  }
})

test('Given a ward breaks, a summon or replacement roster can be targeted in the same pass', () => {
  const values = [{ x: 140, z: -50 }]
  const point = { x: 0, z: 0 }
  const lookup = combat.stationaryTargets(values, 15)
  assert.deepEqual(lookup(values, point), [])
  const replacement = [{ x: 0, z: 0 }]
  assert.deepEqual(lookup(replacement, point), replacement)
  values.push({ x: 1, z: 0 })
  assert.ok(lookup(values, point).includes(values[1]))
})

test('Given adjoining rooms, projectiles cannot cross the boundary at either lip', () => {
  for (const x of [-LIMIT, 0, LIMIT]) assert.equal(interiorAt(x), -1)
  for (const [i, room] of ROOMS.entries()) {
    for (const side of [-1, 1]) {
      const lip = room.cx + side * (room.halfWidth ?? 39)
      const justInside = lip - side * 0.0001
      assert.equal(interiorAt(lip), -1)
      assert.equal(interiorAt(justInside), i)
      assert.equal(clearShot({ x: lip, z: 0 }, { x: justInside, z: 0 }), false)
    }
  }
})

function skirmish(n) {
  const w = createWorld()
  w.publicRealm = true
  w.lootSeed = 123
  const p = join(w, 'p0', 'Sera')
  Object.assign(p, { x: 0, z: 0, yaw: Math.PI })
  for (let i = 1; i < n; i++) {
    const a = join(w, 'p' + i, 'Ally' + i)
    Object.assign(a, { x: -210, z: 196 })
  }
  return w
}

test('Given a crowded realm, equally close targets across cells resolve like solo auto-aim', () => {
  for (const n of [1, 90]) {
    const w = skirmish(n)
    const p = w.players.p0
    const front = w.enemies.slice(0, 2)
    for (const [i, e] of front.entries()) {
      Object.assign(e, { x: i ? 2 : -2, z: 0, frozen: 1 })
      assert.ok(walkable(e.x, e.z) && clearShot(e, p))
    }
    const events = step(w, { p0: { auto: true, cast: 0 } }, 0.05)
    assert.equal(events.find((e) => e.type === 'cast').yaw, Math.PI / 2)
  }
})

test('Given personal drops at exactly the pickup edge, one frame grants only the owner in reverse drop order', () => {
  const w = skirmish(90)
  const p = w.players.p0
  p.potions = 3
  const drop = (id, x) => ({ owner: p.id, id, x, z: 0, slot: 'potion' })
  w.drops = [drop('first', 1), drop('second', -3.5), drop('far', 3.50001), drop('last', 3.5)]
  step(w, { p0: { action: 'pickup' } }, 0.05)
  assert.equal(p.potions, 5)
  assert.deepEqual(
    w.drops.map((d) => d.id),
    ['first', 'far'],
  )
  assert.equal(w.players.p1.potions, 3)
})

test('Given many mages across sectors, closest living mage and patrol liveness match an ordered full scan', () => {
  const people = Array.from({ length: 1000 }, (_, i) => ({
    x: ((i * 13.25) % 147) - 79,
    z: ((i * 19.25) % 189) - 94,
    hp: i % 4,
  }))
  const area = combat.mageNeighborhood(people)
  for (const point of [
    { x: 0, z: 0 },
    { x: -18.01, z: 18 },
    { x: -95, z: -111 },
    { x: 500, z: 20 },
  ]) {
    const d2 = (p) => (p.x - point.x) ** 2 + (p.z - point.z) ** 2
    for (const reach of [0.62, 8.5, 11, 17, 20, 36]) {
      let best
      for (const p of people) if (p.hp > 0 && d2(p) <= reach ** 2 && (!best || d2(p) <= d2(best))) best = p
      assert.equal(area.closest(point, reach), best)
    }
    assert.equal(
      area.awake(point),
      people.some((p) => d2(p) < 36 ** 2),
    )
  }
})

test('Given an exact tie across sectors the last living mage wins, including deaths inside one attack pass', () => {
  const a = { x: 1, z: 0, hp: 1 }
  const b = { x: -1, z: 0, hp: 1 }
  const point = { x: 0, z: 0 }
  const area = combat.mageNeighborhood([a, b])
  assert.equal(area.closest(point, 1), b)
  b.hp = 0
  assert.equal(area.closest(point, 1), a)
  a.hp = 0
  assert.equal(area.closest(point, 1), undefined)
  assert.equal(area.awake(point), true)
  assert.equal(area.awake({ x: 37, z: 0 }), false)
})

test('Given a shared victory, unclaimed gear only blocks duplicates for its owner', () => {
  const w = skirmish(90)
  const { p0, p1 } = w.players
  // Keep the new mages just outside Sanctuary's six-metre practice area.
  Object.assign(p0, { x: 7, z: 0 })
  Object.assign(p1, { x: 7.8, z: 0 })
  const foe = w.enemies[0]
  Object.assign(foe, { x: 10, z: 0, frozen: 1, hp: 1, rank: 0 })
  w.drops = Object.keys(w.players)
    .filter((id) => id !== p1.id)
    .map((id) => ({
      id: 'existing' + id,
      owner: id,
      x: -8,
      z: -6,
      slot: 'weapon',
      tier: 1,
    }))
  const events = step(w, { p0: { auto: true, cast: 2 } }, 0.05)
  for (const p of [p0, p1]) {
    assert.equal(p.kills, 1)
    assert.equal(w.drops.filter((d) => d.owner === p.id && d.slot === 'weapon' && d.tier === 1).length, 1)
    assert.ok(events.some((e) => e.type === 'gold' && e.id === p.id))
  }
})

test('Given a mass arrival, adding distant mages leaves every landing unchanged', () => {
  const locations = (n) => {
    const w = skirmish(n)
    const inputs = {}
    for (let i = 0; i < 50; i++) {
      Object.assign(w.players['p' + i], { x: 0, z: 0 })
      inputs['p' + i] = { action: 'travel:1' }
    }
    const arrivals = step(w, inputs, 0.05).filter((e) => e.type === 'travel')
    assert.equal(arrivals.length, 50)
    return arrivals
  }
  assert.deepEqual(locations(50), locations(120))
})
