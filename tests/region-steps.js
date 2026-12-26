import assert from 'node:assert/strict'
import { createWorld, join } from '../src/core/sim.js'
import { FORGE } from '../src/expeditions/othrys/othrys-plan.js'
import { readState } from '../src/net/stream.js'
import { realmBroadcast } from '../src/server/realm-stream.js'

export const regionSteps = {
  'two receivers watching the same expedition room'(c) {
    c.room = { world: createWorld() }
    const world = c.room.world
    world.publicRealm = true
    c.a = { id: 'a', packed: true }
    c.b = { id: 'b' }
    for (const p of [c.a, c.b]) join(world, p.id, p.id).x = FORGE
    world.othrys.forge.remaining = 1.25
    const send = realmBroadcast(c.room, [])
    for (const p of [c.a, c.b]) p.view = readState(undefined, JSON.parse(send(p)), p.id)
  },
  'a hidden fight changes and one receiver loses its baseline'(c) {
    c.room.world.othrys.axis.first = 'hidden-participant'
    c.b.rows = null
    const send = realmBroadcast(c.room, [])
    c.fresh = JSON.parse(send(c.b))
    c.steady = JSON.parse(send(c.a))
  },
  'omit the unchanged encounter for the continuous receiver and refresh it for the other'(c) {
    assert.equal(c.steady.patch.reset, false)
    assert.ok(!Object.hasOwn(c.steady.patch.world, 'othrys'))
    assert.equal(c.fresh.patch.reset, true)
    assert.equal(c.fresh.patch.world.othrys.forge.remaining, 1.25)
    assert.equal(c.fresh.patch.world.othrys.axis.first, '')
    const a = readState(c.a.view, c.steady, c.a.id)
    const b = readState(c.b.view, c.fresh, c.b.id)
    assert.deepEqual(a.othrys, b.othrys)
  },
}
