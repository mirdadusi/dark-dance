import assert from 'node:assert/strict'
import { commitProgress, retryProgress, writeCheckpoint } from '../src/server/progress-commit.js'
import { createWorld, join, step } from '../src/core/sim.js'
import { stations } from '../src/expeditions/othrys/othrys-plan.js'
import { rifts, tickRifts } from '../src/expeditions/rifts/rifts.js'
import { rosterPages } from '../src/server/roster-pages.js'

export const progressSteps = {
  'a room whose next reward must reach disk'(c) {
    c.room = { nextSave: 0 }
    c.now = 5000
    c.delays = []
  },
  'a successful write and a failed retry each take over four seconds'(c) {
    for (const fail of [false, true]) {
      const attempt = () => writeCheckpoint(c.room, () => {
        c.now += 4376
        if (fail) throw Error('disk unavailable')
      }, undefined, () => c.now)
      if (fail) assert.throws(attempt, /disk unavailable/)
      else attempt()
      c.delays.push(c.room.nextSave - c.now)
    }
  },
  'each completion leaves a full three seconds before another scheduled write'(c) {
    assert.deepEqual(c.delays, [3000, 3000])
  },
  'a mage aligning the wheel tracing in Othrys'(c) {
    const world = createWorld()
    world.publicRealm = true
    c.room = { world, members: new Set() }
    const { x, z } = stations[9]
    c.mage = join(world, 'mage', 'Hale', { level: 61 })
    Object.assign(c.mage, { x, z, othrysQuest: 4 })
  },
  'the mage tries three wrong positions then finds the missing tooth'(c) {
    c.writes = []
    c.messages = [27, 27, 29, 28].map(i => {
      const events = step(c.room.world, { mage: { action: 'cog:' + i } }, .05)
      assert.ok(commitProgress(c.room, events, () => Boolean(c.writes.push(c.mage.othrysQuest))))
      return events.find(e => e.type === 'quest' && e.id === 'mage')?.name
    })
  },
  'each clue reaches the mage and only the reward triggers a save'(c) {
    assert.deepEqual(c.messages, ['A second shadow', 'A second shadow', 'A second shadow', 'The Missing Tooth · complete'])
    assert.deepEqual(c.writes, [5])
    assert.equal(c.mage.gold, 485)
  },
  'a mage with unspent talent and mastery choices'(c) {
    c.room = { world: createWorld(), members: new Set() }
    c.mage = join(c.room.world, 'mage', 'Hale', { level: 4, talents: [0, 2, 0] })
    assert.equal(c.mage.points, 1)
  },
  'the host fails to save each valid choice once'(c) {
    c.saved = []
    for (const action of ['talent:0', 'mastery:0:1']) {
      const events = step(c.room.world, { mage: { action } }, .05)
      assert.equal(commitProgress(c.room, events, () => false), false)
      const before = c.room.progressId
      assert.equal(retryProgress(c.room, room => {
        assert.equal(room.progressId, before)
        c.saved.push([c.mage.talents[0], c.mage.points, c.mage.mastery[0]])
        return true
      }), events)
    }
  },
  'each retry keeps the original selection and no rejected choice triggers a save'(c) {
    assert.deepEqual(c.saved, [[1, 0, 0], [1, 0, 1]])
    for (const action of ['talent:0', 'mastery:0:2']) {
      const events = step(c.room.world, { mage: { action } }, .05)
      assert.ok(commitProgress(c.room, events, () => assert.fail('rejected choice')))
    }
  },
  'a large Vale roster with a cached offline merchant'(c) {
    c.cache = rosterPages()
    c.seller = { hero: { gold: 10 }, cycle: 1 }
    c.encode = () => Buffer.from(JSON.stringify(c.seller.hero))
    c.before = c.cache.row(c.seller, 'seller', 1, c.encode)
  },
  'an offline payout commits before a second gameplay save'(c) {
    c.seller.hero.gold += 7
    c.cache.clear()
    c.after = c.cache.row(c.seller, 'seller', 1, c.encode)
  },
  'the seller keeps the payout and unchanged mages need no new encoding'(c) {
    assert.equal(JSON.parse(c.after).gold, 17)
    assert.notEqual(c.before, c.after)
    assert.equal(c.cache.row(c.seller, 'seller', 1, () => assert.fail('encoded twice')), c.after)
  },
  'a rift with only a spectator left in the ring'(c) {
    const world = createWorld()
    const spectator = join(world, 'observer', 'Hale', { level: rifts[0].level })
    Object.assign(spectator, { x: rifts[0].x, z: rifts[0].z })
    world.rifts[0] = { phase: 'wave', wave: 3, run: 1, hazards: [] }
    c.room = { world, members: new Set() }
  },
  'the last wave clears without an eligible mage'(c) {
    c.events = []
    const { world } = c.room
    tickRifts(world, Object.values(world.players), c.events)
    assert.equal(world.rifts[0].phase, 'cooldown')
    assert.ok(c.events.some(e => e.stage === 'won'))
    assert.ok(!c.events.some(e => e.type === 'riftReward'))
  },
  'the cooldown and victory wait for a save even without a payout'(c) {
    assert.equal(commitProgress(c.room, c.events, () => false), false)
    assert.equal(retryProgress(c.room, () => true), c.events)
  },
  'a rift victory and two unsuccessful saves'(c) {
    c.events = [{ type: 'riftReward', id: 'hero' }, { type: 'gold', id: 'hero' }]
    c.peer = { input: { x: 1 }, pendingCast: 2, pendingJump: true, actions: ['potion'] }
    c.room = { members: new Set([c.peer]) }
    c.writes = []
    c.save = room => c.writes.push(room.progressId) >= 3
  },
  'the host retries the frozen result and storage recovers'(c) {
    assert.equal(commitProgress(c.room, c.events, c.save), false)
    assert.ok(c.room.blockedProgress)
    assert.equal(retryProgress(c.room, c.save), null)
    c.published = retryProgress(c.room, c.save)
    assert.equal(retryProgress(c.room, c.save), null)
  },
  'one committed victory reaches players and no action is replayed'(c) {
    assert.equal(c.published, c.events)
    assert.equal(c.writes.length, 3)
    assert.ok(c.writes[0])
    assert.equal(new Set(c.writes).size, 1)
    assert.ok(!c.room.blockedProgress)
    assert.deepEqual(c.peer.input, {})
    assert.deepEqual(c.peer.actions, [])
    assert.ok(!c.peer.pendingJump && c.peer.pendingCast === undefined)
  },
  'a moving party with spells in flight'(c) {
    c.room = { members: new Set() }
    c.writes = []
    c.save = room => Boolean(c.writes.push(room.progressId))
    assert.ok(commitProgress(c.room, [{ type: 'cast' }, { type: 'hit' }, { type: 'rift', stage: 'warning' }, { type: 'potion', relic: 'Tideweave' }], c.save))
    assert.equal(c.writes.length, 0)
  },
  'a mage collects gear and gold in one step'(c) {
    assert.ok(commitProgress(c.room, [{ type: 'gold' }, { type: 'loot' }], c.save))
  },
  'only the reward step requires a blocking save'(c) {
    assert.equal(c.writes.length, 1)
    assert.ok(c.writes[0])
    assert.ok(!c.room.blockedProgress)
  },
}
