import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createActor } from '../src/render/actors/actors.js'
import { hueColors, spellColors, castLight } from '../src/render/palette.js'
import { rehearsal } from '../src/client/atlas/rehearsal.js'
import { shores } from '../src/client/atlas/far-shores.js'

test('A spell briefly lights its own staff without recoloring idle mages', () => {
  const a = createActor('mage'),
    b = createActor('mage')
  try {
    const color = (actor) => '#' + actor.tip.children[0].material.color.getHexString()
    const gear = { weapon: 2, armor: 1 }
    a.animate(1, 0.03, gear)
    b.animate(1, 0.03, gear)
    const base = color(b)
    for (const [spell, defaultTint] of spellColors.entries()) {
      const cast = spell === 4 ? 0.61 : 0.54
      assert.equal(castLight(spell, cast), 1)
      for (const hue of [0, 3]) {
        a.animate(2, 0.03, { ...gear, spell, hue, cast })
        assert.equal(color(a), hueColors[hue] || defaultTint)
        assert.equal(color(b), base)
        a.animate(3, 0.03, gear)
        assert.equal(color(a), base)
        assert.equal(castLight(spell, 0), 0)
      }
    }
  } finally {
    a.dispose()
    b.dispose()
  }
})

test('Ten frames of assisted practice transfer exactly one second and never pause the next deadline', () => {
  const plan = shores[2].stops[3]
  const run = rehearsal(plan, true)
  run.start()
  run.press(run.cue.slot)
  for (let i = 0; i < 10; i++) run.advance(0.1)
  assert.equal(run.index, 2)
  assert.ok(Math.abs(run.remaining - run.cue.seconds) < 1e-8)
  run.advance(9)
  assert.equal(run.phase, 'missed')
})

test('The simulated partner takes both west cues at the Crown and leaves the strike to the player', () => {
  const run = rehearsal(shores[2].stops[3], true)
  run.start()
  for (const index of [1, 3]) {
    assert.equal(run.assist, false)
    run.press(1)
    assert.equal(run.index, index)
    assert.equal(run.assist, true)
    run.press(0)
    run.advance(0.75)
    assert.equal(run.index, index)
    run.advance(0.5)
    assert.equal(run.index, index + 1)
    assert.equal(run.remaining, run.cue.seconds - 0.25)
  }
  assert.equal(run.assist, false)
  run.press(2)
  assert.equal(run.phase, 'complete')
})
