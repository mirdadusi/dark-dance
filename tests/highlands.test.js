import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { LIMIT, WAYPOINTS, WILDS, interiorAt, regionAt } from '../src/world/places.js'
import { tracks, plinths } from '../src/world/ranges.js'
import { height, walkable, trail, clearShot } from '../src/world/land.js'
import { grove } from '../src/world/grove.js'
import { createWorld, join, step, loadWorld, saveWorld, validAction } from '../src/core/sim.js'

test('the mountain and forest paths are continuous on foot, including city gates and the river crossing', () => {
  for (const path of tracks) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [a, b] = path[i]
      const length = Math.hypot(a - x, b - z),
        steps = Math.ceil(length * 5)
      let last = height(x, z)
      for (let j = 1; j <= steps; j++) {
        const px = x + ((a - x) * j) / steps,
          pz = z + ((b - z) * j) / steps
        const y = height(px, pz)
        assert.ok(walkable(px, pz), 'blocked road at ' + px + ', ' + pz)
        assert.ok(trail(px, pz) < 1e-5)
        assert.ok(Math.abs(y - last) / (length / steps) < 0.65, 'abrupt step at ' + px + ', ' + pz)
        last = y
      }
    }
  }
  assert.ok(height(WILDS[0].x, WILDS[0].z) > 10 && height(WILDS[2].x, WILDS[2].z) > 9)
  assert.ok(height(21, -138) < 2)
  assert.equal(interiorAt(LIMIT), -1)
  assert.ok(!walkable(LIMIT + 1, 0))
})

test('the visible beacons and mountain outcrops stop movement and projectiles', () => {
  for (const [i, p] of WILDS.entries()) {
    const q = plinths[i]
    assert.equal(regionAt(p.x, p.z), p.name)
    assert.ok(!walkable(q.x, q.z))
    assert.ok(!clearShot(p, q))
  }
  let crags = 0,
    pines = 0
  for (let i = -13; i < -9; i++) {
    for (let j = -14; j < -9; j++) {
      const { rocks } = grove(i, j)
      for (const r of rocks.filter((r) => r.crag)) {
        assert.ok(!walkable(r.x, r.z))
        crags++
      }
    }
    for (let j = 1; j < 6; j++) pines += grove(i, j).trees.filter((t) => t.kind >= 2).length
  }
  assert.ok(crags > 10 && pines > 60)
})

test('passage and multiplayer travel reach every new waystone, restore facing, and reject nonexistent destinations', () => {
  const w = createWorld()
  w.publicRealm = true
  const p = join(w, 'A', 'Thorn'),
    q = join(w, 'B', 'Flint', { scrolls: [0, 3, 0] })
  assert.equal(p.yaw, Math.PI)
  for (const point of WILDS) {
    const i = WAYPOINTS.indexOf(point)
    assert.ok(i >= 7)
    p.yaw = -0.8
    step(w, { A: { action: 'travel:' + i }, B: { action: 'scroll:1:' + i } })
    assert.equal(p.yaw, Math.PI)
    assert.equal(p.x, point.x)
    assert.equal(p.z, point.z)
    assert.ok(walkable(q.x, q.z))
    const d = Math.hypot(q.x - p.x, q.z - p.z)
    assert.ok(d > 0.91 && d < 4)
    assert.ok(w.enemies.some((e) => e.patrol && Math.hypot(e.x - p.x, e.z - p.z) < 25 && e.level >= 7))
  }
  assert.equal(q.scrolls[1], 0)
  for (const prefix of ['travel:', 'scroll:1:']) {
    assert.equal(validAction(prefix + WAYPOINTS.length), false)
    assert.equal(validAction(prefix + '07'), false)
  }
})

test('adding the new patrols to 0.5 saves preserves depleted posts, IDs and facing across reloads', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Sable')
  p.yaw = -1.52
  delete w.highlands
  w.enemies = w.enemies.filter((e) => e.post == null || (e.post > 0 && e.post < 32))
  const upgraded = loadWorld(saveWorld(w))
  assert.equal(upgraded.players.me.yaw, p.yaw)
  const original = upgraded.enemies.filter((e) => e.post == null || e.post < 32)
  assert.deepEqual(original, w.enemies)
  assert.equal(new Set(upgraded.enemies.map((e) => e.id)).size, upgraded.enemies.length)
  assert.ok(upgraded.enemies.some((e) => e.post === 32))
  upgraded.enemies = upgraded.enemies.filter((e) => e.post !== 32)
  assert.deepEqual(loadWorld(saveWorld(upgraded)), upgraded)
  const shared = loadWorld(saveWorld({ ...w, players: {} }), { party: true })
  assert.ok(shared.enemies.some((e) => e.post === 32))
  assert.deepEqual(loadWorld(saveWorld(shared), { party: true }), shared)
})

test('two mages can walk down Frostvein and defeat the patrol together with combat inputs', () => {
  const w = createWorld()
  w.publicRealm = true
  const p = join(w, 'A', 'Thorn', { level: 10, weapon: 3, weapons: [0, 3] })
  const q = join(w, 'B', 'Flint', { level: 10, armor: 3, armors: [0, 3] })
  step(w, { A: { action: 'travel:7' }, B: { action: 'travel:7' } })
  const top = height(p.x, p.z)
  const gold = [p.gold, q.gold]
  // Both patrol members survive the opening exchange and can return fire.
  for (let i = 0; i < 140; i++) {
    const input = { cast: i % 7 ? 0 : 1, auto: true, x: i < 35 ? -0.23 : 0, z: i < 35 ? 1 : 0 }
    step(w, { A: input, B: input }, 0.05)
    if (i === 79) {
      assert.equal(p.kills + q.kills, 0)
      assert.ok(p.hp < p.maxHp || q.hp < q.maxHp)
    }
    assert.ok(p.hp > 0 && q.hp > 0)
  }
  assert.ok(height(p.x, p.z) < top - 0.75)
  assert.ok(p.kills >= 2 && q.kills >= 2)
  assert.ok(p.gold > gold[0] && q.gold > gold[1])
})
