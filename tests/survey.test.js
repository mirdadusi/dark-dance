import { test } from 'node:test'
import assert from 'node:assert/strict'
import { capacityIssues, stageSurvey } from '../tools/capacity-report.mjs'

import { stage } from './survey-fixture.js'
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
