// Compare the actual WebGL noise sampler with the CPU light probe. The game
// never needs a GPU readback. This page runs without a save or a realm host.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  logLevel: 'error',
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
  const errors = []
  const page = await browser.newPage()
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/light.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'light.html')

  const { samples, frames, transit, tiers, error } = await page.evaluate(async () => {
    const T = await import('/@id/three')
    const { skyCycle } = await import('/src/render/sky-cycle.js')
    const { cloudAlong, cloudGLSL } = await import('/src/render/sky-clouds.js')
    const { panorama } = await import('/src/render/vista.js')
    const renderer = new T.WebGLRenderer()
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(42, 1, 0.1, 150)
    const settings = { mobile: true, quality: 1 }
    const sky = panorama(scene, new T.DirectionalLight(), settings)
    const clear = { kind: 'clear', intensity: 0, flash: 0 }
    const storm = { kind: 'storm', intensity: 1, flash: 0 }

    // Only the diagnostic output differs. Use the same texture, projection,
    // weather and drift uniforms as the game's sky, including its sun ray.
    const probe = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: sky.uniforms,
        vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: `
          uniform sampler2D cloudNoise;
          uniform vec3 lightDir;
          uniform vec4 front;
          ${cloudGLSL}
          void main(){ gl_FragColor = vec4(cloudMass(lightDir), 0., 0., 1.); }
        `,
      }),
    )
    probe.frustumCulled = false
    const pixel = new T.WebGLRenderTarget(1, 1)
    const rgba = new Uint8Array(4)
    function paint(time, air, target, root) {
      scene.fog = new T.Fog(0x324855, 20, 60)
      sky.update(camera, 1, -1, 0, { time }, air)
      renderer.setRenderTarget(target)
      renderer.render(root, camera)
    }
    const samples = []
    // Include both rising and setting directions, moonlight and partial cloud.
    const times = [24, 80, 128, 144, 176, 248, 264, 312, 440, 456, 544, 560, 576, 640]
    // The persistent realm can run for months. GPU precision must survive
    // both long uptimes and a moving texture crossing the repeat seam.
    for (const base of [604800, 2592000, 31536000]) {
      for (let i = 0; i < 64; i++) times.push(base + i * 11.227)
    }
    for (const time of times) {
      for (const air of [clear, storm]) {
        const s = skyCycle({ time }, air)
        paint(time, air, pixel, probe)
        renderer.readRenderTargetPixels(pixel, 0, 0, 1, 1, rgba)
        const cpu = cloudAlong(s.x, s.y, s.z, s.drift, s.cover)
        samples.push({ time, sky: air.kind, cloud: s.cloud, cpu, gpu: rgba[0] / 255 })
      }
    }

    // Keep the camera fixed. Select a break in the clouds on either side of
    // noon. Aim the camera between them and check the full panorama shader.
    const direction = ({ x, y, z }) => new T.Vector3(x, y, z)
    function opening(sign) {
      for (let time = 0; time < 340; time++) {
        const s = skyCycle({ time }, clear)
        const dark = skyCycle({ time }, storm)
        if (s.x * sign > 0.14 && s.x * sign < 0.3 && s.direct > 0.9 && dark.cloud > 0.95)
          return { time, ray: direction(s), direct: s.direct, dim: dark.direct }
      }
      throw new Error('No clear view of the daytime disc')
    }
    const positions = [opening(1), opening(-1)]
    camera.lookAt(positions[0].ray.clone().add(positions[1].ray))
    camera.updateMatrixWorld()
    const size = 257
    const skyTarget = new T.WebGLRenderTarget(size, size)
    const region = new Uint8Array(3 * 3 * 4)
    function brightness(ray) {
      const { x, y } = ray.clone().project(camera)
      const pixel = (v) => Math.floor(((v + 1) * size) / 2)
      renderer.readRenderTargetPixels(skyTarget, pixel(x) - 1, pixel(y) - 1, 3, 3, region)
      let total = 0
      for (let i = 0; i < region.length; i += 4) total += region[i] + region[i + 1] + region[i + 2]
      return total / (9 * 3 * 255)
    }
    const frames = positions.map(({ time, ray, direct, dim }, i) => {
      paint(time, clear, skyTarget, scene)
      const lit = brightness(ray)
      const away = brightness(positions[1 - i].ray)
      paint(time, storm, skyTarget, scene)
      const occluded = brightness(ray)
      paint(time, { ...clear, eclipse: 1 }, skyTarget, scene)
      return { time, lit, away, occluded, direct, dim, eclipse: brightness(ray) }
    })
    // A passing cloud must darken the actual disc even when the weather
    // stays clear. Inspect the densest transit in the same fixed view.
    let transit = { cloud: -1 }
    for (let time = positions[0].time; time < positions[1].time; time++) {
      const s = skyCycle({ time }, clear)
      if (s.cloud > transit.cloud) transit = { time, cloud: s.cloud, direct: s.direct, ray: direction(s) }
    }
    paint(transit.time, clear, skyTarget, scene)
    transit.brightness = brightness(transit.ray)

    // Keep the cloud transit, camera and light fixed across live settings
    // changes. Mobile Low can soften the silver lining, but the cloud must
    // still hide the sun without compiling a second panorama program.
    const readSky = () => {
      const pixels = new Uint8Array(size * size * 4)
      renderer.readRenderTargetPixels(skyTarget, 0, 0, size, size, pixels)
      return pixels
    }
    const reference = readSky()
    const programs = renderer.info.programs.length
    const tiers = [[true, 0.75], [true, 0.6], [false, 0.75], [true, 1]].map(([mobile, quality]) => {
      Object.assign(settings, { mobile, quality })
      paint(transit.time, clear, skyTarget, scene)
      const image = readSky()
      let difference = 0
      for (let i = 0; i < image.length; i++) difference += Math.abs(image[i] - reference[i])
      return {
        mobile, quality, difference: difference / (size * size * 3),
        disc: brightness(transit.ray), extraPrograms: renderer.info.programs.length - programs,
      }
    })
    const error = renderer.getContext().getError()
    pixel.dispose()
    skyTarget.dispose()
    renderer.dispose()
    return { samples, frames, transit, tiers, error }
  })
  assert.deepEqual(errors, [])
  assert.equal(error, 0)
  for (const tier of tiers) {
    assert.equal(tier.extraPrograms, 0)
    if (tier.mobile && tier.quality < 1) {
      assert.ok(tier.difference > 0 && tier.difference < 3, JSON.stringify(tier))
      assert.ok(Math.abs(tier.disc - transit.brightness) < 0.04, JSON.stringify(tier))
    } else assert.equal(tier.difference, 0)
  }
  let worst = 0
  for (const s of samples) {
    assert.ok(Math.abs(s.cpu - s.cloud) < 1e-6, JSON.stringify(s))
    const delta = Math.abs(s.cpu - s.gpu)
    // Allow bilinear filter and 8-bit readback rounding at the soft edge.
    assert.ok(delta < 0.03, JSON.stringify(s))
    worst = Math.max(worst, delta)
  }
  for (const kind of ['clear', 'storm']) {
    assert.ok(
      samples.some((s) => s.sky === kind && s.cpu > 0.2 && s.cpu < 0.8),
      'Missing partial cloud sample in ' + kind,
    )
  }
  assert.ok(transit.direct < 0.25, JSON.stringify(transit))
  for (const f of frames) {
    assert.ok(f.dim < f.direct * 0.2, JSON.stringify(f))
    assert.ok(f.lit > f.away + 0.25, JSON.stringify(f))
    assert.ok(f.lit > f.occluded + 0.4, JSON.stringify(f))
    assert.ok(f.lit > f.eclipse + 0.45, JSON.stringify(f))
    assert.ok(f.lit > transit.brightness + 0.15, JSON.stringify(transit))
  }
  console.log(
    'Sky motion, cloud transit, storm and eclipse passed.',
    samples.length,
    'rays, max CPU/GPU cloud error',
    worst.toFixed(4),
    '· direct disc brightness',
    frames[0].lit.toFixed(3),
    '→',
    transit.brightness.toFixed(3),
    '→',
    frames[1].lit.toFixed(3),
  )
} finally {
  await browser?.close()
  await server.close()
}
