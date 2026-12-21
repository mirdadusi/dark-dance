import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createActor } from '../src/render/actors/actors.js'
import { Vector3 } from 'three'

const position = (a, name) => a.root.getObjectByName(name).getWorldPosition(new Vector3())
test('a casting hand alternates its sweep on repeated bolts, then settles with the off-hand fingers relaxed', (t) => {
  for (const hz of [30, 60, 120]) {
    const a = createActor('mage')
    t.after(() => a.dispose())
    const bends = []
    const palm = a.root.getObjectByName('hand-1')
    const fingers = a.root.getObjectByName('digits-1')
    for (let n = 0; n < 2; n++) {
      for (let i = 0; i < hz; i++) {
        const s = i / hz
        a.animate(n + s, 1 / hz, { cast: Math.max(0, 1 - s / 0.328), spell: 0 })
        if (i === Math.round(hz * 0.196)) bends.push(palm.rotation.y)
      }
    }
    assert.ok(Math.abs(bends[0] - bends[1]) > 0.18)
    assert.ok(Math.abs(fingers.rotation.x) < 0.02)
  }
})
test('an attacking wraith reaches with alternate claws and keeps the skull facing its prey', (t) => {
  const a = createActor('wraith')
  t.after(() => a.dispose())
  const reaches = []
  for (let n = 0; n < 2; n++) {
    for (let i = 0; i < 95; i++) {
      a.animate((n * 95 + i) / 60, 1 / 60, { cast: Math.max(0, 1 - i / 43) })
      if (i === 44) {
        reaches.push(position(a, 'hand-1').z - position(a, 'hand1').z)
        const skull = a.root.getObjectByName('head')
        assert.ok(skull.getWorldDirection(new Vector3()).z > 0.71)
      }
    }
  }
  assert.ok(reaches[0] * reaches[1] < -0.015)
})
