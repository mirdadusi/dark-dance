import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { partyBroadcast } from '../src/net/party-stream.js'
import { partyView } from '../src/net/hero-snapshot.js'
import { readState } from '../src/net/stream.js'

const wire = x => JSON.parse(JSON.stringify(x))

test('party updates preserve complete exact views across turnover, travel and skipped writes', () => {
  const world = createWorld()
  const hero = join(world, 'a', 'Alia')
  const other = join(world, 'b', 'Bee')
  const modern = { id: 'a', partyStream: 3 }
  const legacy = { id: 'b' }
  const room = { world, members: new Set([modern, legacy]) }
  let previous, sizes = 0, fullSizes = 0
  for (let tick = 0; tick < 60; tick++) {
    if (tick === 8) hero.gold++
    if (tick === 9) hero.echo = { stage: 1 }
    if (tick === 10) delete hero.echo
    if (tick === 20) world.enemies.splice(5, 3)
    if (tick === 25) world.enemies.reverse()
    if (tick === 28) modern.synced = false
    if (tick === 32) join(world, 'c', 'Cress')
    if (tick === 38) delete world.players.c
    const events = step(world, {
      a: { x: 1, z: 0, cast: tick % 12 === 0 ? 0 : -1 },
      b: { action: tick === 3 ? 'travel:1' : undefined },
    }, .05)
    const send = partyBroadcast(room, events)
    const full = send(legacy)
    assert.deepEqual(JSON.parse(full).world, wire(partyView(world, other.id)))
    if (tick === 28) continue
    const raw = send(modern)
    const m = JSON.parse(raw)
    if (tick === 0 || tick === 29) assert.ok(m.world)
    else assert.equal(m.patch.v, 3)
    const saved = wire(previous || {})
    const current = readState(previous, m, modern.id)
    if (previous) assert.deepEqual(previous, saved)
    assert.deepEqual(current, wire(partyView(world, modern.id)))
    assert.deepEqual(m.events, wire(events))
    previous = current
    sizes += raw.length
    fullSizes += full.length
  }
  assert.ok(sizes < fullSizes / 2)
})

test('private duel clocks stay owner-only in deltas and are cleared even on an otherwise unchanged frame', () => {
  const a = { id: 'a', partyStream: 3 }, b = { id: 'b', partyStream: 3 }
  const players = { a: { id: 'a', duel: { peer: 'b' } }, b: { id: 'b', duel: { peer: 'a' } } }
  const room = { members: new Set([a,b]), world: { players, enemies: [], time: 1 } }
  for (let i = 0; i < 4; i++) {
    if (i === 1) players.a.duel.guardUntil = 5000
    if (i === 2) players.b.duel.counterUntil = 7500
    if (i === 3) delete players.a.duel.guardUntil
    const send = partyBroadcast(room, [])
    for (const peer of room.members) {
      const raw = send(peer)
      assert.ok(!raw.includes(peer === a ? 'counterUntil' : 'guardUntil'))
      peer.state = readState(peer.state, JSON.parse(raw), peer.id)
      assert.deepEqual(peer.state, wire(partyView(room.world, peer.id)))
    }
  }
})
