import { test } from 'node:test'
import assert from 'node:assert/strict'
import { menuClock, portraitBudget } from '../src/render/frame-budget.js'

const mobile = { mobile: true, quality: 0.75 }
test('only covered worlds use a slower clock and never replay the menu on resume', () => {
  for (const [graphics, max] of [[mobile, 10], [{ ...mobile, quality: 1 }, 15], [{}, 20]]) {
    const clock = menuClock()
    const steps = Array.from({ length: 60 }, () => clock(1 / 60, true, graphics)).filter(Boolean)
    assert.equal(steps.length, max)
    assert.ok(Math.abs(steps.reduce((a, b) => a + b) - 1) < 1e-6)
    assert.equal(clock(0.03, true, graphics), 0)
    assert.equal(clock(0.01, false, graphics), 0.01)
    assert.equal(clock(0.03, true, graphics), 0)
    assert.equal(clock(0.1, true, graphics), 0.1)
  }
})

test('tablet portrait limits account for quality, full-detail overrides and close face inspection', () => {
  const school = portraitBudget(mobile, undefined, 2)
  assert.deepEqual(school, { scale: 0.75, reduced: true, shadows: false, probe: false, interval: 1000 / 12 })
  assert.equal(portraitBudget({ ...mobile, characters: 'full' }, undefined, 2).reduced, false)
  const face = portraitBudget(mobile, 'face', 2)
  assert.equal(face.scale, 1)
  assert.equal(face.reduced, false)
  assert.ok(portraitBudget({ quality: 1.25 }, undefined, 2).shadows)
  assert.equal(portraitBudget({ quality: 1, shadow: 0 }, 'armor', 2).shadows, false)
})
