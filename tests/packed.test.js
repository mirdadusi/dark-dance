import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'
import { decodeEffects } from '../src/net/packed.js'

function town() {
  const world = createWorld()
  world.publicRealm = true
  const byId = new Map()
  for (let i = 0; i < 80; i++) {
    const p = join(world, 'p' + i, 'Guest' + i)
    Object.assign(p, { x: 2, z: 2 })
    byId.set(p.id, { profile: { friends: [] } })
  }
  return { world, byId }
}

test('packed and plain neighbours coexist, keep loot private and recover after reset', () => {
  const room = town(),
    w = room.world
  const packed = { id: 'p0', packed: true },
    plain = { id: 'p1' }
  const drop = { id: 'drop1', owner: 'p0', slot: 'potion', x: 3, z: 4 }
  w.drops.push(drop)
  let a, b
  for (let i = 0; i < 6; i++) {
    if (i === 2) drop.x = 4
    if (i === 3) packed.rows = plain.rows = null
    if (i === 4) w.drops.length = 0
    w.players.p2.x += 0.1
    w.players.p2.frozen = i === 1 ? 0.4 : 0
    const events = [
      { type: 'hit', id: 'enemy31', x: 1.75, z: 2, value: 1, source: 'p0' },
      { type: 'cast', id: 'p2', x: 3, z: -1, yaw: 1.125, spell: 0, style: 1, hue: 3, rune: 2 },
      { type: 'gold', id: 'p0', value: 42 },
    ]
    const send = realmBroadcast(room, events)
    const raw = JSON.parse(send(packed)),
      old = JSON.parse(send(plain))
    assert.ok(Array.isArray(raw.events[0]))
    assert.equal(raw.drops === undefined, i === 1 || i === 5)
    assert.equal(raw.patch.reset, i === 0 || i === 3)
    assert.deepEqual(old.events, events.slice(0, 2))
    assert.deepEqual(old.drops, [])
    decodeEffects(raw)
    assert.deepEqual(raw.events, events)
    a = readState(a, raw, packed.id)
    b = readState(b, old, plain.id)
    assert.deepEqual(a.drops, w.drops)
    assert.deepEqual(a.players.p2, b.players.p2)
    assert.equal(b.players.p0.gold, undefined)
  }
})

test('in a crowded fight, smaller packets preserve combat events and new missile data', () => {
  const room = town(),
    w = room.world,
    commands = {}
  const packed = { id: 'p0', packed: true },
    plain = { id: 'p0' }
  let a,
    b,
    total = 0,
    base = 0
  for (const [id, p] of Object.entries(w.players))
    commands[id] = { auto: true, x: Math.sin(+id.slice(1)), z: 0, cast: 0 }
  for (let n = 0; n < 40; n++) {
    const events = step(w, commands, 0.1)
    const send = realmBroadcast(room, events)
    const raw = send(packed),
      old = send(plain)
    const m = JSON.parse(raw),
      other = JSON.parse(old)
    decodeEffects(m)
    a = readState(a, m, packed.id)
    b = readState(b, other, plain.id)
    if (n) {
      total += raw.length
      base += old.length
    }
    assert.deepEqual(a.players, b.players)
    assert.deepEqual(a.enemies, b.enemies)
    assert.deepEqual(
      a.bolts.map((x) => [x.id, x.owner, x.kind, x.hue, x.hostile]),
      b.bolts.map((x) => [x.id, x.owner, x.kind, x.hue, x.hostile]),
    )
    assert.deepEqual(
      m.events.map((e) => [e.id, e.type, e.source, e.spell, e.value]),
      other.events.map((e) => [e.id, e.type, e.source, e.spell, e.value]),
    )
    for (let i = 0; i < a.bolts.length; i++)
      for (let k of ['x', 'z', 'vx', 'vz', 'life'])
        assert.ok(Math.abs(a.bolts[i][k] - b.bolts[i][k]) < 0.00051)
  }
  assert.ok(total < base * 0.9, total + '/' + base)
})
