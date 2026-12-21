import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createActor } from '../src/render/actors/actors.js'
const position = (a, id) => a.root.children[0].skeleton.getBoneByName(id).getWorldPosition(new Vector3())

test('an alert knight raises the shield and covers its centre before a cut, then lowers its guard', () => {
  for (const hz of [20, 60, 120]) {
    const actor = createActor('knight')
    const hand = () => position(actor, 'hand-1')
    const start = hand()
    const foot = position(actor, 'foot-1')
    for (let i = 0; i < hz; i++) actor.animate(i / hz, 1 / hz, { alert: true })
    const guard = hand()
    assert.ok(guard.y > start.y + 0.19)
    assert.ok(guard.x > start.x + 0.12)
    assert.ok(position(actor, 'foot-1').distanceTo(foot) < 0.001)
    for (let i = hz; i < 3 * hz; i++) actor.animate(i / hz, 1 / hz, {})
    assert.ok(hand().y < guard.y - 0.16)
    actor.dispose()
  }
})
test('beginning a spell from idle avoids a one-frame jump to full extension', () => {
  for (let spell = 0; spell < 5; spell++) {
    const actor = createActor('mage')
    const tip = () => actor.tip.getWorldPosition(new Vector3())
    const rest = tip()
    actor.animate(1 / 60, 1 / 60, { spell, cast: 1 })
    assert.ok(tip().distanceTo(rest) < 0.19)
    for (let i = 2; i <= 10; i++) actor.animate(i / 60, 1 / 60, { spell, cast: 1 - i / 30 })
    assert.ok(tip().distanceTo(rest) > 0.26)
    actor.dispose()
  }
})
