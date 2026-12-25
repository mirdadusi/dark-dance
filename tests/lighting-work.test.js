import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { MathUtils } from 'three'
import { patina } from '../src/render/patina.js'
import { skyCycle } from '../src/render/sky-cycle.js'
import { shadowClock } from '../src/render/frame-budget.js'
import { climate } from '../src/world/climate.js'
import { LETHRA } from '../src/expeditions/lethra/lethra-plan.js'

test('the 0.34.4 cloud map stays byte-identical with a shared interpolation table', t => {
  const smooth = MathUtils.smoothstep
  let samples = 0
  MathUtils.smoothstep = (x, a, b) => {
    samples++
    return smooth(x, a, b)
  }
  t.after(() => { MathUtils.smoothstep = smooth })
  const texture = patina()
  assert.equal(patina(), texture)
  const { data, width, height } = texture.image
  assert.deepEqual([width, height], [256, 256])
  assert.equal(createHash('sha256').update(data).digest('hex'),
    '8723010a68673897f183f56be30b39cb5f7526345e014dc2d067e5ceb524e8fb')
  assert.ok(samples <= 64, samples + ' interpolation weights')
})

test('full-rate and balanced shadows keep the first frame, cuts and the first sliver of light', () => {
  for (const full of [true, false]) {
    const draw = shadowClock()
    assert.ok(draw(0, false, full, 0))
    assert.equal(draw(.2, false, full, 0), false)
    assert.ok(draw(.21, true, full, 0))
    assert.ok(draw(.215, false, full, 1e-8))
    assert.equal(draw(.22, false, full, 1e-8), full)
    assert.ok(draw(.25, false, full, 1e-8))
  }
})

test('the outdoor clock skips only unlit frames across a full day and four Stillglass eclipses', () => {
  for (const x of [0, LETHRA]) {
    const draw = shadowClock()
    const p = { x, z: 0 }
    let skipped = 0
    for (let frame = 0; frame < 60 * 720; frame++) {
      const world = { time: frame / 60 }
      const { direct } = skyCycle(world, climate(world, p))
      const refresh = draw(world.time, frame === 0, true, direct)
      assert.equal(refresh, direct > 0)
      if (!refresh) skipped++
    }
    assert.ok(skipped >= (x === LETHRA ? 7200 : 570))
  }
})
