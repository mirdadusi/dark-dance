import { test } from 'node:test'
import assert from 'node:assert/strict'
import { frameReport } from '../src/client/frame-report.js'

function frame(report, now, ms = 23.1, calls = 89, triangles = 135000, effects = 'minimal') {
  report.sample(now, true)
  report.submitted(ms, { calls, triangles }, 658, 395, effects)
}

test('A minute of 15 fps play keeps exact intervals and raw rendering costs, including a partial second', () => {
  const report = frameReport()
  report.sample(0, true)
  assert.deepEqual(report.history(), [])
  for (let i = 1; i <= 59 * 15 + 3; i++) frame(report, i * 1000 / 15)
  const rows = report.history()
  assert.equal(rows.length, 60)
  const second = {
    ms: 1000, frames: 15, worst: 67, stalls: 0, loop: 23.1,
    draws: 89, triangles: 135000, width: 658, height: 395, effects: 'minimal',
  }
  for (const row of rows.slice(0, -1)) assert.deepEqual(row, second)
  assert.deepEqual(rows.at(-1), { ...second, ms: 200, frames: 3 })
  assert.deepEqual(report.read(), { fps: 15, worst: 67 })
  assert.deepEqual(report.work(), { ms: 23.1, calls: 89, triangles: 135 })
})

test('Ten minutes of frames keep the last 60 summaries in order and snapshots remain independent', () => {
  const report = frameReport()
  report.sample(0, true)
  for (let s = 1; s <= 600; s++) {
    for (let i = 1; i <= 10; i++) frame(report, (s - 1) * 1000 + i * 100, 4, s)
  }
  const rows = report.history()
  assert.deepEqual(rows.map(row => row.draws), Array.from({ length: 60 }, (_, i) => 541 + i))
  rows[0].draws = -1
  assert.equal(report.history()[0].draws, 541)
  frame(report, 600100, 3, 601)
  assert.equal(report.history()[0].draws, 542)
  assert.equal(rows.at(-1).draws, 600)
  report.reset()
  assert.deepEqual(report.history(), [])
  assert.equal(report.work(), undefined)
  assert.deepEqual(report.tails(), { seconds: 0, p95: 0, p99: 0 })
  report.sample(500, true)
  frame(report, 550, 4, 33)
  assert.equal(report.history()[0].draws, 33)
})

test('Missing submissions keep their real frame durations without diluting the measured rendering costs', () => {
  const report = frameReport()
  report.sample(0, true)
  frame(report, 249.1)
  report.sample(500, true)
  report.sample(1000, true)
  report.sample(1250, true)
  assert.deepEqual(report.history(), [
    { ms: 1000, frames: 3, worst: 500, stalls: 2, loop: 23.1,
      draws: 89, triangles: 135000, width: 658, height: 395, effects: 'minimal' },
    { ms: 250, frames: 1, worst: 250, stalls: 1, loop: 0,
      draws: 0, triangles: 0, width: 0, height: 0, effects: 'full' },
  ])
})

test('Pauses exclude hidden time and preserve every measured frame, including the final submission at a boundary', () => {
  const report = frameReport()
  report.sample(0, true)
  frame(report, 250, 12, 4, 231)
  frame(report, 500, 18, 8, 201)
  report.sample(700, false)
  report.sample(30000, false)
  report.sample(90000, true)
  report.sample(90500, true)
  report.submitted(30, { calls: 18, triangles: 168 }, 822, 494, 'light')
  report.sample(90501, false)
  const first = {
    ms: 1000, frames: 3, worst: 500, stalls: 3, loop: 20,
    draws: 10, triangles: 200, width: 822, height: 494, effects: 'light',
  }
  assert.deepEqual(report.history(), [first])
  report.sample(150000, true)
  frame(report, 150100)
  const [a, b] = report.history()
  assert.deepEqual(a, first)
  assert.equal(b.ms, 100)
  assert.equal(b.stalls, 0)
  assert.deepEqual(report.session(), { stalls: 3, longest: 500 })
})

test('History bounds large gaps and only exposes known fields and weather tiers', () => {
  const report = frameReport()
  report.sample(0, true)
  report.sample(180000, true)
  report.submitted(190000, { calls: 200, triangles: 455000, private: 'never expose' }, 299, 320, 'hidden text')
  report.sample(180025, true)
  report.submitted(4, { calls: 20, triangles: 12000 })
  assert.deepEqual(report.history(), [
    { ms: 60000, frames: 1, worst: 60000, stalls: 1, loop: 60000,
      draws: 200, triangles: 455000, width: 299, height: 320, effects: 'full' },
    { ms: 25, frames: 1, worst: 25, stalls: 0, loop: 4,
      draws: 20, triangles: 12000, width: 0, height: 0, effects: 'full' },
  ])
  assert.deepEqual(report.session(), { stalls: 1, longest: 180000 })
})
