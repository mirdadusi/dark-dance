import { test } from 'node:test'
import assert from 'node:assert/strict'
import { present } from '../src/render/presentation.js'
import { frameReport } from '../src/client/frame-report.js'
import { shadowClock, labelScale, shadowSize, lightBudget } from '../src/render/frame-budget.js'
import { adaptiveGraphics, renderScale } from '../src/client/mobile-runtime.js'

test('A turning mage never overshoots, stops on lost delivery, and snaps on resume or rewind', () => {
  const t = present({}, { x: 0, z: 0 }, 10, 1 / 60)
  present(t, { x: 0.3, z: 0 }, 10.05, 1 / 60)
  assert.ok(t.x > 0 && t.x < 0.3)
  const prior = t.x
  const p = Object.freeze({ x: 0.3, z: -0.6 })
  present(t, p, 10.15, 1 / 60)
  assert.ok(t.x >= prior && t.x <= 0.3 && t.z < 0 && t.z > -0.6)
  for (let i = 0; i < 60; i++) present(t, p, 10.15, 1 / 60)
  assert.equal(t.x, p.x)
  assert.equal(t.z, p.z)
  assert.equal(present(t, { x: 1, z: 0 }, 10.55, 1 / 60).x, 1)
  assert.equal(present(t, { x: 2, z: 0 }, 10.6, 0.1).x, 2)
  assert.equal(present(t, { x: 0, z: 0 }, 1, 1 / 60).x, 0)
})
test('Steady movement remains even at the lower delivery cadence of a busy realm', () => {
  for (const fps of [30, 60, 90, 120]) {
    let t = present({}, { x: 0, z: 0 }, 0, 1 / fps)
    for (let i = 1; i <= fps * 3; i++) {
      const stamp = Math.floor((i * 10) / fps) / 10
      const before = t.x
      present(t, { x: stamp * 5.8, z: 0 }, stamp, 1 / fps)
      if (i > fps) assert.ok(Math.abs((t.x - before) * fps - 5.8) < 0.001)
    }
  }
})
test('Thirty Hz caps stay legible and persistent stutter triggers relief even at a high average', () => {
  const g = adaptiveGraphics()
  let next = g.reset(1.25)
  for (let i = 0; i < 600; i++) next = g.sample(1 / 30) ?? next
  assert.equal(next, 1)
  next = g.reset(1.25)
  for (let i = 0; i < 260; i++) next = g.sample(i % 18 ? 1 / 60 : 0.068) ?? next
  assert.equal(next, 1)
})
test('A frame report expires old spikes and never carries an old session into the next', () => {
  const r = frameReport()
  r.sample(0, true)
  r.sample(450, true)
  assert.equal(r.read(), null)
  for (let i = 1; i < 2000; i++) r.sample(450 + i * 8, true)
  assert.deepEqual(r.read(), { fps: 125, worst: 8 })
  r.reset()
  assert.equal(r.read(), null)
})
test('Cached shadow passes at 24, 30, 60 and 120 Hz keep up with low frame rates and Ultra', () => {
  for (const fps of [24, 30, 60, 120]) {
    for (const full of [true, false]) {
      const clock = shadowClock()
      const steps = Array.from({ length: fps * 5 }, (_, i) => clock(i / fps, false, full)).filter(Boolean)
      assert.equal(steps.length, (full ? fps : Math.min(fps, 30)) * 5)
      assert.ok(clock(8, false, full))
      if (!full) assert.equal(clock(8.001, false), false)
    }
  }
  assert.equal(shadowSize(0.75, true), 0)
  assert.equal(shadowSize(1, true), 1024)
  assert.equal(shadowSize(1.25, false), 1536)
  assert.equal(shadowSize(2, false), 2048)
})
test('A lower tier actually lowers pixel count on Retina and 4K. Labels stay independent.', () => {
  for (const touch of [false, true]) {
    const areas = [0.6, 0.75, 1, 1.25, 2].map((q) => renderScale(q, 3840, 2160, 3, touch) ** 2 * 3840 * 2160)
    assert.ok(areas.every((v, i) => !i || v > areas[i - 1]))
    assert.ok(areas.at(-1) <= (touch ? 3_000_001 : 6_000_001))
  }
  assert.ok(labelScale(3840, 2160, 3) ** 2 * 3840 * 2160 <= 4_000_001)
  assert.equal(labelScale(390, 844, 3), 2)
})
test('Mobile Low cuts fragment lights and overlay bandwidth without changing CSS coordinates', () => {
  assert.equal(labelScale(1280, 800, 1.5, true), 1)
  assert.equal(labelScale(1280, 800, 1.5, false), 1.5)
  assert.deepEqual(lightBudget({ mobile: true, quality: 0.75 }), { fires: 2, missiles: 1 })
  for (const settings of [{ mobile: false, quality: 0.75 }, { mobile: true, quality: 1.25 }])
    assert.deepEqual(lightBudget(settings), { fires: 4, missiles: 3 })
})
test('A stall stays in the session summary after the five-second window, excluding pause and background', () => {
  const r = frameReport()
  r.sample(0, true)
  r.sample(250, true)
  r.sample(650, true)
  r.sample(700, false)
  for (let i = 0; i <= 350; i++) r.sample(20000 + i * 20, true)
  assert.deepEqual(r.read(), { fps: 50, worst: 20 })
  assert.deepEqual(r.session(), { stalls: 2, longest: 400 })
  r.reset()
  assert.deepEqual(r.session(), { stalls: 0, longest: 0 })
})
test('session percentiles cover extended play, excluding time on panels and reporting overflow', () => {
  const report = frameReport()
  let now = 0
  report.sample(now, true)
  for (let i=0;i<2000;i++) report.sample(now+=i<1900 ? 16 : i<1980 ? 50 : 1100, true)
  report.sample(now+1, false)
  report.sample(now+90_000, true)
  assert.deepEqual(report.tails(), {seconds:56, p95:16, p99:50})
  report.sample(now+92_000, true)
  assert.equal(report.tails().p99,'≥1023')
  report.reset()
  assert.deepEqual(report.tails(),{seconds:0,p95:0,p99:0})
})
