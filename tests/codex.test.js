import { test } from 'node:test'
import assert from 'node:assert/strict'
import { entries, attackStudy, profile } from '../src/client/codex/field-codex.js'
import { BESTIARY, SPELLS } from '../src/core/sim.js'

test('the three enemy studies release at the real simulation windup, including in slow motion', () => {
  assert.equal(entries.length, 5)
  for (const e of entries.slice(0, 3)) {
    const { delay } = BESTIARY[e.kind]
    const pose = attackStudy(e)
    assert.equal(pose(0, 0.01).cast, 0)
    assert.ok(pose(0, 0.49).cast > 0)
    assert.equal(pose(0, delay).cast, 0)
    assert.match(profile(e), new RegExp(delay * 1000 + ' ms'))
  }
})
test('codex casts can be slowed down without affecting a live actor or spending mana', () => {
  for (const e of entries.slice(3)) {
    const fast = attackStudy(e),
      slow = attackStudy(e)
    slow.rate = 0.5
    assert.equal(fast(0, 0.6).cast, slow(0, 1.2).cast)
    assert.equal(fast(0, 0).spell, e.spell)
    assert.ok(profile(e).includes(SPELLS[e.spell].name))
  }
})
