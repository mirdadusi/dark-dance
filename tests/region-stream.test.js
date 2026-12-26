import assert from 'node:assert/strict'
import test from 'node:test'
import { createWorld, join } from '../src/core/sim.js'
import { FORGE, AXIS } from '../src/expeditions/othrys/othrys-plan.js'
import { EIRN } from '../src/expeditions/eirn/eirn-plan.js'
import { readState } from '../src/net/stream.js'
import { realmBroadcast } from '../src/server/realm-stream.js'

function observers() {
  const world = createWorld()
  world.publicRealm = true
  const room = { world }
  const peers = [{ id: 'alice', packed: true }, { id: 'bob' }]
  for (const peer of peers) join(world, peer.id, peer.id).x = FORGE
  function publish(events = []) {
    const send = realmBroadcast(room, events)
    return peers.map(peer => {
      const message = JSON.parse(send(peer))
      peer.view = readState(peer.view, message, peer.id)
      return message
    })
  }
  return { world, room, peers, publish }
}

test('a changing encounter survives a skipped send, a sibling fight stays hidden and the baseline is independent', () => {
  const { world, peers, publish } = observers()
  const [steady, returning] = peers
  const first = publish()
  const old = steady.view
  world.othrys.axis.first = 'unseen-player'
  world.othrys.forge.remaining = 3.125
  world.othrys.forge.nonce = 76
  const changed = publish()
  for (const { patch } of changed) {
    assert.equal(patch.world.othrys.forge.remaining, 3.125)
    assert.equal(patch.world.othrys.forge.nonce, 76)
    assert.equal(patch.world.othrys.axis.first, '')
  }
  assert.equal(first[0].patch.world.othrys.forge.nonce, 0)
  assert.equal(old.othrys.forge.remaining, 0)
  world.othrys.axis.remaining = 8.5
  returning.rows = null
  const [delta, reset] = publish()
  assert.equal(delta.patch.reset, false)
  assert.ok(!Object.hasOwn(delta.patch.world, 'othrys'))
  assert.equal(reset.patch.reset, true)
  assert.deepEqual(reset.patch.world.othrys, changed[1].patch.world.othrys)
  assert.deepEqual(steady.view.othrys, returning.view.othrys)
  for (const { patch } of publish()) assert.ok(!Object.hasOwn(patch.world, 'othrys'))
})

test('equal-looking sibling slots refresh on crossing and an old continent is cleared only once', () => {
  const { world, peers, publish } = observers()
  const [mover, waiting] = peers
  const first = publish()
  world.players.alice.x = AXIS
  const [arrival, stable] = publish()
  assert.deepEqual(arrival.patch.world.othrys, first[0].patch.world.othrys)
  assert.ok(!Object.hasOwn(stable.patch.world, 'othrys'))
  world.othrys.axis.first = 'alice'
  publish()
  assert.equal(mover.view.othrys.axis.first, 'alice')
  assert.equal(waiting.view.othrys.axis.first, '')
  world.players.alice.x = EIRN
  const [shore] = publish()
  assert.deepEqual(shore.patch.world.eirn, world.eirn)
  assert.equal(shore.patch.world.othrys, null)
  const [quiet] = publish()
  assert.ok(!Object.hasOwn(quiet.patch.world, 'eirn'))
  assert.ok(!Object.hasOwn(quiet.patch.world, 'othrys'))
  world.players.alice.x = 0
  assert.equal(publish()[0].patch.world.eirn, null)
  assert.ok(!Object.hasOwn(publish()[0].patch.world, 'eirn'))
})

test('the same visible room is serialized once even with both full and differential clients', () => {
  const { world, peers, publish } = observers()
  publish()
  peers[0].rows = null
  let reads = 0
  Object.defineProperty(world.othrys.forge, 'remaining', {
    enumerable: true, get() { reads++; return 0.125 },
  })
  for (const { patch } of publish()) assert.equal(patch.world.othrys.forge.remaining, 0.125)
  assert.equal(reads, 1)
  const send = realmBroadcast({ world }, [])
  const legacy = JSON.parse(send(peers[1], true))
  assert.deepEqual(legacy.world.othrys, peers[1].view.othrys)
})

test('shared public rows keep private events, local additions and their removals per receiver', () => {
  const { room, world, peers, publish } = observers()
  room.byId = new Map()
  for (let i = 0; i < 63; i++) join(world, 'mage' + i, 'mage' + i)
  for (const p of Object.values(world.players)) {
    Object.assign(p, { x: FORGE, z: 2 })
    room.byId.set(p.id, { profile: { friends: [] } })
  }
  const [a, b] = peers
  b.packed = true
  const [first, second] = publish([{ type: 'gold', id: a.id, value: 15 }])
  assert.equal(first.events[0].value, 15)
  assert.deepEqual(second.events, [])
  assert.ok(a.rows === b.rows)
  const friends = room.byId.get(b.id).profile.friends
  friends.push('mage62')
  const [alone, together] = publish()
  assert.deepEqual(alone.patch.players, [])
  assert.equal(together.patch.players[0][0], 'mage62')
  assert.equal(a.rows.base, b.rows.base)
  assert.ok(a.rows !== b.rows)
  friends.pop()
  const [normal, leaving] = publish()
  assert.deepEqual(normal.patch.gone, [])
  assert.deepEqual(leaving.patch.gone, ['mage62'])
  assert.ok(a.rows === b.rows)
  assert.equal(b.view.players.mage62, undefined)
  assert.equal(a.view.players.mage62, undefined)
})
