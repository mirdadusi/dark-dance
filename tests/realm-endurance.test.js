import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as joinPath } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  approach, deliveryMeter, positionStatus, recordPosition, workload, workloadIssues, healthRollup, soakReport,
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

test('a traveller requests the journey when combat clears between retries, without sending it twice', () => {
  const c = { ...WAYPOINTS[1], hp: 80, combat: 1 }
  const sample = (ms, retry = false) => {
    const input = { cast: 0, x: 1, z: 0 }
    approach(input, c, WAYPOINTS, 2, false, retry, ms)
    assert.equal(input.cast, -1)
    return input.action
  }
  assert.equal(sample(60000, true), undefined)
  assert.equal(sample(64000, true), undefined)
  c.combat = 0
  assert.equal(sample(64500), 'travel:2')
  assert.equal(sample(65000, true), undefined)
  assert.equal(sample(66000, true), 'travel:2')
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

test('record only nearby stones for live travellers still in combat at the sample', () => {
  const window = { combat: 0, dead: 0, positioned: 0, awaitingTravel: 0 }
  const mage = { ...WAYPOINTS[1], hp: 70, combat: 3, name: 'Private' }
  recordPosition(window, mage, WAYPOINTS, 2)
  recordPosition(window, mage, WAYPOINTS, 2)
  recordPosition(window, mage, WAYPOINTS, 1)
  recordPosition(window, { ...mage, hp: 0 }, WAYPOINTS, 2)
  recordPosition(window, { ...mage, combat: 0 }, WAYPOINTS, 2)
  assert.deepEqual(JSON.parse(JSON.stringify(window)), {
    combat: 2, dead: 1, positioned: 1, awaitingTravel: 1, combatAt: { Rookhaven: 2 },
  })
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
  assert.equal(row.worstGapAtMs, 10000)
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
  assert.equal(meter.finish(2600, false).worstGapAtMs, 1520)
  assert.ok(receivers.every(r => !r.pass))
  assert.throws(() => meter.receive(2, 0), /Invalid delivery time/)
})

const MiB = 1048576
function usage(rss = 220, heapUsed = 60) {
  return {
    rss: rss * MiB, heapUsed: heapUsed * MiB, heapTotal: 100 * MiB,
    external: 12 * MiB, arrayBuffers: 9 * MiB,
  }
}

function twoHours() {
  const health = healthRollup()
  const sample = {
    elapsedMs: 5000, steps: 100, loopP99Ms: 22, loopPeakMs: 24, tick: { p95: 8 }, lateMs: 2,
    background: { max: 1, count: 1 }, barrier: { max: 0, count: 0 },
    failures: 0, skipped: 0, attempts: 10000, peakBytes: 120, unsavedMs: 0,
  }
  for (let i = 0; i < 1440; i++) {
    const bucket = Math.floor(i / 120)
    // RSS warms up then levels off, with one late spike. Used heap keeps growing.
    const memory = usage(i === 1000 ? 400 : 100 + 20 * Math.min(bucket, 6), 60 + bucket + i % 10)
    health.add(sample, [], [], memory)
  }
  return health.report()
}

test('bounded server memory distinguishes warming up from growing through the second hour', () => {
  const report = twoHours()
  assert.equal(report.firstRssMiB, 100)
  assert.equal(report.lastRssMiB, 220)
  assert.equal(report.memoryMiB.length, 12)
  assert.deepEqual(report.memoryMiB[8], {
    samples: 120, rss: [220, 220, 400], heapUsed: [69, 73, 77],
    heapTotal: [100, 100, 100], external: [12, 12, 12], arrayBuffers: [9, 9, 9],
  })
})

function result(count = 2, seconds = 60) {
  // Synthesize identical timing for every receiver without opening sockets.
  function feed(duration) {
    const meter = deliveryMeter(1)
    for (let f = 1; f <= duration * 10; f++) meter.receive(0, f * 100)
    const row = meter.finish(duration * 1000)
    row.receivers = Array.from({ length: count }, (_, index) => ({ ...row.receivers[0], index }))
    return row
  }
  return {
    runId: 'original', count, seconds, mode: 'mixed', elapsed: seconds, input: 'client', transport: 'direct WS',
    ...(seconds === 7200 ? { route: 'vigil', worldStart: 30, worldEnd: 7230 } : {}),
    samplesHz: 30, perPlayerInputHz: 5, clockPercent: 100, online: count, unexpected: 0, available: true, chat: count,
    activity: Array.from({ length: seconds / 10 }, (_, i) => ({
      mode: workload('mixed', i * 10000), moved: count, cast: count, positioned: count,
      dead: 0, combat: 0, outOfRange: 0, awaitingTravel: 0,
      deaths: 0, revivals: 0, disengaged: 0, castRequests: count * 20, travelRequests: count,
      ...(seconds === 7200 && i % 72 === 39 ? {
        siegeDay: 1 + Math.floor(i / 72), attacked: true,
        siege: i % 144 === 39 ? 'Rookhaven' : 'Alderwick',
        rally: i % 144 === 39 ? 'Rookhaven' : 'Alderwick',
      } : {}),
    })),
    delivery: feed(seconds), distributed: feed(seconds / 2), crowd: feed(seconds / 2),
    serverHealth: {
      windows: seconds / 5, elapsedMs: seconds * 1000, longestWindowMs: 5000,
      steps: seconds * 20, deliveries: seconds * 10 * count, failures: 0, saves: seconds / 3, skipped: 0, critical: [],
      ...(seconds === 7200 ? { memoryMiB: twoHours().memoryMiB } : {}),
    },
    pass: true,
  }
}

function restore(count) {
  return { runId: 'original', online: count, capacity: count, restored: count, matchingHeroes: count, matchingProgress: count, finalSave: true }
}

test('dispersed frames cannot cover a failed crowd, a missed travel or a degraded server', () => {
  const row = result()
  assert.deepEqual(workloadIssues(row), [])
  row.activity[3].positioned = 1
  row.activity[3].combat = 1
  row.crowd.receivers[1].p95 = 201
  row.serverHealth.failures++
  assert.deepEqual(workloadIssues(row).sort(), ['activity', 'delivery', 'health'])
})

test('one position per mage is required even if every activity threshold is met', () => {
  const row = result(200)
  const window = row.activity[0]
  Object.assign(window, {
    moved: 190, cast: 190, positioned: 190, dead: 1, combat: 2, outOfRange: 3, awaitingTravel: 4,
    // Transitions and requests can occur more than once for the same player.
    deaths: 250, revivals: 249, siege: 'Rookhaven',
  })
  assert.deepEqual(workloadIssues(row), [])
  for (const change of [
    { moved: 201 }, { cast: '190' }, { positioned: 190.5, combat: 1.5 },
    { dead: -1, combat: 4 }, { combat: 1 }, { awaitingTravel: 5 }, { outOfRange: undefined },
    { deaths: -1 }, { revivals: 1.5 }, { disengaged: 201 }, { castRequests: null },
    { travelRequests: undefined }, { siege: true },
  ]) {
    row.activity[0] = { ...window, ...change }
    assert.deepEqual(workloadIssues(row), ['activity'], JSON.stringify(change))
  }
  row.activity[0] = null
  assert.deepEqual(workloadIssues(row), ['activity'])
  delete row.activity[0]
  assert.deepEqual(workloadIssues(row), ['activity'])
})

test('incomplete receivers, implausible counts and mismatched pass claims fail closed', () => {
  const row = result()
  const restored = restore(row.count)
  for (const [key, change] of [
    ['activity', { activity: { length: 6 } }],
    ['delivery', { crowd: { ...row.crowd, receivers: [null, null] } }],
    ['health', { serverHealth: { ...row.serverHealth, saves: 1.5 } }],
    ['duration', { elapsed: '60' }], ['controls', { samplesHz: Infinity }], ['clock', { clockPercent: '100' }],
    ['benchmark', { pass: false }],
  ]) assert.ok(soakReport({ ...row, ...change }, restored).issues.includes(key), key)
  row.delivery.receivers[0].frames += .5
  assert.ok(workloadIssues(row).includes('delivery'))
})

test('no full endurance claim on a smoke run, mismatched reload, or incomplete capture', () => {
  const row = result()
  const restored = restore(2)
  assert.deepEqual(soakReport(row, restored), { issues: [], endurance: false })
  assert.ok(soakReport(row, { ...restored, matchingHeroes: 1 }).issues.includes('restore'))
  assert.ok(soakReport(row, { ...restored, matchingProgress: undefined }).issues.includes('restore'))
  assert.ok(soakReport(row, { ...restored, matchingProgress: 1 }).issues.includes('restore'))
  assert.ok(soakReport(row, { ...restored, capacity: undefined }).issues.includes('restore'))
  assert.ok(soakReport(row, { ...restored, finalSave: false }).issues.includes('restore'))
  assert.ok(soakReport(row, { ...restored, runId: 'unrelated' }).issues.includes('restore'))
  assert.ok(soakReport({ ...row, runId: undefined }, { ...restored, runId: undefined }).issues.includes('restore'))
  assert.ok(soakReport(row, null).issues.includes('restore'))
  row.elapsed = 45
  row.crowd.receivers.pop()
  row.activity[0].mode = 'crowd'
  const { issues } = soakReport(row, restored)
  assert.ok(['duration', 'delivery', 'activity'].every(i => issues.includes(i)))
})

test('one healthy sample, a suspended clock or a partial step count cannot certify a two-hour capture', () => {
  const row = result(200, 7200)
  const restored = restore(200)
  assert.equal(soakReport(row, restored).endurance, true)
  for (const cut of [
    { windows: 1, elapsedMs: 5000 }, { elapsedMs: 7260000 }, { longestWindowMs: 9000 },
    { steps: 1200 }, { deliveries: 1000 },
  ]) {
    const incomplete = { ...row, serverHealth: { ...row.serverHealth, ...cut } }
    assert.ok(soakReport(incomplete, restored).issues.includes('health'))
  }
})

test('a two-hour pass needs full memory coverage and valid percentiles', () => {
  const row = result(200, 7200)
  const series = row.serverHealth.memoryMiB
  for (const change of [
    undefined, series.slice(1), [...series, series[0]],
    ...[{ samples: 119 }, { samples: 0 }, { external: [-1, 0, 0] },
      { rss: [1, 2, 1] }, { heapTotal: null }, { heapUsed: [1, 2, Infinity] },
      { arrayBuffers: ['1', 2, 3] }].map(patch => [{ ...series[0], ...patch }, ...series.slice(1)]),
  ]) {
    row.serverHealth.memoryMiB = change
    assert.ok(soakReport(row, restore(200)).issues.includes('memory'))
  }
})

test('a full mixed claim needs all ten live attacks at the assigned city', () => {
  const row = result(200, 7200)
  const checkpoint = restore(200)
  assert.equal(soakReport(row, checkpoint).endurance, true)
  for (const change of [{ route: undefined }, { worldStart: 15 }, { worldEnd: 100 }, { rehearsal: 'rookhaven' }])
    assert.equal(soakReport({ ...row, ...change }, checkpoint).endurance, false)
  const first = row.activity[39]
  for (const change of [{ attacked: false }, { siegeDay: 2 }, { siege: 'Alderwick' }, { rally: 'Alderwick' }]) {
    row.activity[39] = { ...first, ...change }
    assert.equal(soakReport(row, checkpoint).endurance, false)
  }
})

test('the strict CLI accepts only a complete mixed pair at the intended size and duration', () => {
  const script = fileURLToPath(new URL('../tools/capacity-report.mjs', import.meta.url))
  const inspect = (records, strict = true) => spawnSync(process.execPath,
    [script, '--soak', ...(strict ? ['--require-endurance'] : [])],
    { input: records.map(row => JSON.stringify(row)).join('\n'), encoding: 'utf8' })
  const short = [result(200, 180), restore(200)]
  assert.equal(inspect(short, false).status, 0)
  const rejected = inspect(short)
  assert.equal(rejected.status, 1)
  assert.match(rejected.stdout, /two-hour/)
  const full = [result(200, 7200), restore(200)]
  const accepted = inspect(full)
  assert.equal(accepted.status, 0)
  assert.match(accepted.stdout, /80–90 .*220 \/ 220 \/ 400/)
  assert.match(accepted.stdout, /hour two .*0 \/ 0 .*6 \/ 6/i)
  assert.equal(inspect(full.slice(0, 1)).status, 1)
  assert.equal(inspect([...full, ...short]).status, 1)
  // A full-duration capture can fail its workload. Report what actually failed.
  const [row] = full
  row.pass = false
  Object.assign(row.activity[42], { positioned: 141, dead: 21, combat: 22, awaitingTravel: 16, siege: 'Rookhaven' })
  Object.assign(row.activity[330], { positioned: 73, cast: 145, combat: 108, awaitingTravel: 19 })
  const missed = inspect(full)
  assert.equal(missed.status, 1)
  assert.match(missed.stdout, /Missed activity at seconds 420 to 430/)
  assert.match(missed.stdout, /siege: 'Rookhaven'/)
  assert.match(missed.stdout, /Missed windows 2 of 720/)
  assert.match(missed.stdout, /moved: 0, cast: 1, positioned: 2/)
  assert.match(missed.stdout, /dead: 21, combat: 130, outOfRange: 0, awaitingTravel: 35/)
  assert.doesNotMatch(missed.stdout, /benchmark|two-hour mixed run .* required|Passed/)
  row.activity[0] = null
  row.activity.pop()
  const broken = inspect(full)
  assert.equal(broken.status, 1)
  assert.match(broken.stdout, /Expected 720 activity windows, received 719/)
  assert.match(broken.stdout, /Invalid activity at seconds 0 to 10/)
  assert.doesNotMatch(broken.stdout, /NaN|TypeError/)
})

test('the Actions summary shows strict results without echoing private records', t => {
  const dir = mkdtempSync(joinPath(tmpdir(), 'velthrain-summary-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = joinPath(dir, 'summary.md')
  const script = fileURLToPath(new URL('../tools/capacity-report.mjs', import.meta.url))
  const row = result(200, 7200)
  const end = restore(200)
  row.runId = end.runId = 'private-run'
  row.serverHealth.warnings = ['private-note']
  row.serverHealth.memoryMiB[0].notes = 'private'
  row.serverHealth.slowestSave = { totalMs: 4376.4, flushMs: 4373.5, notes: 'private' }
  row.serverHealth.progressSaves = 85
  row.serverHealth.slowestProgress = {
    totalMs: 1200, captureMs: 2, writeMs: 3, flushMs: 1194, publishMs: 1, path: 'private',
  }
  const inspect = (records, expected) => {
    writeFileSync(path, '')
    const run = spawnSync(process.execPath, [script, '--soak', '--require-endurance', '--job-summary'], {
      input: records.map(value => JSON.stringify(value)).join('\n'),
      env: { ...process.env, GITHUB_STEP_SUMMARY: path },
    })
    assert.equal(run.status, expected)
    const summary = readFileSync(path, 'utf8')
    assert.doesNotMatch(summary, /private|receivers|runId/)
    return summary
  }
  const passed = inspect([row, end], 0)
  assert.match(passed, /Passed/)
  assert.match(passed, /720 of 720/)
  assert.match(passed, /10 attacks/)
  assert.match(passed, /110–120 .*220 \/ 220 \/ 220/)
  assert.match(passed, /hour two .*0 \/ 0 .*6 \/ 6/i)
  assert.match(passed, /4376.4 ms.*4373.5 ms/)
  assert.match(passed, /85 asynchronous gameplay saves.*1200 ms.*2 ms.*3 ms.*1194 ms.*1 ms/)
  assert.match(passed, /Crowd \| 100 \| 100 \| 100/)
  row.activity[3].cast = 189
  row.delivery.worstGapMs = 'private-value'
  const failed = inspect([row, end], 1)
  assert.match(failed, /Failed/)
  assert.match(failed, /activity, delivery/)
  assert.match(failed, /719 of 720/)
  assert.doesNotMatch(inspect([row], 1), /Passed/)
})

test('a transient save failure remains visible after a successful window', () => {
  const health = healthRollup()
  const latency = { p95: 8, max: 14, count: 1 }
  const sample = {
    elapsedMs: 5010, steps: 100, loopP99Ms: 22.1, loopPeakMs: 28.7, tick: latency, lateMs: 2, background: latency, barrier: latency,
    failures: 1, skipped: 1, attempts: 200, peakBytes: 120, unsavedMs: 4000,
    worstStall: { at: 4020, gapMs: 208, updateMs: 160, updateBarrierMs: 145 },
    slowestSave: { at: 4020, totalMs: 145, flushMs: 136 },
  }
  health.add(sample, ['save-failed'], ['save-errors'], usage(220))
  health.add({ ...sample, failures: 0, skipped: 0, worstStall: { at: 7440, gapMs: 110 },
    slowestSave: { at: 7430, totalMs: 71, flushMs: 42 } }, [], [], usage(223))
  const summary = health.report()
  assert.deepEqual(summary.critical, ['save-failed'])
  assert.equal(summary.failures, 1)
  assert.equal(summary.skipped, 1)
  assert.equal(summary.deliveries, 400)
  assert.equal(summary.saves, 4)
  assert.equal(summary.windows, 2)
  assert.equal(summary.elapsedMs, 10020)
  assert.equal(summary.longestWindowMs, 5010)
  assert.deepEqual(summary.worstStall, sample.worstStall)
  assert.deepEqual(summary.slowestSave, sample.slowestSave)
  assert.equal(summary.worstLoopP99Ms, 22.1)
  const slowestProgress = { at: 12000, totalMs: 1800, flushMs: 1780 }
  health.add({ ...sample, progress: { count: 5, max: 1800 }, slowestProgress }, [], [], usage(220))
  health.add({ ...sample, progress: latency, slowestProgress: { totalMs: 14 } }, [], [], usage(220))
  const latest = health.report()
  assert.equal(latest.saves, 14)
  assert.equal(latest.progressSaves, 6)
  assert.equal(latest.longestProgressMs, 1800)
  assert.deepEqual(latest.slowestProgress, slowestProgress)
  assert.deepEqual(latest.slowestSave, sample.slowestSave)
  assert.equal(latest.longestBarrierMs, 14)
  assert.equal(latest.longestBackgroundMs, 14)
})
