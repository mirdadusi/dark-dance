import assert from 'node:assert/strict'
import { attackStudy, entries } from '../src/client/codex/field-codex.js'
import { createWorld, join } from '../src/core/sim.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'
import { independentTrial, stageSurvey } from '../tools/capacity-report.mjs'
import { deliveryMeter, soakReport } from '../tools/realm-endurance.mjs'
import { independentStage, stage } from './survey-fixture.js'
import { threatened, trouble } from '../src/world/vigil.js'
import * as journey from './realm-route.mjs'

export const horizonSteps = {
  'an independent encrypted run with 200 players and a matching restart'(c) {
    Object.assign(c, independentStage(200))
    assert.deepEqual(independentTrial(c.measurement, c.restart).issues, [])
  },
  'one receiver repeatedly waits 200 milliseconds while the others receive updates every 100 milliseconds'(c) {
    const meter = deliveryMeter(200)
    for (let frame = 1; frame <= 600; frame++) {
      for (let i = 0; i < 200; i++)
        meter.receive(i, frame * 100 + (i === 199 && frame % 10 === 9 ? 100 : 0))
    }
    c.measurement.delivery = meter.finish(60000)
    c.measurement.p95FrameGapMs = c.measurement.delivery.p95FrameGapMs
  },
  'the independent trial fails delivery despite its passing pooled timing'(c) {
    assert.equal(c.measurement.p95FrameGapMs, 100)
    assert.equal(c.measurement.delivery.missed, 1)
    assert.deepEqual(independentTrial(c.measurement, c.restart).issues, ['delivery'])
  },
  'the saved account count matches but one original hero is missing'(c) {
    c.restart.matchingHeroes--
  },
  'one restored hero loses an upgrade but keeps the same ID'(c) {
    c.restart.matchingProgress = 199
  },
  'the independent trial fails recovery even if every player received all updates'(c) {
    assert.deepEqual(independentTrial(c.measurement, c.restart).issues, ['restore'])
  },
  'twelve groups of travelling mages fighting on the road'(c) {
    c.groups = Array.from({ length: 12 }, () => [])
    for (let index = 0; index < 200; index++) {
      c.groups[index % 12].push({ index, combat: 1, cd: [0, 0, 0], mp: 60, hp: 100, maxHp: 100 })
    }
  },
  'each mage has a spell request before leaving and then holds fire'(c) {
    for (const [target, group] of c.groups.entries()) for (const mage of group) {
      mage.active = { cast: 0 }
      mage.leaving = { cast: -1 }
      journey.defend(mage.active, mage, target)
      journey.defend(mage.leaving, mage, target)
    }
  },
  'every group has frost and fire support and no departing mage restarts combat'(c) {
    for (const group of c.groups) {
      const frost = group.filter(m => m.active.cast === 2).length
      assert.ok(frost >= 4 && frost <= 5)
      assert.equal(group.filter(m => m.active.cast === 1).length, group.length - frost)
      assert.ok(group.every(m => m.leaving.cast === -1))
    }
  },
  'the same mixed journey on two consecutive days'(c) {
    c.beginnings = [360, 1080].map(second => journey.rallyStart(second + 14))
  },
  'the Blood Moon rises during the crowd phase'(c) {
    c.trips = c.beginnings.map(start => {
      const world = { time: start + 37.5 }
      assert.equal(trouble(world), 'moon')
      return { town: threatened(world).town, destination: journey.routeFor('mixed', start) }
    })
  },
  'the crowd is assigned to the threatened town before and after each attack'(c) {
    assert.deepEqual(c.trips.map(t => t.town), [0, 1])
    for (const { town, destination } of c.trips) {
      for (let i = 0; i < 200; i++) {
        assert.equal(destination(i, 29999), i % 12)
        assert.equal(destination(i, 30000), 1 + town)
        assert.equal(destination(i, 59999), 1 + town)
        assert.equal(destination(i, 60000), i % 12)
      }
    }
  },
  'a measurement and a restored roster of 200 mages'(c) {
    c.measurement = { runId: 'first', count: 200 }
    c.restored = { runId: 'first', online: 200, capacity: 200, restored: 200, matchingHeroes: 200, matchingProgress: 200, finalSave: true }
  },
  'the checkpoint belongs to a different measurement'(c) {
    c.restored.runId = 'second'
  },
  'the restore check fails even though both rosters have 200 heroes'(c) {
    assert.ok(soakReport(c.measurement, c.restored).issues.includes('restore'))
  },
  'a crowd of 200 test mages receiving ten updates per second'(c) {
    c.count = 200
  },
  'one mage receives a late update every tenth packet'(c) {
    const meter = deliveryMeter(c.count)
    for (let i = 0; i < c.count; i++) {
      for (let frame = 1; frame <= 100; frame++) {
        const late = i === 199 && frame % 10 === 9 ? 100 : 0
        meter.receive(i, frame * 100 + late)
      }
    }
    c.delivery = meter.finish(10000)
  },
  'the crowd fails the receiver check despite a fast pooled percentile'({ delivery }) {
    assert.equal(delivery.p95FrameGapMs, 100)
    assert.equal(delivery.worstClientP95Ms, 200)
    assert.equal(delivery.missed, 1)
  },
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
  'the owner earns gold and upgrades armor in the same frame'(c) {
    const hero = c.room.world.players.owner
    hero.gold += 17
    hero.forged.armor[0]++
    c.delta = c.update()
  },
  'the owner sees both changes without receiving unchanged weapons again'(c) {
    const hero = c.room.world.players.owner
    assert.equal(c.delta.hero.weapons, undefined)
    assert.equal(c.delta.hero.gold, hero.gold)
    assert.deepEqual(c.delta.hero.forged, hero.forged)
    assert.deepEqual(c.view.players.owner, JSON.parse(JSON.stringify(hero)))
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
