import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { skyCycle } from '../src/render/sky-cycle.js'
import { orientKey } from '../src/render/weather.js'
import { reflectionProbe } from '../src/render/probe.js'
import { lightshafts } from '../src/render/lightshafts.js'
import { masonryKit } from '../src/render/world/masonry.js'
import { surfaceCurrent } from '../src/render/world/cascade.js'
import { coastline } from '../src/expeditions/eirn/eirn-sea.js'
import { nightSky } from '../src/expeditions/norrveil/norrveil-sky.js'
import { waterMaterial } from '../src/expeditions/selka/selka-water.js'
import { INTERIORS } from '../src/world/places.js'

test('The key and broad reflection track the same visible body across both horizons', () => {
  const scene = new T.Scene()
  const key = new T.DirectionalLight()
  for (const time of [0, 157.5, 337.5, 493, 697.5]) {
    const light = skyCycle({ time })
    const direction = new T.Vector3(light.x, light.y, light.z)
    for (const target of [
      [0, 0, 0],
      [6200, 14, -278],
    ]) {
      key.target.position.set(...target)
      orientKey(scene, key, light)
      const actual = key.position.clone().sub(key.target.position)
      assert.ok(actual.normalize().distanceTo(direction) < 1e-10)
      const reflected = new T.Vector3(0, 0, -1).applyEuler(scene.environmentRotation)
      assert.ok(reflected.distanceTo(direction.clone().setY(0).normalize()) < 1e-10)
      if (light.y < 0.001) assert.equal(key.intensity, 0)
    }
  }
})

test('Cloud visibility modulates the key once and totality extinguishes it', () => {
  const scene = new T.Scene()
  const key = new T.DirectionalLight()
  const noon = { time: 157.5 }
  const sun = skyCycle(noon)
  orientKey(scene, key, { ...sun, direct: 1 })
  const clear = key.intensity
  assert.ok(clear > 0)
  for (const light of [
    sun,
    skyCycle(noon, { kind: 'storm', intensity: 1 }),
    skyCycle(noon, { eclipse: 1 }),
  ]) {
    orientKey(scene, key, light)
    assert.equal(key.intensity, clear * light.direct)
  }
  assert.equal(key.intensity, 0)
})

test('The prefiltered sky has no sharp second sun and window shafts stay indoors', () => {
  const scene = new T.Scene()
  reflectionProbe(scene, true)
  const half = T.DataUtils.fromHalfFloat
  const pixels = scene.environment.image.data
  let peak = 0
  for (let i = 0; i < pixels.length; i += 4)
    peak = Math.max(peak, half(pixels[i]), half(pixels[i + 1]), half(pixels[i + 2]))
  assert.ok(peak > 1 && peak < 4)
  scene.environment.dispose()
  const shafts = lightshafts(scene)
  const [mesh] = scene.children
  shafts(INTERIORS[0].cx, -4, 40, 0, 2)
  assert.ok(mesh.visible && mesh.geometry.drawRange.count > 0)
  shafts(0, 0, 40, -1, 2)
  assert.equal(mesh.visible, false)
})

const prepare = (material, lib = 'standard') => {
  const shader = { ...T.ShaderLib[lib], uniforms: {} }
  material.onBeforeCompile(shader)
  return shader
}

test('A cutaway lamp and its sprite share the same camera aperture', () => {
  const kit = masonryKit(
    () => null,
    () => new T.Sprite(),
  )
  const b = kit.region(2600, 0)
  b.light(23, 3.13, 21)
  b.footprint(14, 9, 5, 4)
  b.light(14, 3.1, 9)
  const { lamps } = b.finish()
  for (const [i, lamp] of lamps.entries()) {
    const shader = prepare(lamp.glow.material, 'sprite')
    assert.equal(shader.uniforms.hero, kit.focus)
    assert.equal(shader.uniforms.inHouse, kit.inHouse)
    assert.equal(shader.uniforms.plotOpacity.value, i === 0 ? -1 : 1)
    assert.match(shader.vertexShader, /lampAlpha=cover/)
    assert.match(shader.fragmentShader, /diffuseColor.a\*=lampAlpha/)
  }
})

test('The Eirn sea, Vale streams and Selka flood borrow the live sky uniforms', () => {
  const sky = Object.fromEntries(
    ['cloudNoise', 'front', 'drift', 'lightDir', 'direct', 'daylight', 'mist', 'eclipse'].map((name) => [
      name,
      { value: 0 },
    ]),
  )
  const floor = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2))
  floor.geometry.attributes.position.setY(0, -0.8)
  surfaceCurrent(null, { value: 0 }, { value: null }, sky).mesh(floor)
  const coast = new T.Group()
  coastline(coast, () => null, sky)
  const sea = coast.children.find((o) => o.material.transparent)
  const flood = waterMaterial(() => null, sky, { value: 0 }, { value: 0 }, { value: [] })
  for (const material of [sea.material, floor.children[0].material, flood]) {
    const shader = prepare(material)
    assert.equal(shader.uniforms.waterLight, sky.lightDir)
    assert.equal(shader.uniforms.waterDirect, sky.direct)
    assert.equal(shader.uniforms.waterEclipse, sky.eclipse)
    assert.equal(shader.uniforms.front, sky.front)
    assert.equal(shader.uniforms.drift, sky.drift)
    assert.equal(shader.uniforms.cloudNoise, sky.cloudNoise)
    assert.match(shader.fragmentShader, /cloudMass\(ray\)/)
  }
})

test('The Norrveil aurora overlays the sky, while the Black Meridian stays independent', () => {
  const root = new T.Group()
  const clock = { value: 0 }
  const sky = {
    cloudNoise: { value: null },
    daylight: { value: 0 },
    drift: { value: 0 },
    front: { value: new T.Vector4() },
  }
  const restored = nightSky(root, clock, false, sky)
  nightSky(root, clock, true)
  const [aurora, vault] = root.children.map((o) => o.material)
  assert.equal(aurora.blending, T.AdditiveBlending)
  assert.equal(aurora.uniforms.daylight, sky.daylight)
  assert.equal(aurora.uniforms.restored, restored)
  assert.equal(vault.transparent, false)
  assert.ok(!vault.uniforms.daylight)
})
