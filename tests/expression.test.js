import test from 'node:test'
import assert from 'node:assert/strict'
import { expression } from '../src/render/motion/motion.js'

test('conversation has a brief stressed vowel, closed lips between words and a longer breath', () => {
  for (const hz of [30, 60, 120]) {
    for (const phase of [0, 1.57, 3.14, 4.71]) {
      const speak = expression(phase)
      let peak = 0,
        wide = 0,
        rest = 0,
        longest = 0
      for (let i = 0; i < 4 * hz; i++) {
        const { jaw } = speak(i / hz, 1 / hz, true)
        peak = Math.max(peak, jaw)
        if (jaw > 0.56) wide++
        rest = jaw < 0.01 ? rest + 1 : 0
        longest = Math.max(longest, rest)
      }
      assert.ok(peak > 0.7 && peak < 0.81)
      assert.ok(wide / hz < 0.38)
      assert.ok(longest / hz > 0.31)
    }
  }
})

test('an interrupted syllable closes smoothly without restarting the sentence', () => {
  const speak = expression(0)
  let last
  for (let i = 0; i < 19; i++) last = speak(i / 60, 1 / 60, true)
  assert.ok(last.jaw > 0.71)
  for (let i = 19; i < 49; i++) {
    const next = speak(i / 60, 1 / 60, false)
    assert.ok(next.jaw <= last.jaw && next.jaw > last.jaw * 0.6)
    assert.ok(Math.abs(next.brow - last.brow) < 0.001)
    last = next
  }
  assert.ok(last.jaw < 0.00001)
})

test('the eyes find a speaker first and the neck catches up at the same time across frame rates', () => {
  let reference
  for (const hz of [30, 60, 120]) {
    const watch = expression(0)
    let target
    for (let i = 0; i < hz / 5; i++) {
      target = watch((i + 1) / hz, 1 / hz, false, 0.51)
      if (!i) {
        assert.ok(target.shift > 0.001)
        assert.ok(target.look < 0.05)
      }
    }
    assert.ok(target.look > 0.34 && target.look < 0.46)
    reference ??= target
    for (const key of ['look', 'shift', 'blink', 'brow'])
      assert.ok(Math.abs(target[key] - reference[key]) < 0.00001)
  }
})

test('a silent face has held fixations, eyebrow movement and complete blinks without speaking', () => {
  const watch = expression(0)
  const poses = Array.from({ length: 300 }, (_, i) => watch(i / 30, 1 / 30, false))
  assert.ok(poses.every((p) => p.jaw === 0 && Math.abs(p.shift) < 0.0032))
  assert.ok(poses.some((p) => p.brow > 0.0007) && poses.some((p) => p.brow < -0.0007))
  assert.ok(poses.some((p) => p.shift > 0.0018) && poses.some((p) => p.shift < -0.0018))
  assert.equal(poses.filter((p, i) => p.blink > 0.9 && poses[i - 1]?.blink <= 0.9).length, 3)
})
