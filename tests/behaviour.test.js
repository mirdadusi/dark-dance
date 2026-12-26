import { inspectionSteps } from './inspection-steps.js'
import { strikeSteps } from './strike-steps.js'
import { releaseSteps } from './release-steps.js'
import { observationSteps } from './observation-steps.js'
import { restoreSteps } from './restore-steps.js'
import { contactSteps } from './contact-steps.js'
import { gatewaySteps } from './gateway-steps.js'
import { regionSteps } from './region-steps.js'
import { zoneSteps } from './zone-steps.js'
import { progressSteps } from './progress-steps.js'
import { opsSteps } from './ops-steps.js'
import { heroDetailSteps } from './hero-detail-steps.js'
import { puddleSteps } from './puddles-steps.js'
import { fieldCombatSteps } from './field-combat-steps.js'
import { treeSteps } from './tree-steps.js'
import { responseSteps } from './response-steps.js'
import { returnSteps } from './return-steps.js'
import { wordsSteps } from './words-steps.js'
import { ringSteps } from './ring-steps.js'
import { assetSteps } from './asset-steps.js'
import { terrainSteps } from './terrain-steps.js'
import { viewportSteps } from './viewport-steps.js'
import { crowdSteps } from './crowd-steps.js'
import { rigWorkSteps, runColdRig } from './rig-work-steps.js'
import { spellWorkSteps } from './spell-work-steps.js'
import { crossingSteps } from './crossing-steps.js'
import { frameSteps } from './frame-steps.js'
import { othrysSteps } from './othrys-steps.js'
import { mirethSteps } from './mireth-steps.js'
import { avaraSteps } from './avara-steps.js'
import { heavensSteps } from './heavens-steps.js'
import { lethraSteps } from './lethra-steps.js'
import { dhoramSteps } from './dhoram-steps.js'
import { selkaSteps } from './selka-steps.js'
import { shoreSteps } from './shores-steps.js'
import { milestoneSteps } from './milestone-steps.js'
import { northSteps } from './north-steps.js'
import { sunSteps } from './sun-steps.js'
import { brineSteps } from './brine-steps.js'
// Execute the examples written in Vaultbench directly. Unknown or unfinished
// steps fail the test so a change to the specification cannot silently pass.
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { horizonSteps } from './horizon-steps.js'
import { atlasSteps } from './atlas-steps.js'
import { examples } from './specifications.js'
import { createActor } from '../src/render/actors/actors.js'
import { inspectionGeometry } from '../src/render/inspection.js'
import { Vector3 } from 'three'
import { controlChannel } from '../src/net/control-channel.js'
import { capacityIssues } from '../tools/capacity-report.mjs'
import { stage as capacityStage } from './survey-fixture.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { realmClock } from '../src/server/realm-clock.js'
import { createWorld, join } from '../src/core/sim.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'

function receive(peer, encode) {
  const message = JSON.parse(encode(peer))
  peer.view = readState(peer.view, message, peer.id)
  return message
}

const steps = {
  ...strikeSteps,
  ...inspectionSteps,
  ...observationSteps,
  ...releaseSteps,
  ...restoreSteps,
  ...contactSteps,
  ...gatewaySteps,
  ...regionSteps,
  ...zoneSteps,
  ...progressSteps,
  ...opsSteps,
  ...treeSteps,
  ...fieldCombatSteps,
  ...puddleSteps,
  ...heroDetailSteps,
  ...responseSteps,
  ...returnSteps,
  ...wordsSteps,
  ...ringSteps,
  ...assetSteps,
  ...terrainSteps,
  ...viewportSteps,
  ...crowdSteps,
  ...rigWorkSteps,
  ...spellWorkSteps,
  ...crossingSteps,
  ...frameSteps,
  ...shoreSteps,
  ...selkaSteps,
  ...dhoramSteps,
  ...lethraSteps,
  ...heavensSteps,
  ...avaraSteps,
  ...mirethSteps,
  ...othrysSteps,
  ...milestoneSteps,
  ...northSteps,
  ...sunSteps,
  ...brineSteps,
  ...atlasSteps,
  ...horizonSteps,
  'a mage running north'(ctx) {
    ctx.send = controlChannel()
    assert.ok(ctx.send({ x: 0, z: -1 }, 0))
  },
  'the stick drifts, stops and a spell is tapped'(ctx) {
    ctx.sent = [ctx.send({ x: 0.02, z: -0.99 }, 32), ctx.send({ x: 0, z: 0 }, 60), ctx.send({ cast: 2 }, 70)]
  },
  'the channel sends the stop and spell immediately and coalesces the drift'({ sent }) {
    assert.deepEqual(sent, [false, true, true])
  },
  'a knight winding up a strike'(ctx) {
    ctx.actor = createActor('knight')
    for (let i = 0; i < 18; i++) ctx.actor.animate(i / 60, 1 / 60, { cast: 1 - i / 48 })
    ctx.start = ctx.actor.tip.getWorldPosition(new Vector3())
  },
  'the knight freezes for a quarter second'(ctx) {
    ctx.drift = 0
    for (let i = 18; i < 33; i++) {
      ctx.actor.animate(i / 60, 1 / 60, { frozen: true })
      ctx.drift = Math.max(ctx.drift, ctx.start.distanceTo(ctx.actor.tip.getWorldPosition(new Vector3())))
    }
  },
  'the weapon tip remains fixed until thaw'({ drift }) {
    assert.ok(drift < 1e-5)
  },
  'a mage equipped with a staff'(ctx) {
    ctx.actor = createActor('mage')
    ctx.actor.animate(0.5, 1 / 30, { armor: 5, weapon: 5, portrait: true })
    ctx.model = ctx.actor.root.children[0].geometry
  },
  'the mirror changes from armor to full figure'(ctx) {
    ctx.detail = inspectionGeometry(ctx.model, 'armor')
    ctx.whole = inspectionGeometry(ctx.model, 'whole')
  },
  'the full figure keeps its weapon and shares the original vertex data'({ model, whole, detail }) {
    assert.equal(whole, model)
    assert.equal(detail.attributes.position, whole.attributes.position)
    assert.ok(detail.drawRange.count < whole.index.count)
    assert.equal(whole.drawRange.count, Infinity)
  },
  'a one-minute 1000-player result'(ctx) {
    ctx.result = capacityStage(1000)
    assert.deepEqual(capacityIssues(ctx.result, { restored: 1000 }), [])
  },
  'the world advances only 55 seconds'({ result }) {
    result.clockPercent = (100 * 55) / 60
  },
  'the capacity check fails even though every connection survived'({ result }) {
    assert.deepEqual(capacityIssues(result, { restored: 1000 }), ['clock'])
  },
  'most mages stop attacking in the last ten seconds'({ result }) {
    result.activity[5].cast = 180
  },
  'the capacity check fails its sustained activity rule'({ result }) {
    assert.deepEqual(capacityIssues(result, { restored: 1000 }), ['activity'])
  },
  'a fresh 20 Hz clock'(ctx) {
    ctx.clock = realmClock(0)
  },
  'the next service runs 160 ms after startup'(ctx) {
    ctx.result = ctx.clock(160)
  },
  'the simulation owes 3 fixed steps and the next tick is due at 200 ms'({ result }) {
    assert.deepEqual(result, { steps: 3, deadline: 200 })
  },
  'the next callbacks occur at 515, 530 and 545 ms'(ctx) {
    ctx.turns = [515, 530, 545].map(ctx.clock)
  },
  'the clock delivers four, four and two ticks and waits until 550 ms'({ turns }) {
    assert.deepEqual(
      turns.map((t) => t.steps),
      [4, 4, 2],
    )
    assert.equal(turns[2].deadline, 550)
  },
  'the server wakes after one minute'(ctx) {
    ctx.result = ctx.clock(60000)
  },
  'only four fixed steps run and the next tick is in the future'({ result }) {
    assert.deepEqual(result, { steps: 4, deadline: 60050 })
  },
  'two neighbours among 100 mages'(ctx) {
    const world = createWorld()
    world.publicRealm = true
    const room = (ctx.room = { world, byId: new Map() })
    for (let i = 0; i < 100; i++) {
      const id = 'p' + i
      const p = join(world, id, 'Guest' + i)
      Object.assign(p, { x: 3, z: 3 })
      room.byId.set(id, { profile: { friends: [] } })
    }
    ctx.owner = { id: 'p0' }
    ctx.other = { id: 'p1' }
    const first = realmBroadcast(room, [])
    receive(ctx.owner, first)
    receive(ctx.other, first)
  },
  'one mage finds gold and improves an unequipped item'({ room, owner, other }) {
    const p = room.world.players.p0
    p.forged.armor[3] = 2
    const gain = { type: 'gold', id: p.id, value: 581 }
    room.world.drops.push({ owner: p.id, name: 'coin' })
    const changes = realmBroadcast(room, [gain, { type: 'cast', id: p.id, spell: 1 }])
    owner.events = receive(owner, changes).events
    other.events = receive(other, changes).events
  },
  'only the owner receives the private change and both see the same visible attack'({ owner, other }) {
    assert.equal(owner.view.players.p0.forged.armor[3], 2)
    assert.equal(other.view.players.p0.forged.armor[3], undefined)
    assert.equal(other.view.players.p0.gold, undefined)
    assert.equal(owner.view.drops.length, 1)
    assert.equal(other.view.drops.length, 0)
    assert.deepEqual(
      owner.events.map((e) => e.type),
      ['cast', 'gold'],
    )
    assert.deepEqual(
      other.events.map((e) => e.type),
      ['cast'],
    )
  },
  'a mage misses a frame and returns in another cell'({ room, owner }) {
    realmBroadcast(room, [])
    owner.rows = null
    room.world.players.p0.x = 155
    room.world.players.p0.weapons.push(2)
    owner.reset = receive(owner, realmBroadcast(room, [])).patch.reset
  },
  'the first frame back resets the old view and restores personal gear'({ owner }) {
    assert.equal(owner.reset, true)
    assert.deepEqual(Object.keys(owner.view.players), ['p0'])
    assert.deepEqual(owner.view.players.p0.weapons, [0, 2])
  },
  'both receive the next update in the same crowded square'(ctx) {
    const { room, owner, other } = ctx
    // The prior-visibility lookup is part of the score. Count it without a timing threshold.
    const prior = room.visibleCells.get(0)
    ctx.lookups = []
    room.visibleCells.set(0, { has(id) {
      ctx.lookups.push(id)
      return prior.has(id)
    } })
    const send = realmBroadcast(room, [])
    receive(owner, send)
    receive(other, send)
  },
  'each candidate is scored once and both see the same twelve mages in order'({ room, owner, other, lookups }) {
    const order = Object.keys(room.world.players)
    assert.deepEqual(lookups, order)
    assert.deepEqual(Object.keys(owner.view.players), order.slice(0, 12))
    assert.deepEqual(Object.keys(other.view.players), order.slice(0, 12))
  },
}
const folder = new URL('../vault/requirements/', import.meta.url)
const selected = process.env.DD_REQUIREMENT
const files = readdirSync(folder).filter(
  (name) => name.endsWith('.md') && (!selected || resolve(selected) === resolve(fileURLToPath(folder), name)),
)
assert.ok(files.length, 'Open a requirement in vault/requirements before running the focused task.')
for (const name of files) {
  const cases = examples(readFileSync(new URL(name, folder), 'utf8'), name)
  if (selected) assert.ok(cases.length, name + ' has no executable scenario yet')
  for (const scenario of cases) {
    test(scenario.title, async (t) => {
      if (Object.hasOwn(rigWorkSteps, scenario.steps[0])) return runColdRig(scenario.steps)
      const ctx = {}
      t.after(() => ctx.actor?.dispose())
      for (const key of scenario.steps) {
        assert.ok(Object.hasOwn(steps, key), 'Undefined step: ' + key)
        await steps[key](ctx)
      }
    })
  }
}
