import { test } from 'node:test'
import assert from 'node:assert/strict'
import { diagnosticIssues, validReport } from '../src/net/diagnostics.js'
import { snapshot, diagnosticTiming } from '../src/client/diagnostic-report.js'
import { frameReport } from '../src/client/frame-report.js'
import { exampleReport } from './fixtures/diagnostics.js'

test('Diagnostic snapshots contain only technical values and never pass through settings or the browser string', () => {
  const frames = frameReport()
  frames.sample(0, true)
  frames.sample(1420, true)
  frames.submitted(35.1, { calls: 93, triangles: 159001, name: 'private' }, 658, 395, 'minimal')
  const timing = diagnosticTiming()
  timing.ready(125)
  timing.prepared(800)
  const settings = { ...exampleReport().graphics, name: 'private', mobile: true, party: { token: 'private' } }
  const input = {
    frames, timing, mode: 'online', settings, revision: 'CsOYr1v1',
    canvas: { width: 658, height: 395, id: 'private' }, userAgent: 'private VelthrainAndroid/0.32.0 private',
  }
  const data = snapshot(input)
  assert.ok(validReport(data))
  assert.equal(data.session.p99, 1023)
  assert.equal(data.session.longest, 1420)
  assert.equal(data.session.stalls, 1)
  assert.equal(data.shell, 'Android 0.32.0')
  assert.ok(!JSON.stringify(data).includes('private'))
  settings.preset = 1
  frames.reset()
  assert.equal(data.graphics.preset, 0.75)
  assert.equal(data.timeline.length, 1)
  const menu = snapshot({ ...input, mode: 'menu' })
  assert.ok(validReport(menu))
  assert.equal(menu.graphics.width, 0)
  assert.deepEqual(menu.timeline, [])
  assert.equal(menu.session, null)
})

test('Message timing measures only active world intervals and resets on session changes', () => {
  const timing = diagnosticTiming()
  timing.ready(150)
  timing.prepared(330)
  timing.received(700)
  timing.received(950)
  timing.pause()
  timing.received(8200)
  timing.received(8300)
  const first = timing.snapshot()
  timing.received(8551)
  assert.deepEqual(first, { startupMs: 150, rendererMs: 330, longestGapMs: 250, gaps: 1 })
  assert.equal(timing.snapshot().gaps, 2)
  assert.equal(timing.snapshot().longestGapMs, 251)
  timing.reset()
  timing.received(44822)
  assert.deepEqual(timing.snapshot(), { startupMs: 150, rendererMs: 330, longestGapMs: 0, gaps: 0 })
})

test('Only bounded menu aggregates may accompany an in-game session and older reports still validate', () => {
  const frames = frameReport(callback => callback(562))
  frames.sample(10, false, true)
  frames.sample(520, false, true)
  frames.menuClick(80)
  const input = {
    frames, timing: diagnosticTiming(), settings: exampleReport().graphics,
    canvas: { width: 658, height: 395 }, userAgent: 'Web',
  }
  const data = snapshot({ ...input, mode: 'solo' })
  const menu = data.session.menu
  assert.deepEqual(menu, {
    stalls: 1, longestFrameMs: 510, responses: 1, slowResponses: 1, longestResponseMs: 482,
  })
  assert.ok(validReport(data))
  assert.ok(validReport(exampleReport()))
  assert.equal(snapshot({ ...input, mode: 'menu' }).session, null)
  for (const bad of [null, [], {}, { ...menu, input: 'unexpected' }, { ...menu, stalls: -1 },
    { ...menu, responses: 1.5 }, { ...menu, slowResponses: 2 }, { ...menu, longestFrameMs: 60001 },
    { ...menu, longestResponseMs: 60001 }, { ...menu, responses: 0, slowResponses: 0 },
  ]) {
    assert.equal(validReport({ ...data, session: { ...data.session, menu: bad } }), false)
  }
})

test('Nested extra fields, invalid counters and arbitrary text are refused', () => {
  for (const issue of diagnosticIssues) assert.ok(validReport({ ...exampleReport(), issue }))
  for (const edit of [
    d => d.issue = 'contact me',
    d => d.revision = 'custom build',
    d => d.shell = 'Web private',
    d => d.timing.private = 'chat',
    d => d.timing.gaps = -1,
    d => d.graphics.name = 'mage',
    d => d.graphics.weather = 'snow',
    d => d.graphics.priority = ['auto'],
    d => d.session.account = 1,
    d => d.session.p95 = 1040,
    d => d.timeline.push(null),
    d => d.timeline[0].url = 'https://example.com',
    d => d.timeline[0].loop = 123.12,
    d => d.timeline[0].frames = Infinity,
    d => d.timeline[0].worst = 2500,
    d => d.timeline = Array(61).fill(d.timeline[0]),
    d => d.mode = 'menu',
  ]) {
    const data = exampleReport()
    edit(data)
    assert.equal(validReport(data), false)
  }
  const full = exampleReport()
  full.session.menu = {
    stalls: 126144000, longestFrameMs: 60000, responses: 126144000, slowResponses: 126144000, longestResponseMs: 60000,
  }
  full.timeline = Array(60).fill({
    ms: 60000, frames: 1000, worst: 60000, stalls: 1000, loop: 59999.9, draws: 1000000,
    triangles: 1000000000, width: 32768, height: 32768, effects: 'minimal',
  })
  assert.ok(validReport(full))
  assert.ok(Buffer.byteLength(JSON.stringify(full, null, 2)) <= 24 * 1024)
})
