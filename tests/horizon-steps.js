import assert from 'node:assert/strict'
import { attackStudy, entries } from '../src/client/codex/field-codex.js'
import { createWorld, join } from '../src/core/sim.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'
import { stageSurvey } from '../tools/capacity-report.mjs'
import { stage } from './survey-fixture.js'

export const horizonSteps = {
  'a compact receiver with one potion on the ground'(c) {
    const world = createWorld()
    join(world, 'owner', 'Nela')
    world.publicRealm = true
    world.drops.push({ id: 'drop1', owner: 'owner', slot: 'potion', x: 1, z: 1 })
    c.room = { world }
    c.peer = { id: 'owner', packed: true }
    c.update = () => {
      const msg = JSON.parse(realmBroadcast(c.room, [])(c.peer))
      c.view = readState(c.view, msg, c.peer.id)
      return msg
    }
    c.update()
  },
  'an unchanged update is followed by a transport reset'(c) {
    c.delta = c.update()
    c.drops = c.view.drops
    c.peer.rows = null
    c.reset = c.update()
  },
  'the potion survives the delta and the reset sends it again'(c) {
    assert.equal(c.delta.drops, undefined)
    assert.equal(c.drops[0].slot, 'potion')
    assert.equal(c.reset.patch.reset, true)
    assert.deepEqual(c.reset.drops, c.drops)
  },
  'the last potion leaves the ground'(c) {
    c.room.world.drops = []
    c.delta = c.update()
  },
  'the client receives an explicit empty drop list'(c) {
    assert.deepEqual(c.delta.drops, [])
    assert.deepEqual(c.view.drops, [])
  },
  'two independent Ash Knight studies'(c) {
    const knight = entries.find((x) => x.kind === 'knight')
    c.one = attackStudy(knight)
    c.two = attackStudy(knight)
  },
  'one plays at half speed for twice as long'(c) {
    c.two.rate = 0.5
    c.normal = c.one(0, 0.8)
    c.slow = c.two(0, 1.6)
  },
  'both swords reach the same point in the windup'(c) {
    assert.ok(c.normal.cast > 0 && c.normal.cast < 1)
    assert.equal(c.slow.cast, c.normal.cast)
  },
  'a passing 300 player stage followed by an overloaded 400 player stage'(c) {
    c.rows = [stage(300), { ...stage(400), minFrames: 381, pass: false }]
  },
  'all 400 players reload successfully'(c) {
    c.result = stageSurvey(c.rows, { restored: 400 })
  },
  'the survey reports 300 as the tested ceiling and 400 as the first miss'(c) {
    assert.equal(c.result.ceiling, 300)
    assert.equal(c.result.firstMiss, 400)
  },
}
