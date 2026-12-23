import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adaptiveGraphics, mobileDevice, renderScale, nativeBridge } from '../src/client/mobile-runtime.js'

test('dynamic detail reacts to sustained slowdowns, handles backgrounding and respects the selected ceiling', () => {
  const governor = adaptiveGraphics()
  let next = governor.reset(1.25)
  function run(seconds, fps) {
    for (let frame = 0; frame < seconds * fps; frame++) next = governor.sample(1 / fps) ?? next
    return next
  }
  assert.equal(run(3, 24), 1.25)
  governor.sample(8)
  assert.equal(run(2, 20), 1.25)
  assert.equal(run(2, 20), 1)
  assert.equal(run(6, 22), 0.75)
  assert.equal(run(8, 60), 0.75)
  assert.equal(run(5, 60), 1)
  assert.equal(run(30, 60), 1.25)
  assert.equal(run(50, 20), 0.6)
  next = governor.reset(0.75)
  assert.equal(run(22, 120), 0.75)
})
test('very slow frames can still trigger relief on Low, but isolated pauses do not', () => {
  const g = adaptiveGraphics()
  g.reset(0.75)
  for (const delta of [0.8, 0.7, 0, 0.8, 1 / 60, 0.7, 0.8, 30, 0.8, 0.7])
    assert.equal(g.sample(delta), undefined)
  assert.equal(g.sample(0.8), 0.6)
  for (let i = 0; i < 10; i++) assert.equal(g.sample(0.8), undefined)
  assert.ok(renderScale(0.6, 1280, 800, 1.5, true) ** 2 * 1280 * 800 <= 340001)
})
test('high-density tablet render targets fit the mobile budget in both orientations', () => {
  for (const [w, h] of [
    [1366, 1024],
    [1024, 1366],
  ]) {
    const dpr = renderScale(2, w, h, 3, true)
    assert.ok(dpr * w * dpr * h <= 3000001)
    assert.equal(renderScale(2, w, h, 3, false), 2)
  }
  assert.equal(renderScale(0.75, 375, 700, 3, true), 0.75)
})
test('native bridge joins late, rejects malformed settings and filters other mages and bursts', () => {
  const log = [],
    applied = []
  const win = new EventTarget()
  Object.assign(win, { navigator: { userAgent: 'Test VelthrainAndroid/0.31.0' }, document: { hidden: false } })
  const bridge = nativeBridge(win, (d) => applied.push(d))
  assert.equal(bridge.settings(), false)
  win.VelthrainNative = (x) => log.push(x)
  bridge.settings()
  bridge.save({ quality: 1, volume: 0.45, name: 'Private' })
  const notify = (detail) => win.dispatchEvent(new CustomEvent('dd-native-settings', { detail }))
  const values = { quality: 1, volume: 0.2, haptics: true }
  notify({ ...values, quality: 4 })
  notify({ ...values, volume: NaN })
  notify(values)
  assert.deepEqual(applied, [values])
  const feedback = (time, ...events) => bridge.feedback(events, 'me', time)
  const hit = { type: 'hit', source: 'me', id: 'wraith' }
  const cast = { type: 'cast', id: 'me' }
  const hurt = { type: 'hit', id: 'me' }
  feedback(100, { type: 'cast', id: 'other' }, { type: 'hit', source: 'other', id: 'wraith' })
  feedback(110, hit, hit)
  feedback(180, hit)
  feedback(250, cast, hit)
  feedback(400, hurt, cast)
  feedback(405, hit, { type: 'level', id: 'me' })
  win.document.hidden = true
  feedback(700, cast)
  win.document.hidden = false
  notify({ ...values, haptics: false })
  feedback(900, hurt)
  assert.deepEqual(log, ['settings', 'prefs:1:0.45', 'hit', 'cast', 'hurt', 'level'])
  const web = {
    navigator: { userAgent: 'Macintosh', maxTouchPoints: 5 },
    matchMedia: () => ({ matches: false }),
  }
  assert.deepEqual(mobileDevice({ navigator: { userAgent: 'VelthrainAndroid/0.10.1' } }), {
    native: false,
    mobile: true,
  })
  assert.deepEqual(mobileDevice(web), { native: false, mobile: true })
  assert.equal(nativeBridge(web, () => {}).settings(), false)
})
