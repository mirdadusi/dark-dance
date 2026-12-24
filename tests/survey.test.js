import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { capacityIssues, independentTrial, stageSurvey } from '../tools/capacity-report.mjs'

import { independentStage, stage } from './survey-fixture.js'
test('a lower stage alone can never certify 1,000, and a failed reload excludes even a smooth stage', () => {
  assert.ok(capacityIssues(stage(400), { restored: 400 }).length)
  assert.equal(stageSurvey([stage(400)], { restored: 394 }).ceiling, 0)
  assert.equal(stageSurvey([stage(400)], { restored: 400 }).ceiling, 400)
})
test('overload in one window or late packets keep a larger population out of the verified range', () => {
  const bad = stage(450)
  bad.activity[4].cast = 420
  const later = stage(700)
  const survey = stageSurvey([stage(300), bad, later], { restored: 700 })
  assert.equal(survey.ceiling, 300)
  assert.equal(survey.firstMiss, 450)
  assert.deepEqual(survey.stages[1].issues, ['activity'])
  assert.equal(stageSurvey([{ ...stage(400), p95FrameGapMs: 200 }], { restored: 400 }).ceiling, 0)
})

test('independent encrypted runs require their own restart and can never stand in for the thousand-player test', () => {
  const { measurement: row, restart: end } = independentStage(200)
  assert.deepEqual(independentTrial(row,end).issues, [])
  assert.ok(independentTrial({ ...row, transport: stage(200).transport },end).issues.includes('transport'))
  assert.deepEqual(independentTrial(row,{...end,restored:350}).issues, ['restore'])
  assert.deepEqual(independentTrial({...row,clockPercent:98.9},end).issues, ['clock'])
  assert.deepEqual(independentTrial({...row,p95FrameGapMs:200},end).issues, ['delivery'])
  assert.ok(capacityIssues(row,end).length)
})

test('encrypted stages recompute receiver coverage and reject pooled-only logs, missing rows and false maxima', () => {
  const n = 200
  for (const change of [
    r => { delete r.delivery },
    r => { r.delivery.receivers[1].index = 2 },
    r => { r.delivery.receivers.pop() },
    r => { r.delivery.receivers[0].frames = 479 },
    r => { r.delivery.receivers[0].pass = false },
    r => { r.delivery.receivers[0].worstMs = r.delivery.worstGapMs = 1000 },
    r => { r.delivery.worstGapMs = 144 },
    r => { r.delivery.worstClientP95Ms++ },
    r => { r.delivery.worstClientP99Ms++ },
    r => { r.delivery.receivers[0].p99 = 105 },
    r => { r.delivery.receivers[0].p95 = '120' },
    r => { r.delivery.p95FrameGapMs = 80 },
    r => { r.minFrames = 550 },
    r => { r.maxFrames = 610 },
  ]) {
    const { measurement, restart } = independentStage(n)
    change(measurement)
    assert.ok(independentTrial(measurement, restart).issues.includes('delivery'), String(change))
    measurement.transport = stage(n).transport
    assert.equal(stageSurvey([measurement], restart).ceiling, 0)
  }
})

test('an independent run needs the same successful shutdown and continuous host coverage', () => {
  const { measurement: row, restart } = independentStage(200)
  for (const change of [{ finalSave: false }, { runId: 'other' }, { matchingHeroes: 199 }])
    assert.ok(independentTrial(row, { ...restart, ...change }).issues.includes('restore'))
  assert.ok(independentTrial(row, { ...restart, capacity: 300 }).issues.includes('admission'))
  assert.ok(independentTrial({ ...row, elapsed: 59, seconds: 59 }, restart).issues.includes('duration'))
  assert.ok(independentTrial({ ...row, serverHealth: undefined }, restart).issues.includes('health'))
  assert.ok(independentTrial({ ...row, activity: [...row.activity, row.activity[0]] }, restart).issues.includes('activity'))
  assert.ok(independentTrial({ ...row, mode: 'mixed' }, restart).issues.includes('delivery'))
})

test('a mixed encrypted run needs both phases and the actual route, even in a quiet minute', () => {
  const { measurement: row, restart } = independentStage(200)
  Object.assign(row, { mode: 'mixed', route: 'vigil', worldStart: 30, worldEnd: 90 })
  for (const window of row.activity.slice(3)) window.mode = 'crowd'
  for (const phase of ['distributed', 'crowd']) {
    row[phase] = structuredClone(row.delivery)
    for (const receiver of row[phase].receivers) receiver.frames = 300
  }
  assert.deepEqual(independentTrial(row, restart).issues, [])
  assert.deepEqual(independentTrial({ ...row, route: undefined }, restart).issues, ['siege'])
  assert.deepEqual(independentTrial({ ...row, worldEnd: 86 }, restart).issues, ['siege'])
  assert.deepEqual(independentTrial({ ...row, distributed: undefined }, restart).issues, ['delivery'])
  row.crowd.receivers[0].frames = 239
  assert.deepEqual(independentTrial(row, restart).issues, ['delivery'])
})

test('CLI reports individual latency and cannot hide a missed receiver behind another pair', () => {
  const { measurement: row, restart } = independentStage(200)
  const script = fileURLToPath(new URL('../tools/capacity-report.mjs', import.meta.url))
  const inspect = (...rows) => spawnSync(process.execPath, [script, '--independent'], {
    input: rows.map(r => JSON.stringify(r)).join('\n'), encoding: 'utf8',
  })
  const good = inspect(row, restart)
  assert.equal(good.status, 0)
  assert.match(good.stdout, /worst receiver p95 .*120 130 155/)
  assert.match(good.stdout, /Missed windows 0 of 6/)
  assert.match(good.stdout, /1200 steps, 20 saves, 0 failed, 0 skipped/)
  const old = inspect({ ...row, delivery: undefined }, restart)
  assert.equal(old.status, 1)
  assert.match(old.stdout, /delivery/)
  assert.match(old.stdout, /Pooled evidence only/)
  const bad = structuredClone(row)
  bad.delivery.receivers[15].worstMs = bad.delivery.worstGapMs = 1000
  assert.equal(inspect(row, restart, bad, restart).status, 1)
})
