import test from 'node:test'
import assert from 'node:assert/strict'
import { adaptiveBuffer, reducedActors, compactActors, sceneryQuality, weatherQuality } from '../src/render/frame-budget.js'
import { graphicsPreferences } from '../src/client/graphics-settings.js'
import { frameReport } from '../src/client/frame-report.js'
import { adaptiveGraphics, renderScale } from '../src/client/mobile-runtime.js'

const mobile = { mobile: true, preset: .75, quality: .75, adaptive: true }
test('Low weather saves work before sacrificing the image, without affecting desktop defaults', () => {
  const values = { ...mobile }
  for (const [quality, weather, compact] of [[1,'full',false],[.75,'light',false],[.6,'minimal',true]]) {
    values.quality = quality
    assert.equal(weatherQuality(values), weather)
    assert.equal(compactActors(values), compact)
    assert.equal(sceneryQuality(values), quality)
    const pc = { ...values, mobile: false }
    assert.equal(weatherQuality(pc),'full')
    assert.ok(sceneryQuality(pc) >= 1)
    assert.equal(compactActors(pc),false)
  }
  assert.equal(weatherQuality({}), 'full')
})

test('Model, scenery and weather preferences are independent and tolerate old or malformed storage', () => {
  const defaults = { scenery:'auto', weather:'auto', characters:'auto', priority:'auto' }
  assert.deepEqual(graphicsPreferences({ quality:.75, scenery:'constructor', priority:'__proto__', weather:'rain' }),defaults)
  assert.deepEqual(graphicsPreferences({ weather:['full'], characters:2, priority:null }),defaults)
  const prefs = graphicsPreferences({ scenery:'light', characters:'full', weather:'minimal', priority:'sharp' })
  assert.equal(prefs.priority, 'sharp')
  const s = { ...mobile, ...prefs, quality: .6 }
  assert.equal(sceneryQuality(s), .6)
  assert.equal(compactActors(s), false)
  assert.equal(weatherQuality(s), 'minimal')
  Object.assign(s, { scenery:'full', characters:'light', weather:'full' })
  assert.equal(sceneryQuality(s), 1)
  assert.equal(compactActors(s), true)
  assert.equal(weatherQuality(s), 'full')
})

test('At 15 fps the tablet reduces complexity first, retains sharpness at 30 Hz and has a lower fallback', () => {
  const s = { ...mobile }
  const governor = adaptiveGraphics(), pixels = adaptiveBuffer()
  governor.reset(s.preset)
  const width = () => Math.floor(1097 * renderScale(pixels.quality(s),1097,659,1.75,true))
  function tick(fps) {
    const next = governor.sample(1/fps)
    if (next != null) {
      pixels.reset()
      s.quality = next
    } else pixels.sample(1/fps,s)
  }
  for (let i=0; i<60; i++) tick(15)
  assert.equal(s.quality,.6)
  assert.equal(width(),822)
  assert.equal(weatherQuality(s),'minimal')
  assert.equal(compactActors(s),true)
  pixels.sample(0,s)
  for (let i=0; i<240; i++) tick(30)
  assert.equal(width(),822)
  for (let i=0; i<70; i++) tick(15)
  assert.equal(width(),658)
  s.priority = 'sharp'
  assert.equal(width(),822)
  s.priority = 'speed'
  assert.equal(width(),658)
  s.priority = 'auto'
  for (let i=0; i<420; i++) tick(50)
  assert.equal(width(),822)
  s.adaptive = false
  assert.equal(pixels.quality(s),s.quality)
})

test('Recent rendering counters retain only 60 submitted frames and clear on a new session', () => {
  const report = frameReport()
  assert.equal(report.work(),undefined)
  report.submitted(500,{ calls:900, triangles:900000 })
  for(let i=0;i<60;i++) report.submitted(i%2 ? 10 : 9,{ calls:80, triangles:161500 })
  assert.deepEqual(report.work(),{ ms:9.5,calls:80,triangles:162 })
  report.reset()
  assert.equal(report.work(),undefined)
})

test('Automatic tablet rendering recovers in steps without toggling after a brief gain', () => {
  const gfx = { ...mobile, priority: 'auto', quality: .6 }
  const pixels = adaptiveBuffer()
  const run = (fps, seconds) => {
    for (let i = 0; i < fps * seconds; i++) pixels.sample(1 / fps, gfx)
    return pixels.quality(gfx)
  }
  assert.equal(run(16, 3), .6)
  assert.equal(run(25, 2), .6)
  assert.equal(run(21, 3), .6)
  assert.equal(run(26, 6), 2 / 3)
  assert.equal(run(21, 8), 2 / 3)
  assert.equal(run(40, 6), .75)
  assert.equal(run(23, 3), 2 / 3)
  assert.equal(run(16, 4), .6)
  pixels.reset()
  assert.equal(pixels.quality(gfx), .75)
})

test('fixed Ultra and explicit Full survive poor frames on both mobile and desktop', () => {
  for (const mobile of [true, false]) {
    const gfx = { mobile, adaptive: false, preset: 2, quality: 2, characters: 'full', scenery: 'full', weather: 'full' }
    const pixels = adaptiveBuffer()
    for (let i = 0; i < 180; ++i) assert.equal(pixels.sample(.1, gfx), false)
    assert.equal(pixels.quality(gfx), 2)
    assert.equal(sceneryQuality(gfx), 2)
    assert.equal(weatherQuality(gfx), 'full')
    assert.equal(reducedActors(gfx), false)
    assert.equal(compactActors(gfx), false)
    gfx.quality = .6
    gfx.adaptive = true
    gfx.priority = 'sharp'
    assert.equal(pixels.quality(gfx), 2)
    assert.equal(reducedActors(gfx), false)
    gfx.characters = 'auto'
    assert.equal(reducedActors(gfx), mobile)
  }
})
