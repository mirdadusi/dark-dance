import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { weatherEffects, precipitation } from '../src/render/world/squall.js'
import { atmosphere } from '../src/render/weather.js'
import { panorama } from '../src/render/vista.js'
import { climate, weatherAmount } from '../src/world/climate.js'
import { MIRETH } from '../src/expeditions/mireth/mireth-plan.js'
import { INTERIORS } from '../src/world/places.js'

function viewport(t) {
  const ctx = {
    fillRect() {},
    stroke() {},
    createRadialGradient: () => ({ addColorStop() {} }),
  }
  Object.assign(globalThis, {
    innerHeight: 659,
    devicePixelRatio: 1.75,
    document: { createElement: () => ({ getContext: () => ctx }) },
    Path2D: class {
      moveTo() {}
      lineTo() {}
    },
  })
  t.after(() => {
    for (const name of ['innerHeight', 'devicePixelRatio', 'document', 'Path2D']) delete globalThis[name]
  })
}

test('one seeded field carries rain and snow through both roads without doubling the instance budget', t => {
  viewport(t)
  const scene = new T.Scene()
  const paint = precipitation(scene)
  const [field] = scene.children
  const { drop } = field.geometry.attributes
  const { snow, force, strength } = field.material.uniforms
  for (const point of [{ x: -59, z: -98 }, { x: 6, z: -134 }, { x: 6, z: -98 }]) {
    for (const [time, wet, capacity] of [[103, 'rain', 4000], [166, 'storm', 5200]]) {
      const { x, z } = point
      const air = climate({ time }, point)
      assert.equal(weatherAmount(air, wet), .5)
      assert.equal(weatherAmount(air, 'snow'), .5)
      for (const weather of ['full', 'light', 'minimal', 'full']) {
        const tier = weatherEffects({ weather })
        paint(x, z, time, 0, air, 1, tier)
        assert.equal(scene.children.length, 1)
        assert.equal(field.geometry.attributes.drop, drop)
        assert.equal(field.geometry.instanceCount, Math.floor(tier.density * (capacity + 4370) * .5))
        assert.equal(field.visible, weather !== 'minimal')
        if (!field.visible) continue
        assert.ok(snow.value > .4 && snow.value < .6)
        assert.equal(force.value, Number(wet === 'storm'))
        assert.ok(strength.value > .9)
      }
    }
  }
})

test('storm tiers resize one fixed drop field, including manual overrides and a return to Auto', (t) => {
  viewport(t)
  const scene = new T.Scene()
  const emit = precipitation(scene)
  const [flakes] = scene.children
  const seeds = flakes.geometry.attributes.drop
  assert.ok(seeds)
  const storm = Object.freeze({ kind: 'storm', intensity: 1, flash: 1 })
  for (const [mobile, quality, weather, count] of [
    [true, 0.75, 'auto', 780],
    [true, 0.6, 'auto', 0],
    [true, 0.6, 'full', 5200],
    [false, 0.75, 'auto', 2028],
    [true, 1, 'auto', 3692],
    [false, 2, 'light', 780],
    [false, 2, 'minimal', 0],
    [false, 2, 'auto', 5200],
  ]) {
    emit(0, 0, 1, 0, storm, quality, weatherEffects({ mobile, quality, weather }))
    assert.equal(flakes.geometry.instanceCount, count)
    assert.equal(flakes.visible, count > 0)
    assert.equal(flakes.geometry.attributes.drop, seeds)
  }
})

test('live weather controls scale light, sky and dust together while retaining cloud cover and Mireth warnings', (t) => {
  viewport(t)
  const scene = new T.Scene()
  scene.background = new T.Color()
  const key = new T.DirectionalLight()
  const sky = new T.HemisphereLight()
  const dust = new T.Points()
  const camera = new T.PerspectiveCamera()
  const settings = { mobile: true, quality: 0.75 }
  const draw = atmosphere(scene, key, sky, dust, settings)
  const { update, uniforms } = panorama(scene, key, settings)
  function paint(weather, flash, x = 0, time = 166) {
    settings.weather = weather
    scene.fog = new T.Fog(0x445566, 10, 35)
    const world = Object.freeze({ time })
    const air = Object.freeze({ ...climate(world, { x, z: 0 }), flash })
    draw(x, 0, time, world, 0, settings.quality, 0, air)
    update(camera, 0, -1, time, world, air)
    return {
      ambient: sky.intensity,
      environment: scene.environmentIntensity,
      electric: uniforms.electric.value.x,
      singleProbe: uniforms.singleCloudProbe.value,
      lighting: [key.intensity, uniforms.direct.value, uniforms.front.value.x, scene.fog.far],
      air,
    }
  }
  const calm = paint('full', 0)
  const full = paint('full', 1)
  assert.equal(full.electric, 1)
  assert.equal(full.singleProbe, false)
  assert.equal(dust.geometry.drawRange.count, 480)
  const light = paint('auto', 1)
  assert.equal(light.electric, 0.2)
  assert.equal(light.singleProbe, true)
  assert.equal(dust.geometry.drawRange.count, 144)
  assert.ok(light.ambient < full.ambient && light.ambient > calm.ambient)
  const minimal = paint('minimal', 1)
  assert.equal(minimal.electric, 0)
  assert.equal(minimal.ambient, calm.ambient)
  assert.equal(minimal.environment, calm.environment)
  assert.deepEqual(minimal.lighting, full.lighting)
  assert.deepEqual(light.lighting, full.lighting)
  assert.equal(dust.visible, false)
  assert.equal(dust.geometry.drawRange.count, 0)
  assert.equal(scene.children.some((o) => o.isSprite && o.visible), false)
  assert.ok(paint('minimal', 0, MIRETH, 99).air.warning)
  assert.equal(dust.visible, true)
  assert.equal(dust.geometry.drawRange.count, 480)
  assert.deepEqual(paint('full', 1), full)
})

test('one fog tint serves the bank, switching off unused wisps leaves no stale layers on return', t => {
  viewport(t)
  const scene = new T.Scene()
  scene.background = new T.Color()
  scene.fog = new T.Fog(0x445566, 10, 35)
  const settings = { mobile: true, quality: 0.75, weather: 'full' }
  const draw = atmosphere(scene, new T.DirectionalLight(), new T.HemisphereLight(), new T.Points(), settings)
  const wisps = scene.children.filter(o => o.isSprite)
  const count = t.mock.method(T.Color.prototype, 'lerp')
  const paint = (weather, time, x = 0) => {
    settings.weather = weather
    const world = { time }
    count.mock.resetCalls()
    draw(x, 0, time, world, 0, settings.quality, 0, climate(world, { x, z: 0 }))
    return count.mock.callCount()
  }
  const state = (bank = wisps) => bank.filter(o => o.visible).map(o =>
    [o.position.toArray(), o.material.color.toArray(), o.material.opacity])
  const full = paint('full', 0)
  const start = state()
  const light = state(wisps.slice(0, 5))
  assert.ok(light.length > 0 && start.length > light.length)
  assert.equal(paint('light', 0), full)
  assert.deepEqual(state(), light)
  assert.ok(paint('minimal', 0) < full)
  assert.deepEqual(state(), [])
  const writes = wisps.map(o => t.mock.method(o.position, 'set'))
  paint('full', 5, INTERIORS[0].cx)
  assert.deepEqual(state(), [])
  assert.ok(writes.every(fn => fn.mock.callCount() === 0))
  paint('full', 8, INTERIORS[2].cx)
  assert.ok(state().length > 1)
  paint('full', 0)
  assert.deepEqual(state(), start)
})
