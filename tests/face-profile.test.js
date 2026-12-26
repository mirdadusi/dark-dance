import test from 'node:test'
import assert from 'node:assert/strict'
import { relief } from '../src/core/mage-profile.js'

test('Opposing brow and socket slopes meet smoothly over the bridge of the nose', () => {
  const p = { playerFace: true, mage: 'man', jaw: 1.046, brow: 1.12, age: 0.64, nose: 1.035 }
  const h = 1e-6
  for (const y of [1.965, 1.985, 1.995, 2.015, 2.025, 2.035]) {
    const z = x => relief(p, x, y)[0]
    const left = (z(0) - z(-h)) / h
    const right = (z(h) - z(0)) / h
    assert.ok(Math.abs(left - right) < 0.001, JSON.stringify({ y, left, right }))
  }
})
