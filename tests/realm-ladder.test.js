import { test } from 'node:test'
import assert from 'node:assert/strict'
import { independentStage } from './survey-fixture.js'
import { trialIssues, runTrials } from './realm-ladder.mjs'
import { saveRetryDelay } from './realm-scenarios.mjs'

test('only explicit save contention can defer a local registration, at most twice', () => {
  const saving = { type: 'error', reason: 'saving' }
  assert.deepEqual([0, 1, 2].map(n => saveRetryDelay(saving, n)), [250, 500, 0])
  for (const packet of [{ type: 'welcome' }, { type: 'error', reason: 'full' }, { type: 'error' }])
    assert.equal(saveRetryDelay(packet, 0), 0)
})

function trial(count) {
  const { measurement: row, restart } = independentStage(count)
  row.transport = 'direct WS'
  if (count === 350) row.scenario = { kind: 'trade', settlements: [6, 6], balances: 4 }
  if (count === 500) row.scenario = {
    kind: 'boss', simultaneous: true, handoffs: [true, true], strikes: [true, true], victories: [true, true],
  }
  return [row, restart]
}

test('do not treat a fast generic load as proof of completed trades or two cooperative fights', () => {
  for (const n of [350, 500, 1000]) assert.deepEqual(trialIssues(n, trial(n)), [])
  const trade = trial(350)
  trade[0].scenario.settlements[1]--
  assert.ok(trialIssues(350, trade).includes('scenario'))
  const boss = trial(500)
  boss[0].scenario.simultaneous = false
  assert.ok(trialIssues(500, boss).includes('scenario'))
  assert.ok(trialIssues(200, trial(200)).includes('siege'))
})

test('one stalled receiver or one lost account closes the gate to higher populations', () => {
  for (const fault of ['delivery', 'restore']) {
    const attempts = []
    const results = runTrials([350, 500, 1000], count => {
      attempts.push(count)
      const rows = trial(count)
      if (count === 500 && fault === 'delivery') rows[0].delivery.receivers[99].p95 = 200
      if (count === 500 && fault === 'restore') rows[1].matchingProgress--
      return rows
    })
    assert.deepEqual(attempts, [350, 500])
    assert.ok(results.at(-1).issues.includes(fault))
  }
})
