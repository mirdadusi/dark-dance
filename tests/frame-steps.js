import assert from 'node:assert/strict'
import { Box3, Group, PerspectiveCamera, Vector3 } from 'three'
import { actorVisibility } from '../src/render/actor-visibility.js'
import { buildingFrustum } from '../src/render/world/visibility.js'
import { cacheableAsset } from '../src/server/static-site.js'
import { wheelZoom } from '../src/client/controls.js'
import { frameReport } from '../src/client/frame-report.js'
import { localProfile } from '../src/client/local-profile.js'
import { present } from '../src/render/presentation.js'
import { adaptiveBuffer, lightingChanged, shadowClock } from '../src/render/frame-budget.js'
import { adaptiveGraphics, renderScale } from '../src/client/mobile-runtime.js'
export const frameSteps = {
  'a tablet displaying Balanced with shadows'(c) {
    c.balanced = { quality: 1, shadows: true }
  },
  'the player chooses Low and then changes resolution alone'(c) {
    const low = { quality: .75, shadows: false }
    c.requests = [lightingChanged(c.balanced.quality, c.balanced.shadows, low.quality, low.shadows),
      lightingChanged(low.quality, low.shadows, low.quality, low.shadows)]
  },
  'prepare the new lighting once without repeating work for a pixel change'(c) {
    assert.deepEqual(c.requests, [true, false])
  },
  'a solid house between the camera and a street performer'(c) {
    c.camera = new PerspectiveCamera(65, 1, 0.25, 100)
    c.camera.position.y = 2
    c.camera.updateMatrixWorld()
    c.opacity = new Float32Array([0, 1])
    c.view = actorVisibility(c.opacity)
    const house = new Group()
    new Group().add(house)
    c.view.block(house, 1, 0, 2, -7, 7, 7, 4)
    c.performer = new Vector3(0, 1, -18)
  },
  'the wall fades and the camera turns away under a moving light'(c) {
    const draw = (shadow) => {
      c.view.update(c.camera, true, shadow)
      return c.view.draw(c.performer, 3.2)
    }
    const hidden = draw()
    c.opacity[1] = 0.99
    const revealed = draw()
    c.camera.rotation.y = Math.PI
    c.camera.updateMatrixWorld()
    c.draws = [hidden, revealed, draw(), draw({ intersectsSphere: () => true })]
  },
  'skip only the fully concealed or offscreen rig and keep its shadow when needed'(c) {
    assert.deepEqual(c.draws, [false, true, false, true])
  },
  'the moon and the player look in different directions'(c) {
    c.sample = buildingFrustum(new PerspectiveCamera(60, 1, .2, 60), { quality: 2, shadow: 2048 })
    c.moon = { intersectsBox: box => box.min.x > 10 }
  },
  'the city checks masonry against both views'(c) {
    const view = c.sample(c.moon)
    c.boxes = [0, 20, -20].map(x =>
      view.intersectsBox(new Box3(new Vector3(x, 0, -6), new Vector3(x + 1, 1, -5))))
    c.fallback = c.sample(null)
  },
  'include each visible or shadow casting section and keep all sections if the shadow view is missing'(c) {
    assert.deepEqual(c.boxes, [true, true, false])
    assert.equal(c.fallback, null)
  },
  'a rare hitch interrupts a hundred intervals with the same graphics settings'(c) {
    let t = 0
    for (let i = 0; i <= 100; i++) {
      if (i) t += i === 55 ? 315 : 16
      const sample = c.profile.frame(t, t)
      c.clock = t + 1
      sample.scene()
      c.clock += 2
      sample.actors()
      c.clock += 3
      sample.effects()
      c.clock += 1
      sample.transforms()
      c.clock += 2
      sample.beginDraw(null)
      c.clock += 4
      sample.endDraw({ render: { calls: 120, triangles: 360000 }, memory: { textures: 35, geometries: 82 } })
      sample.finish(c.clock + 1)
    }
  },
  'distinguish the longest interval from p99 and measure each scene stage without counting a draw twice'(c) {
    const p = c.profile.read()
    assert.deepEqual([p.frame.count, p.frame.p99, p.frame.max, p.hitches250], [100, 16, 315, 1])
    assert.deepEqual([p.world.mean, p.actors.mean, p.effects.mean, p.transforms.mean], [2, 3, 1, 2])
    assert.deepEqual([p.client.mean, p.scene.mean, p.draw.mean], [2, 8, 4])
    assert.deepEqual(p.resources, { calls: 120, triangles: 360000, textures: 35, geometries: 82 })
    assert.equal(p.gpu, null)
  },
  'a player starts the local profiler'(c) {
    c.profile = localProfile(() => c.clock)
    c.profile.start()
  },
  'a slow frame and world updates straddle a long menu visit'(c) {
    for (const t of [0, 20, 320, 30320, 30340]) {
      if (t === 30320) c.profile.pause()
      c.profile.received(t)
      const sample = c.profile.frame(t, t)
      c.clock = t + 2
      sample.scene()
      c.clock = t + 7
      sample.beginDraw(null)
      c.clock = t + 15
      sample.endDraw()
      sample.finish(t + 16)
    }
  },
  'the local breakdown excludes the menu and separates client work from scene preparation and drawing'(c) {
    const p = c.profile.read()
    assert.equal(p.elapsedMs, 340)
    assert.equal(p.hitches250, 1)
    assert.equal(p.client.mean, 3)
    assert.equal(p.scene.mean, 5)
    assert.equal(p.draw.mean, 8)
    assert.equal(p.updates.p95, 300)
    assert.equal(p.jitterMs, 280)
    assert.equal(p.gpu, null)
  },
  'a tablet using automatic detail at its lowest scene tier'(c) {
    c.gfx = { mobile: true, adaptive: true, quality: 0.6, preset: 0.75, priority: 'auto' }
    c.buffer = adaptiveBuffer()
  },
  'it holds 23 frames per second for six seconds'({ buffer, gfx }) {
    for (let i = 0; i < 138; i++) buffer.sample(1 / 23, gfx)
  },
  'keep an intermediate resolution with the emergency scale reserved for heavier load'({ buffer, gfx }) {
    const width = () => Math.floor(1097 * renderScale(buffer.quality(gfx), 1097, 659, 1.75, true))
    assert.equal(width(), 731)
    for (let i = 0; i < 60; i++) buffer.sample(1 / 15, gfx)
    assert.equal(width(), 658)
  },
  'an isolated pause and a sustained slowdown interrupt steady 30 Hz play'(c) {
    const { buffer, gfx } = c
    c.scales = []
    function frame(delta) {
      if (buffer.sample(delta, gfx)) c.scales.push(buffer.quality(gfx))
    }
    for (let i = 0; i < 180; i++) frame(i === 30 ? .8 : 1 / 30)
    c.beforeFight = c.scales.length
    for (let i = 0; i < 90; i++) frame(1 / 15)
    c.afterFight = c.scales.length
    for (let i = 0; i < 600; i++) frame(1 / 30)
  },
  'only sustained pressure softens the image and the Low pixel budget returns in steps'(c) {
    assert.equal(c.beforeFight, 0)
    assert.equal(c.scales[c.afterFight - 1], .6)
    assert.deepEqual(c.scales.slice(c.afterFight), [2 / 3, .75])
  },
  'a returning player behind the shared proxy'(c) {
    c.paths = [
      '/assets/view-Ea84WU90.js',
      '/assets/elf-graphite.webp',
      '/assets/view-Ea84WU90.js?invite=1',
      '/realm-status',
      '/index.html',
    ]
  },
  'the server checks each small response for reuse'(c) {
    c.flags = c.paths.map((path) => cacheableAsset(path, 1024))
  },
  'only the named build chunk can enter the local bundle cache'(c) {
    assert.deepEqual(c.flags, [true, false, false, false, false])
    assert.equal(cacheableAsset(c.paths[0], 1048577), false)
  },
  'a wheel notch and a series of smaller trackpad movements'(c) {
    c.a = { deltaMode: 1, deltaY: 3 }
    c.b = { deltaMode: 0, deltaY: 2 }
  },
  'both inputs cover the same distance'(c) {
    c.d = [wheelZoom(c.a), 48 * wheelZoom(c.b)]
  },
  'both zoom by the same amount without a large jump'(c) {
    assert.ok(Math.abs(c.d[0] - c.d[1]) < 1e-8)
    assert.ok(wheelZoom({ deltaY: 3000 }) <= 0.15)
  },
  'one uneven second of play'(c) {
    c.report = frameReport()
    for (let i = 0; i <= 45; i++) c.report.sample(i * 20, true)
    c.report.sample(1000, true)
  },
  'the player spends a minute in a menu'(c) {
    c.report.sample(1005, false)
    c.report.sample(61000, true)
  },
  'the last game frame is still the slowest sample'(c) {
    assert.deepEqual(c.report.read(), { fps: 46, worst: 100 })
    c.report.reset()
    assert.equal(c.report.read(), null)
  },
  'a mage moving east at six metres per second'(c) {
    c.from = Object.freeze({ x: 0, z: 0 })
    c.track = present({}, c.from, 0, 1 / 60)
  },
  'the browser draws a 20 Hz walk at three refresh rates'(c) {
    c.speeds = []
    for (const fps of [30, 60, 120]) {
      const track = present({}, c.from, 0, 1 / fps)
      for (let i = 1; i <= fps * 3; i++) {
        const time = Math.floor((i * 20) / fps) / 20
        const x = track.x
        present(track, Object.freeze({ x: 6 * time, z: 0 }), time, 1 / fps)
        assert.ok(track.x <= 6 * time && track.x >= x)
        if (i > fps) c.speeds.push([fps, (track.x - x) * fps])
      }
    }
  },
  'each steady stride follows the server without extrapolating'(c) {
    for (const [fps, speed] of c.speeds) assert.ok(Math.abs(speed - 6) < 0.01, fps + ' Hz, ' + speed)
  },
  'a transfer moves the mage across the world'(c) {
    present(c.track, { x: 9000, z: 720 }, 0.05, 1 / 60)
  },
  'the very next frame uses the new location without crossing intervening land'(c) {
    assert.equal(c.track.x, 9000)
    assert.equal(c.track.z, 720)
  },
  'High graphics and automatic resolution'(c) {
    c.g = adaptiveGraphics()
    c.quality = c.g.reset(1.25)
  },
  'rendering continues at 35 frames per second for four seconds'(c) {
    for (let f = 0; f < 140; f++) c.quality = c.g.sample(1 / 35) ?? c.quality
  },
  'reduce the load while keeping the selected ceiling'(c) {
    assert.equal(c.quality, 1)
    for (let f = 0; f < 1800; f++) c.quality = c.g.sample(1 / 60) ?? c.quality
    assert.equal(c.quality, 1.25)
  },
  'a high density phone, iPad and desktop display'(c) {
    c.devices = [
      [844, 390, true],
      [1366, 1024, true],
      [3840, 2160, false],
    ]
  },
  'the display turns from landscape to portrait'(c) {
    c.areas = c.devices.map(([w, h, m]) => [
      w * h * renderScale(1.25, w, h, 3, m) ** 2,
      w * h * renderScale(1.25, h, w, 3, m) ** 2,
    ])
  },
  'each orientation has the same bounded game pixel count'(c) {
    for (const [a, b] of c.areas) {
      assert.equal(a, b)
      assert.ok(a <= 3_400_001)
    }
  },
  'a balanced renderer with a moving sky'(c) {
    c.draw = shadowClock()
  },
  'one second passes at sixty frames per second'(c) {
    c.passes = Array.from({ length: 60 }, (_, i) => c.draw(i / 60, i === 0)).filter(Boolean).length
  },
  'thirty shadow passes suffice and a jump refreshes immediately'(c) {
    assert.equal(c.passes, 30)
    assert.ok(c.draw(0.99, true))
  },
  'a freshly loaded view with no direct light'(c) {
    c.draw = shadowClock()
    c.passes = [c.draw(0, true, false, 0)]
  },
  'totality continues across a camera cut and daylight begins to return'(c) {
    c.passes.push(c.draw(.05, false, false, 0), c.draw(.10, true, false, 0),
      c.draw(.11, false, false, 0), c.draw(.12, false, false, .0001))
  },
  'draw depth only at entry and the cut until the first lit frame refreshes it'(c) {
    assert.deepEqual(c.passes, [true, false, true, false, true])
  },
}
