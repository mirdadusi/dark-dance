import assert from 'node:assert/strict'
import { createWorld, join } from '../src/core/sim.js'
import { readState } from '../src/net/stream.js'
import { canDeliver, sendState } from '../src/server/delivery-gateway.js'
import { acceptInput, inputForStep } from '../src/server/realm-input.js'
import { realmBroadcast } from '../src/server/realm-stream.js'

export function receiver(id) {
  const ws = {
    readyState: 1, bufferedAmount: 0, messages: [],
    send(text) { this.messages.push(JSON.parse(text)) },
    close(code) { this.closed = code; this.readyState = 2 },
    terminate() { this.closed = 1006; this.readyState = 2 },
  }
  return { id, ws, actions: [], input: {} }
}

export const gatewaySteps = {
  'three compact readers watching the same fight'(c) {
    const world = createWorld()
    world.publicRealm = true
    const members = ['current', 'owner', 'stalled'].map(id => {
      join(world, id, id)
      return { ...receiver(id), stream: 2, packed: true }
    })
    world.drops.push({ id: 'flask', owner: 'owner', slot: 'potion', x: 1, z: 1 })
    c.room = { world, members }
    c.update = (now, events = []) => {
      const project = realmBroadcast(c.room, events)
      for (const peer of members) {
        if (!canDeliver(peer, now)) continue
        sendState(peer, project(peer))
        peer.view = readState(peer.view, peer.ws.messages.at(-1), peer.id)
      }
    }
    c.update(0)
  },
  'two readers fall behind and one drains after a pickup'(c) {
    const { world, members: [, owner, stalled] } = c.room
    owner.ws.bufferedAmount = stalled.ws.bufferedAmount = 256 * 1024
    c.update(100)
    owner.ws.bufferedAmount = 128 * 1024
    world.drops.length = 0
    world.players.owner.gold += 17
    acceptInput(owner, { seq: 42, x: 1 }, 200)
    inputForStep(owner, 200)
    c.update(200, [{ type: 'gold', id: 'owner', value: 17 }])
    acceptInput(owner, { seq: 43, x: 0 }, 250)
    owner.ws.bufferedAmount = 64 * 1024
    c.update(300, [{ type: 'xp', id: 'current', value: 5 }])
    c.update(5100)
  },
  'one stays current, one gets a private reset and only the stalled reader disconnects'(c) {
    const { world, members: [current, owner, stalled] } = c.room
    assert.equal(current.ws.messages.length, 5)
    assert.equal(current.ws.closed, undefined)
    assert.ok(current.ws.messages.slice(1).every(m => !m.patch.reset && m.ack === undefined))
    assert.equal(current.view.players.owner.gold, undefined)
    assert.deepEqual(current.view.drops, [])
    assert.deepEqual(current.ws.messages[2].events, [])
    assert.equal(owner.ws.messages.length, 3)
    const reset = owner.ws.messages[1]
    assert.equal(reset.patch.reset, true)
    assert.deepEqual(reset.hero, JSON.parse(JSON.stringify(world.players.owner)))
    assert.equal(reset.ack, 42)
    assert.deepEqual(reset.drops, [])
    assert.deepEqual(reset.events, [])
    assert.ok(!owner.ws.messages[2].patch.reset)
    assert.equal(owner.ws.closed, undefined)
    assert.equal(stalled.ws.messages.length, 1)
    assert.equal(stalled.ws.closed, 1006)
  },
}
