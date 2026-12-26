import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { partyBroadcast } from '../src/net/party-stream.js'
import { readState } from '../src/net/stream.js'
import { MageOwners } from '../src/server/realm-ownership.js'

test('one writer per mage per world, stale close and deferred input cannot take over a return', () => {
  const members = new MageOwners(), other = new MageOwners()
  const old = { id: 'm' }, current = { id: 'm' }
  assert.ok(members.claim(old))
  assert.ok(other.claim({ id: 'm' }))
  assert.ok(!members.claim(current))
  assert.ok(members.delete(old))
  assert.ok(members.claim(current))
  assert.ok(!members.delete(old))
  assert.ok(!members.has(old))
  assert.ok(members.has(current))
  assert.equal(members.size, 1)
  assert.deepEqual([...members], [current])
  assert.equal(members.get('m'), current)
})

test('invitation parties own separate crypts and repair a missed transfer without losing companions', () => {
  function party() {
    const world = createWorld()
    const members = new Set([{ id: 'a', partyStream: 3 }, { id: 'b', partyStream: 3 }])
    for (const { id } of members) join(world, id, id)
    return { world, members }
  }
  const main = party(), other = party()
  const [a, b] = main.members
  const send = partyBroadcast(main, [])
  const before = readState(null, JSON.parse(send(a)), a.id)
  const privateView = JSON.parse(partyBroadcast(other, [])([...other.members][0])).world
  const cross = (action) => step(main.world, { a: { action }, b: { action } }, 0.05)
  cross('travel:5')
  partyBroadcast(main, cross('enter:2'))(b)
  const next = partyBroadcast(main, [])
  const back = JSON.parse(next(a))
  assert.ok(back.world)
  assert.equal(JSON.parse(next(b)).patch.v, 3)
  const after = readState(before, back, a.id)
  assert.equal(after.entered[2], true)
  assert.equal(after.enemies.filter(e => e.dungeon === 0 && e.kind === 'warden').length, 3)
  assert.deepEqual(Object.keys(after.players), ['a', 'b'])
  assert.deepEqual(other.world.entered, privateView.entered)
  assert.equal(other.world.entered[2], false)
})

test('each catalog entry owns a separate view, even across a short gap or a siege priority', async () => {
  const { ROOMS } = await import('../src/world/places.js')
  const { sceneZone } = await import('../src/server/world-zones.js')
  const { realmBroadcast } = await import('../src/server/realm-stream.js')
  const world = createWorld()
  world.publicRealm = true
  const room = { world, byId: new Map() }
  const add = (id, x) => {
    Object.assign(join(world, id, id), { x, z: 0 })
    room.byId.set(id, { profile: { friends: [] } })
  }
  for (const [i, zone] of ROOMS.entries()) {
    assert.equal(sceneZone(zone.cx), zone, zone.name)
    add('room' + i, zone.cx)
  }
  add('a', ROOMS[0].cx + 34)
  add('b', ROOMS[1].cx - 34)
  assert.ok(world.players.b.x - world.players.a.x < 48)
  for (let i = 0; i < 65; i++) add('road' + i, 0)
  room.byId.get('a').profile.friends.push('b')
  world.war = { roster: ['a', 'b', 'room0'] }
  const { x, z } = world.players.b
  world.bolts.push({ id: 'trap', kind: 'arcane', x, z, life: 1, hostile: true })
  const send = realmBroadcast(room, [{ type: 'shatter', x, z }, { type: 'war', x, z }])
  for (const legacy of [true, false]) {
    const packet = JSON.parse(send({ id: 'a', packed: true }, legacy))
    const view = readState(null, packet, 'a')
    assert.deepEqual(Object.keys(view.players).sort(), ['a', 'room0'])
    assert.equal(view.bolts.length, 0)
    assert.deepEqual(packet.events.map(e => e.type), ['war'])
  }
  for (const [i, zone] of ROOMS.entries()) {
    const id = 'room' + i
    const view = readState(null, JSON.parse(send({ id })), id)
    for (const actor of Object.values(view.players)) assert.equal(sceneZone(actor.x), zone)
  }
})
