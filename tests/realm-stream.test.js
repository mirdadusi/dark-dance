import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/sim.js'
import { realmBroadcast } from '../src/realm-stream.js'
import { readState } from '../src/stream.js'
import { floors } from '../src/abyss-plan.js'

function town(count = 2) {
  const world = createWorld()
  world.publicRealm = true
  const room = { world, byId: new Map() }
  for (let i = 0; i < count; i++) {
    const id = 'p' + i
    join(world, id, 'Guest' + i)
    room.byId.set(id, { profile: { friends: [] } })
  }
  return room
}
const next = (send, peer, before) => readState(before, JSON.parse(send(peer)), peer.id)

test('local frames keep private records separate and advance motion without modifying the previous frame', () => {
  const room = town(),
    w = room.world
  const a = { id: 'p0' },
    b = { id: 'p1' }
  w.players.p1.gold = 724
  w.players.p0.weapons.push(2)
  w.drops.push({ owner: 'p0', name: 'gem' })
  const start = realmBroadcast(room, [{ type: 'gold', id: 'p1', value: 724 }])
  const first = next(start, a)
  const other = next(start, b)
  assert.equal(first.players.p1.gold, undefined)
  assert.equal(first.drops.length, 1)
  assert.equal(other.drops.length, 0)
  assert.equal(other.players.p0.weapons, undefined)
  assert.equal(other.players.p1.gold, 724)
  const priorX = first.players.p1.x
  const events = step(w, { p1: { x: 1, auto: true, cast: 0 } }, 0.05)
  const message = JSON.parse(realmBroadcast(room, events)(a))
  assert.equal(message.hero.weapons, undefined)
  const moved = readState(first, message, a.id)
  assert.equal(first.players.p1.x, priorX)
  assert.ok(moved.players.p1.x > priorX)
  assert.equal(moved.bolts[0].owner, 'p1')
  assert.deepEqual(moved.players.p0.weapons, [0, 2])
  w.players.p0.gold++
  w.bolts = []
  w.broken = { 7: 94 }
  const final = next(realmBroadcast(room, []), a, moved)
  assert.equal(final.players.p0.gold, 26)
  assert.deepEqual(final.bolts, [])
  assert.deepEqual(final.broken, { 7: 94 })
})

test('crowds preserve friends, private events and clan counts, remove distant mages and resync after a dropped frame', () => {
  const room = town(109),
    w = room.world,
    peer = { id: 'p0' }
  assert.equal(new Set(Object.values(w.players).map((p) => p.x + ',' + p.z)).size, 109)
  const friend = w.players.p108,
    rival = w.players.p107
  room.byId.get(peer.id).profile.friends.push(friend.id)
  friend.x = 3
  rival.x = 127
  rival.clan = 'wolves'
  const m = JSON.parse(
    realmBroadcast(room, [
      { type: 'gold', id: 'p107', value: 411 },
      { type: 'gold', id: 'p0', value: 17 },
    ])(peer),
  )
  assert.deepEqual(
    m.events.map((e) => e.value),
    [17],
  )
  const first = readState(null, m, peer.id)
  assert.equal(first.online, 109)
  assert.ok(Object.keys(first.players).length <= 26)
  assert.equal(first.players[friend.id].name, friend.name)
  assert.equal(first.players[rival.id], undefined)
  assert.equal(first.clanRoster[rival.id].clan, 'wolves')
  assert.equal(first.clanRoster[rival.id].gold, undefined)
  friend.x = 120
  const later = next(realmBroadcast(room, []), peer, first)
  assert.equal(later.players[friend.id], undefined)
  w.players.p0.x = 121
  w.players.p0.gold = 567
  realmBroadcast(room, [])
  peer.rows = null
  const back = next(realmBroadcast(room, []), peer, later)
  assert.equal(back.players.p0.gold, 567)
  assert.equal(back.players[friend.id].x, 120)
  assert.equal(back.players[rival.id].clan, 'wolves')
  assert.equal(back.players.p1, undefined)
})

test('an active dungeon map keeps the status of both remote seal guards', () => {
  const room = town(65),
    w = room.world,
    peer = { id: 'p0' }
  Object.assign(w.players.p0, { x: floors[0].cx, z: 23 })
  const guard = { ...w.enemies[0], x: floors[0].cx + 24, z: -86, abyss: 0, guard: 1, id: 'guard1' }
  w.enemies.push(guard)
  const current = next(realmBroadcast(room, []), peer)
  assert.ok(current.enemies.some((e) => e.id === guard.id))
  w.enemies.pop()
  assert.ok(!next(realmBroadcast(room, []), peer, current).enemies.some((e) => e.id === guard.id))
})

test('older sessions stay bounded as population grows and still see nearby scenery break', () => {
  const room = town(80)
  const me = { id: 'p0' }
  const send = realmBroadcast(room, [
    { type: 'shatter', id: 'p79', x: 0, z: 0, slot: 0 },
    { type: 'notice', id: 'p79', message: 'private' },
  ])
  const legacy = JSON.parse(send(me, true))
  assert.ok(Object.keys(legacy.world.players).length <= 13)
  assert.equal(legacy.world.online, 80)
  assert.equal(legacy.hero.gold, 25)
  assert.ok(Object.values(legacy.world.players).every((p) => !('gold' in p)))
  assert.deepEqual(
    legacy.events.map((e) => e.type),
    ['shatter'],
  )
  assert.deepEqual(legacy.events, JSON.parse(send(me)).events)
})

test('broad-phase lookup keeps every target in reach in simulation order, including across negative grid edges', async () => {
  const { battleGrid } = await import('../src/battle-grid.js')
  const rows = Array.from({ length: 250 }, (_, i) => ({
    x: ((i % 17) - 8) * 0.81,
    z: (Math.floor(i / 17) - 7) * 0.81,
  }))
  for (const radius of [0.81, 36]) {
    const around = battleGrid(rows, radius)
    for (const point of rows) {
      const inRange = (a) => Math.hypot(a.x - point.x, a.z - point.z) <= radius
      assert.deepEqual(around(point).filter(inRange), rows.filter(inRange))
    }
  }
})
