import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  approach, deliveryMeter, positionStatus, workload, workloadIssues, healthRollup, soakReport,
} from '../tools/realm-endurance.mjs'
import { createWorld, join, step } from '../src/core/sim.js'
import { WAYPOINTS } from '../src/world/places.js'

test('one-minute cohorts switch together and return after the 30 second crowd', () => {
  assert.deepEqual([0, 29999, 30000, 59999, 60000].map(t => workload('mixed', t)),
    ['distributed', 'distributed', 'crowd', 'crowd', 'distributed'])
  assert.equal(workload('crowd', 7200000), 'crowd')
})

test('a busy mage can disengage without renewing the combat lock on every travel retry', () => {
  const world = createWorld()
  world.publicRealm = true
  join(world, 'a', 'Mage')
  step(world, { a: { action: 'travel:1' } }, .05)
  const hero = world.players.a
  // Keep the target stationary and alive so its death cannot end combat.
  world.enemies = [Object.assign(world.enemies[0], {
    x: hero.x, z: hero.z - 4, hp: 100000, maxHp: 100000, frozen: 1000,
  })]
  let denials = 0
  for (let t = 0; t < 140; t++) {
    const input = { auto: true, cast: t % 10 ? -1 : 0, action: t && !(t % 20) ? 'travel:2' : undefined }
    const events = step(world, { a: input }, .05)
    if (events.some(e => e.messageId === 'notices.travelOutOfCombat')) denials++
  }
  assert.equal(denials, 6)
  assert.equal(positionStatus(hero, WAYPOINTS, 2), 'combat')
  const client = {}
  for (let t = 0; t <= 130; t++) {
    const input = { x: 1, z: 0, auto: true, cast: t % 10 ? -1 : 0 }
    Object.assign(client, { x: hero.x, z: hero.z, combat: hero.combat })
    approach(input, client, WAYPOINTS, t < 130 ? 1 : 2, t < 130, true)
    assert.equal(input.cast, -1)
    step(world, { a: input }, .05)
  }
  assert.equal(positionStatus(hero, WAYPOINTS, 2), 'positioned')
  assert.ok(world.enemies[0].hp > 0)
})

test('a stranded receiver approaches the closest waystone and reports deaths separately', () => {
  const hero = { hp: 80, x: 8, z: 0, combat: 0 }
  const input = { cast: 0, x: 0, z: 1 }
  approach(input, hero, WAYPOINTS, 2, false, true)
  assert.equal(input.action, undefined)
  assert.ok(input.x < 0)
  assert.equal(positionStatus(hero, WAYPOINTS, 2), 'outOfRange')
  hero.x = 0
  assert.equal(positionStatus(hero, WAYPOINTS, 2), 'awaitingTravel')
  hero.hp = 0
  assert.equal(positionStatus(hero, WAYPOINTS, 2), 'dead')
})

test('the 200 ms threshold, tails and a silent finish are measured for each client', () => {
  const meter = deliveryMeter(3)
  for (let i = 1; i <= 100; ++i) {
    meter.receive(0, i * 100 + (i % 10 === 9 ? 99.99 : 0))
    meter.receive(1, i * 100 + (i % 10 === 9 ? 100 : 0))
    if (i <= 90) meter.receive(2, i * 100)
  }
  const row = meter.finish(10000)
  assert.deepEqual(row.receivers.map(r => [r.p95, r.pass]), [[199.9, true], [200, false], [100, false]])
  assert.equal(row.receivers[0].p99, 199.9)
  assert.equal(row.worstGapMs, 1000)
  assert.equal(row.missed, 2)
})

test('a late first message, a missing peer and a slow receiver cannot pass', () => {
  const meter = deliveryMeter(3)
  meter.receive(0, 1520)
  for (let i = 1; i <= 20; ++i) {
    meter.receive(2, i * 130)
    meter.receive(0, 1520 + i * 40)
  }
  const { receivers } = meter.finish(2600)
  assert.equal(receivers[0].p99, 1520)
  assert.equal(receivers[1].p95, null)
  assert.equal(receivers[2].p95, 130)
  assert.ok(receivers.every(r => !r.pass))
  assert.throws(() => meter.receive(2, 0), /Invalid delivery time/)
})

function result() {
  const meter = deliveryMeter(2)
  const half = deliveryMeter(2)
  for (let i = 0; i < 2; i++) {
    for (let f = 1; f <= 600; f++) {
      meter.receive(i, f * 100)
      if (f <= 300) half.receive(i, f * 100)
    }
  }
  return {
    count: 2, seconds: 60, mode: 'mixed', elapsed: 60, input: 'client', transport: 'direct WS',
    samplesHz: 30, perPlayerInputHz: 5, clockPercent: 100, online: 2, unexpected: 0, available: true, chat: 2,
    activity: Array.from({ length: 6 }, (_, i) =>
      ({ mode: workload('mixed', i * 10000), moved: 2, cast: 2, positioned: 2 })),
    delivery: meter.finish(60000), distributed: half.finish(30000), crowd: half.finish(30000),
    serverHealth: { windows: 12, steps: 1200, deliveries: 2400, failures: 0, saves: 20, skipped: 0, critical: [] },
    pass: true,
  }
}

test('dispersed frames cannot cover a failed crowd, a missed travel or a degraded server', () => {
  const row = result()
  assert.deepEqual(workloadIssues(row), [])
  row.activity[3].positioned = 1
  row.crowd.receivers[1].p95 = 201
  row.serverHealth.failures++
  assert.deepEqual(workloadIssues(row).sort(), ['activity', 'delivery', 'health'])
})

test('no full endurance claim on a smoke run, mismatched reload, or incomplete capture', () => {
  const row = result()
  const restored = { online: 2, capacity: 2, restored: 2, matchingHeroes: 2 }
  assert.deepEqual(soakReport(row, restored), { issues: [], endurance: false })
  assert.ok(soakReport(row, { ...restored, matchingHeroes: 1 }).issues.includes('restore'))
  assert.ok(soakReport(row, { ...restored, capacity: undefined }).issues.includes('restore'))
  assert.ok(soakReport(row, null).issues.includes('restore'))
  row.elapsed = 45
  row.crowd.receivers.pop()
  row.activity[0].mode = 'crowd'
  const { issues } = soakReport(row, restored)
  assert.ok(['duration', 'delivery', 'activity'].every(i => issues.includes(i)))
})

test('a transient save failure remains visible after a successful window', () => {
  const health = healthRollup()
  const latency = { p95: 8, max: 14, count: 1 }
  const sample = {
    steps: 100, loopP99Ms: 22.1, loopPeakMs: 28.7, tick: latency, lateMs: 2, background: latency, barrier: latency,
    failures: 1, skipped: 1, attempts: 200, peakBytes: 120, unsavedMs: 4000,
  }
  health.add(sample, ['save-failed'], ['save-errors'], 220)
  health.add({ ...sample, failures: 0, skipped: 0 }, [], [], 223)
  const summary = health.report()
  assert.deepEqual(summary.critical, ['save-failed'])
  assert.equal(summary.failures, 1)
  assert.equal(summary.skipped, 1)
  assert.equal(summary.deliveries, 400)
  assert.equal(summary.saves, 4)
  assert.equal(summary.windows, 2)
  assert.equal(summary.worstLoopP99Ms, 22.1)
})
