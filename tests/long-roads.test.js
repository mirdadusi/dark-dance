import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, resumeHero, saveWorld, loadWorld, step, validAction } from '../src/core/sim.js'
import { vaults, vaultTask, vaultBoss, vaultInteraction } from '../src/expeditions/vaults/vaults.js'
import { vaultDestination } from '../src/expeditions/vaults/vault-ui.js'
import { walkable, height } from '../src/world/land.js'
import { entrance, LIMIT, WAYPOINTS, INTERIORS } from '../src/world/places.js'
import { roomShift, migrateHero } from '../src/world/geography.js'
import { farRoads, reaches, biome, frontierPosts } from '../src/world/frontier.js'
import { rookPass, rookFlights } from '../src/render/world/fauna.js'

const place = (p, { x, z }) => Object.assign(p, { x, z })
const use = (w, p, slot) => step(w, { [p.id]: { action: 'vow:' + slot } })

for (const v of vaults)
  test(v.name + ' has four clues, a shared guardian and a permanent personal outcome', () => {
    let w = createWorld()
    if (v.room < 2) w.entered[v.room] = true
    let p = join(w, 'me', 'Ena', { level: 20 })
    place(p, entrance(v.room))
    use(w, p, v.order[0])
    assert.equal(p.vows[v.i], 0)
    assert.equal(validAction('vow:5'), false)
    for (const slot of [...v.order, 4]) {
      const target = vaultDestination(w, p, String(slot))
      assert.ok(walkable(target.x, target.z))
      place(p, target)
      assert.equal(vaultInteraction(w, p)[0], 'vow:' + slot)
      use(w, p, slot)
    }
    assert.equal(p.vows[v.i], 5)
    assert.ok(vaultBoss(w, v))
    w = loadWorld(saveWorld(w))
    p = w.players.me
    const guardian = vaultBoss(w, v)
    assert.equal(guardian.name, v.boss)
    assert.equal(vaultTask(w, p, v).slots[0], 5)
    const friend = join(w, 'friend', 'Sal', { level: 20 })
    friend.vows[v.i] = 4
    place(friend, v.places[4])
    use(w, friend, 4)
    assert.equal(w.enemies.filter((e) => e.kind === 'warden' && e.vault === v.i).length, 1)
    const late = join(w, 'late', 'Ivo')
    place(late, v.places[4])
    for (const member of [p, friend]) place(member, { x: guardian.x, z: guardian.z + 2.6 })
    // Exercise actual hit detection and group credit without waiting for several minutes of combat.
    guardian.hp = 1
    step(w, { me: { cast: 0, auto: true } }, 0.52)
    assert.equal(vaultBoss(w, v), undefined)
    assert.equal(w.won, false)
    assert.equal(w.completed, false)
    assert.equal(late.vows[v.i], 0)
    for (const [member, slot] of [
      [p, 6],
      [friend, 7],
    ]) {
      assert.equal(member.vows[v.i], 6)
      place(member, v.places[slot])
      use(w, member, slot)
      const { maxHp, power, gold } = member
      place(member, v.places[4])
      use(w, member, 4)
      use(w, member, 4)
      assert.equal(member.gold, gold + 28 * v.level)
      assert.equal(member.vows[v.i], slot + 3)
      assert.equal(member.maxHp, maxHp + (slot === 6 ? 15 : 0))
      assert.equal(member.power, power + (slot === 7 ? 3 : 0))
    }
    delete w.players.friend
    delete w.players.late
    w.drops = w.drops.filter((d) => d.owner === 'me')
    const restored = loadWorld(saveWorld(w))
    assert.equal(restored.players.me.maxHp, p.maxHp)
    assert.equal(restored.players.me.vows[v.i], 9)
  })

test('old castle saves retain positions, patrols and HP and migrate once', () => {
  const w = createWorld(),
    p = join(w, 'me', 'Arvid')
  step(w, { me: { action: 'travel:3' } })
  step(w, { me: { action: 'enter:0' } })
  assert.ok(w.entered[0])
  const snapshot = saveWorld(w)
  const old = snapshot.world
  delete old.expanse
  delete old.players.me.vows
  old.players.me.x -= roomShift
  const frontierEnd = Math.max(...old.enemies.filter((e) => e.patrol).map((e) => e.post))
  old.enemies = old.enemies.filter((e) => !e.patrol || e.post <= frontierEnd - 2 * frontierPosts.length)
  for (const e of old.enemies.filter((e) => e.castle === 0)) {
    e.x -= roomShift
    e.home.x -= roomShift
    e.tx = p.x - roomShift
  }
  const upgraded = loadWorld(snapshot)
  assert.equal(upgraded.players.me.x, p.x)
  assert.ok(upgraded.expanse)
  assert.deepEqual(upgraded.players.me.vows, [0, 0, 0])
  const guard = upgraded.enemies.find((e) => e.castle === 0)
  assert.equal(guard.tx, p.x)
  assert.equal(guard.hp, w.enemies.find((e) => e.id === guard.id).hp)
  assert.equal(upgraded.enemies.length, w.enemies.length)
  assert.deepEqual(loadWorld(saveWorld(upgraded)).enemies, upgraded.enemies)
  assert.equal(old.players.me.x, p.x - roomShift)
})

test('old waystone saves follow moved gates except during combat', () => {
  for (const [i, [x, z]] of [
    [-78, -49],
    [81, -58],
    [-78, 62],
    [59, 83],
  ].entries()) {
    const p = { x, z, hp: 10, combat: 5 }
    migrateHero(p, INTERIORS)
    assert.equal(p.x, x)
    p.combat = 0
    migrateHero(p, INTERIORS)
    assert.equal(p.x, INTERIORS[i].x)
    assert.equal(p.z, INTERIORS[i].z)
  }
})

test('four provinces have connected roads and usable waystones', () => {
  assert.equal(LIMIT, 344)
  const w = createWorld(),
    p = join(w, 'me', 'Sora')
  for (const [i, r] of reaches.entries()) {
    assert.equal(WAYPOINTS[12 + i], r)
    assert.ok(Object.values(biome(r.x, r.z)).some((x) => x > 0.95))
    step(w, { me: { action: 'travel:' + (12 + i) } })
    assert.ok(Math.hypot(p.x - r.x, p.z - r.z) < 3, r.name)
  }
  for (const road of farRoads)
    for (let j = 1; j < road.length; j++) {
      const [a, b] = road[j - 1],
        [c, d] = road[j]
      const len = Math.hypot(a - c, b - d),
        n = Math.ceil(len * 4)
      let last = height(a, b)
      for (let i = 1; i <= n; i++) {
        const x = a + ((c - a) * i) / n,
          z = b + ((d - b) * i) / n
        assert.ok(walkable(x, z), 'Blocked road ' + [x, z])
        assert.ok((Math.abs(height(x, z) - last) * n) / len < 0.65, 'Steep road ' + [x, z])
        last = height(x, z)
      }
    }
})

test('birds fly through, bank and disperse, then return on another course', () => {
  const initial = rookPass(-1, -2, 0)
  assert.deepEqual(rookPass(-1, -2, 0), initial)
  const next = rookPass(-1, -2, 10)
  assert.ok(Math.hypot(next[0].x - initial[0].x, next[0].z - initial[0].z) > 48)
  assert.notEqual(initial[0].bank, next[0].bank)
  assert.deepEqual(rookPass(-1, -2, 25), [])
  const headings = new Set(),
    sizes = new Set()
  for (let t = 0; t < 660; t++) {
    const f = rookPass(-1, -2, t)
    if (f.length && !rookPass(-1, -2, t - 1).length) headings.add(f[0].yaw.toFixed(2))
    sizes.add(f.length)
  }
  assert.ok(headings.size > 4)
  assert.ok(sizes.size >= 3)
})

test('a returning visitor stays outside until the current siege is resolved', () => {
  const w = createWorld()
  w.entered[0] = true
  const p = join(w, 'visitor', 'Davi')
  place(p, entrance(0))
  delete w.players.visitor
  w.war = { phase: 'siege', castle: 0, roster: ['attacker', 'defender'] }
  const visitor = resumeHero(w, 'visitor', p)
  assert.equal(visitor.x, INTERIORS[0].x)
  assert.equal(visitor.z, INTERIORS[0].z)
})
test('a realm snapshot reuses its 25 rook paths and expires on a grid change or clock rewind', () => {
  let calls = 0
  const flights = rookFlights((...args) => { calls++; return rookPass(...args) })
  for (const [x, z, time, total] of [[-1,-2,0,25],[-1,-2,0,25],[-1,-2,10,50],[0,-2,10,75],[0,0,10,100],[0,0,1,125]]) {
    const actual = flights(x, z, time)
    const expected = []
    for (let i = x - 2; i <= x + 2; i++)
      for (let j = z - 2; j <= z + 2; j++) expected.push(...rookPass(i, j, time))
    assert.deepEqual(actual, expected)
    assert.equal(calls, total)
  }
})
