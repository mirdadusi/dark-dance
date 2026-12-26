import { test } from 'node:test'
import assert from 'node:assert/strict'
import { peakGaps } from './sustained-profile.mjs'

test('a late callback is distinct from a slow draw and retains work across the arrival boundary', () => {
  const before = { at: 90, callback: { start: 85, end: 97 }, links: 1, created: 5, deleted: 2 }
  const after = { at: 350, callback: { start: 335, end: 355 }, links: 2, created: 9, deleted: 3 }
  const sample = { start: 100, framePeak: [80, 330], drawPeak: { before, after },
    tasks: [[10, 80], [25, 100], [140, 80], [350, 60]] }
  const result = peakGaps(sample)
  assert.deepEqual(result.framePeakMs, [-20, 230])
  assert.deepEqual(result.drawPeak, { fromMs: -10, toMs: 250, tailMs: 7, betweenMs: 238, leadMs: 15,
    links: 1, created: 4, deleted: 1, longTasks: 2 })
  before.callback = undefined
  assert.equal(peakGaps(sample).drawPeak.betweenMs, null)
  assert.equal(peakGaps(sample).drawPeak.tailMs, null)
})
