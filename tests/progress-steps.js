import assert from 'node:assert/strict'
import * as progress from '../src/server/progress-commit.js'
import { commitProgress, retryProgress, writeCheckpoint } from '../src/server/progress-commit.js'
import { createWorld, join, step } from '../src/core/sim.js'
import { stations } from '../src/expeditions/othrys/othrys-plan.js'
import { rifts, tickRifts } from '../src/expeditions/rifts/rifts.js'
import { rosterPages } from '../src/server/roster-pages.js'

export const progressSteps = {
  'a public reward whose write has not yet finished'(c) {
    c.room = { world: { publicRealm: true }, members: new Set() }
    c.writes = []
    c.confirmed = []
    c.run = () => {
      const write = Promise.withResolvers()
      c.writes.push({ ...write, id: c.room.progressId })
      return write.promise
    }
    const result = commitProgress(c.room, [{ type: 'gold' }], c.run, e => c.confirmed.push(e))
    assert.equal(result, false)
  },
  async 'an arriving mage waits during two consecutive reward writes'(c) {
    c.arrivals = []
    c.wait = progress.waitForAdmission(c.room).then(ok => c.arrivals.push(ok))
    progress.advancePending(c.room, 1, () => [{ type: 'loot' }])
    c.writes[0].resolve(true)
    await Promise.resolve()
    assert.equal(c.writes.length, 2)
    assert.deepEqual(c.arrivals, [])
    c.writes[1].resolve(true)
    await c.wait
  },
  'admission opens once after both rewards are durable'(c) {
    assert.deepEqual(c.arrivals, [true])
    assert.equal(c.confirmed.length, 1)
    assert.equal(c.confirmed[0].length, 2)
    assert.ok(!progress.progressPending(c.room))
  },
  'the next simulated step earns another reward'(c) {
    assert.equal(progress.advancePending(c.room, 1, () => [{ type: 'loot' }]), 1)
    assert.equal(progress.advancePending(c.room, 1, () => assert.fail('extra step')), 0)
  },
  async 'neither reward is visible until both checkpoints succeed in order'(c) {
    assert.equal(c.writes.length, 1)
    const done = c.room.savingProgress.done
    c.writes[0].resolve(true)
    await Promise.resolve()
    assert.equal(c.writes.length, 2)
    assert.notEqual(c.writes[0].id, c.writes[1].id)
    assert.deepEqual(c.confirmed, [])
    assert.equal(progress.advancePending(c.room, 1, () => assert.fail('unbounded follow-up')), 0)
    c.writes[1].resolve(true)
    await done
    assert.deepEqual(c.confirmed, [[{ type: 'gold' }, { type: 'loot' }]])
    assert.ok(!progress.progressPending(c.room))
  },
  'the disk stays busy through ten more scheduled steps'(c) {
    c.count = 0
    for (let i = 0; i < 10; i++) progress.advancePending(c.room, 1, () => {
      c.count++
      return [{ type: 'cast' }]
    })
  },
  async 'only four steps advance and no unconfirmed frame is sent'(c) {
    assert.equal(c.count, 4)
    assert.deepEqual(c.confirmed, [])
    c.writes[0].resolve(true)
    await c.room.savingProgress.done
    assert.equal(c.writes.length, 1)
    assert.equal(c.confirmed[0].length, 5)
  },
  'two rooms and an unfinished reward write in the first'(c) {
    c.peer = { input: {}, actions: [] }
    c.first = { members: new Set([c.peer]) }
    c.reward = [{ type: 'gold', id: 'mage' }]
    c.pending = Promise.withResolvers()
    c.published = []
    c.settle = (events) => { if (events) c.published.push(events) }
    assert.equal(commitProgress(c.first, c.reward, () => c.pending.promise, c.settle), false)
    c.id = c.first.progressId
    assert.ok(c.id && c.first.savingProgress)
    assert.equal(commitProgress(c.first, c.reward, () => assert.fail('overlapping save')), false)
  },
  async 'another room earns gold before the first write finishes'(c) {
    const second = { members: new Set() }
    c.other = [{ type: 'gold', id: 'neighbour' }]
    assert.equal(commitProgress(second, c.other, async () => true, c.settle), false)
    await second.savingProgress.done
    assert.deepEqual(c.published, [c.other])
    assert.ok(c.first.savingProgress)
    c.pending.resolve(true)
    await c.first.savingProgress.done
  },
  'the second room publishes independently and the first confirms its reward once after storage succeeds'(c) {
    assert.deepEqual(c.published, [c.other, c.reward])
    assert.equal(c.published[1], c.reward)
    assert.ok(!c.first.savingProgress && !c.first.blockedProgress)
    assert.equal(retryProgress(c.first, () => assert.fail('already saved')), null)
  },
  async 'the first write fails and the pending reward is saved again'(c) {
    c.peer.actions.push('potion')
    c.peer.pendingCast = 1
    c.pending.reject(Error('write failed'))
    await c.first.savingProgress.done
    assert.deepEqual(c.published, [])
    assert.equal(c.first.blockedProgress, c.reward)
    assert.equal(retryProgress(c.first, async () => true, c.settle), null)
    assert.equal(retryProgress(c.first, () => assert.fail('parallel retry')), null)
    await c.first.savingProgress.done
  },
  'no buffered command or duplicate reward survives the retry'(c) {
    assert.deepEqual(c.peer.actions, [])
    assert.equal(c.peer.pendingCast, undefined)
    assert.deepEqual(c.published, [c.reward])
    assert.equal(c.first.progressId, c.id)
    assert.ok(!c.first.savingProgress && !c.first.blockedProgress)
  },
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
