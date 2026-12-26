import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { independentStage } from './survey-fixture.js'
import { pulse } from './observation-steps.js'
import { healthRollup, memoryTrend, siegeReport } from '../tools/realm-endurance.mjs'
import { spareMiB, resourceIssue } from './observe-realm.mjs'
import { checkPulse, createJournal, readObservation, requireDuration } from '../tools/realm-observation.mjs'

test('day 120 is observed and a missing late siege fails the entire day', () => {
  const row = { seconds: 86400, mode: 'mixed', route: 'vigil', worldStart: 30, worldEnd: 86430, activity: [] }
  for (let day = 1; day <= 120; day++) {
    const town = day % 2 ? 'Rookhaven' : 'Alderwick'
    row.activity[(day - 1) * 72 + 39] = { mode: 'crowd', attacked: true, siegeDay: day, siege: town, rally: town }
  }
  assert.equal(siegeReport(row).seen.length, 120)
  row.activity[119 * 72 + 39].attacked = false
  assert.deepEqual(siegeReport(row).missing, [120])
})

test('interruption, restart, low disk, lost client or missing memory fail observation', () => {
  for (const change of [{ ms: 10000 }, { host: 12 }, { freeMiB: 2048 }, { skipped: 1 }, { critical: ['stale'] },
    { online: 199 }, { failures: 1 }, { reconnects: 1 }, { client: null }, { server: [100, 40, NaN] }])
    assert.throws(() => checkPulse({ ...pulse(5000), ...change }, 0, 11))
  assert.throws(() => requireDuration(86400, 143, 86400))
  requireDuration(86400, 144, 86400)
})

test('a bounded journal refuses overwrite and fails closed at its byte limit', t => {
  const dir = mkdtempSync(join(tmpdir(), 'observe-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'watch.jsonl')
  const writer = createJournal(file, 64)
  try {
    writer.write({ test: true })
    assert.throws(() => writer.write({ junk: 'x'.repeat(100) }), /limit/)
    assert.throws(() => createJournal(file), /EEXIST/)
    assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), { test: true })
  } finally { writer.close() }
})

test('reserve accounts for projected growth and two independent world copies', () => {
  const mib = 1048576
  assert.equal(spareMiB(20 * mib, 2 * mib), 2048 + 240 + 28)
  assert.equal(spareMiB(100, 200), 2144)
  assert.throws(() => spareMiB(500, 0), /storage/)
})

test('power loss and disk pressure have distinct stop reasons including on a full battery', () => {
  assert.equal(resourceIssue(false, 9033, 2144), 'off-ac-power')
  assert.equal(resourceIssue(true, 2143, 2144), 'disk-reserve')
  assert.equal(resourceIssue(true, 2240, 2241), 'disk-reserve')
  assert.equal(resourceIssue(true, 2144, 2144), undefined)
  assert.equal(resourceIssue(true, NaN, 2144), 'disk-reserve')
})

test('the final partial server sample stays in its own run, including ten milliseconds of drift', () => {
  const memory = process.memoryUsage()
  for (const intervals of [12, 144]) {
    const stream = healthRollup(intervals)
    const sample = { elapsedMs: 5000, tick: { p95: 8 }, background: { count: 1, max: 1 },
      barrier: { count: 0, max: 0 }, steps: 100, failures: 0, skipped: 0, attempts: 10000, peakBytes: 0,
      lateMs: 0, unsavedMs: 0, loopPeakMs: 20, loopP99Ms: 20 }
    for (let i = 0; i < intervals * 120; i++) stream.add(sample, [], [], memory)
    stream.add({ ...sample, elapsedMs: 10, steps: 0 }, [], [], memory)
    const report = stream.report()
    assert.equal(report.memoryMiB.length, intervals)
    assert.equal(report.memoryMiB.at(-1).samples, 121)
    if (intervals === 12) assert.ok(memoryTrend(report))
  }
})

test('independent replay rejects an incomplete journal, a hidden slow player and one wrong save', () => {
  const { measurement: row, restart } = independentStage(200)
  Object.assign(row, { mode: 'mixed', route: 'vigil', transport: 'direct WS', worldStart: 30, worldEnd: 90 })
  for (const window of row.activity.slice(3)) window.mode = 'crowd'
  const half = structuredClone(row.delivery)
  for (const r of half.receivers) r.frames = 300
  row.crowd = row.distributed = half
  const head = { type: 'start', runId: row.runId, host: 11, seconds: 60 }
  const span = { type: 'interval', runId: row.runId, start: 0, seconds: 60, worldSeconds: 60, delivery: structuredClone(row.delivery) }
  const rows = [head, ...Array.from({ length: 12 }, (_, i) =>
    ({ ...pulse((i + 1) * 5000), type: 'pulse', runId: row.runId })), span]
  row.serverHealth.saves = 12
  const check = () => readObservation(rows, row, restart, 60)
  assert.equal(check().intervals, 1)
  assert.throws(() => readObservation(rows.slice(0, -1), row, restart, 60))
  assert.throws(() => readObservation(rows, row, { ...restart, matchingProgress: 199 }, 60))
  rows[4].runId = 'another-run'
  assert.throws(check)
  rows[4].runId = row.runId
  span.delivery.receivers[19].worstMs = 1001
  assert.throws(check)
})

test('a synthetic continuous day reconciles all 144 intervals, 120 attacks and 17,280 pulses', () => {
  const { measurement: row, restart } = independentStage(200)
  const { runId } = row
  const seconds = 86400
  const frames = duration => {
    const report = structuredClone(row.delivery)
    for (const r of report.receivers) r.frames = duration * 10
    return report
  }
  const interval = frames(600)
  Object.assign(row, {
    mode: 'mixed', route: 'vigil', transport: 'direct WS', seconds, elapsed: seconds, worldStart: 30,
    worldEnd: seconds + 30, delivery: frames(seconds), crowd: frames(seconds / 2), distributed: frames(seconds / 2),
    activity: Array.from({ length: 8640 }, (_, i) =>
      ({ ...row.activity[0], mode: i % 6 < 3 ? 'distributed' : 'crowd' })),
  })
  for (let day = 1; day <= 120; day++) {
    const town = day % 2 ? 'Rookhaven' : 'Alderwick'
    Object.assign(row.activity[(day - 1) * 72 + 39], { siegeDay: day, attacked: true, siege: town, rally: town })
  }
  Object.assign(row.serverHealth, { windows: 17280, elapsedMs: seconds * 1000, steps: seconds * 20,
    deliveries: seconds * 2000, saves: 17280 })
  const records = [{ type: 'start', runId, host: 11, seconds }]
  for (let i = 1; i <= 17280; i++) {
    records.push({ type: 'pulse', runId, ...pulse(i * 5000) })
    if (i % 120 === 0)
      records.push({ type: 'interval', runId, seconds: 600, start: i * 5 - 600, worldSeconds: 600, delivery: interval })
  }
  const result = readObservation(records, row, restart, seconds)
  assert.equal(result.intervals, 144)
  assert.equal(result.hourlyMinima.length, 24)
  records.splice(121, 1)
  assert.throws(() => readObservation(records, row, restart, seconds), /interval/)
})

test('waiting for external power cannot launch after the deadline, cancellation or a code change', async () => {
  const { waitForPower } = await import('./observe-realm.mjs')
  const controller = new AbortController()
  let now = 0, plugged = false, unchanged = true
  const options = { signal: controller.signal, power: () => plugged, clock: () => now,
    pause: async () => { now += 60_000 }, unchanged: () => unchanged }
  await assert.rejects(waitForPower(options), /expired/)
  assert.equal(now, 86400000)
  unchanged = false
  plugged = true
  await assert.rejects(waitForPower(options), /Source changed/)
  unchanged = true
  await waitForPower(options)
  plugged = false
  await waitForPower({ ...options, pause: async () => { plugged = true } })
  controller.abort()
  await assert.rejects(waitForPower(options), /aborted/i)
})
