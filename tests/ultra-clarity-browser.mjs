// Fixed Sanctuary view for comparing production art across revisions.
// Pass a checkout path as the first argument and set ULTRA_CAPTURE to
// a short label to retain full-size PNGs under test-results/.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const root = resolve(process.argv[2] || '.')
const label = process.env.ULTRA_CAPTURE
const sweep = process.env.CLARITY_SWEEP === '1'
if (label) {
  assert.match(label, /^[a-z0-9-]+$/)
  mkdirSync('test-results', { recursive: true })
}
const server = await createServer({
  root,
  // New meshes also consume random values to create UUIDs. Hold the
  // idle phase fixed across revisions so we compare the same cloth folds.
  plugins: [{
    name: 'fixed-actor-phase',
    transform(code, id) {
      if (!id.endsWith('/src/render/actors/actors.js')) return
      const phase = 'const phase = Math.random() * tau'
      assert.ok(code.includes(phase), 'Update the phase fixture alongside the actor builder')
      return code.replace(phase, 'const phase = 0.45 * tau')
    },
  }],
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  logLevel: 'error',
})
let browser
try {
  await server.listen()
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  for (const kind of (sweep ? ['desktop', 'touch', 'compact'] : ['desktop', 'touch'])) {
    const mobile = kind !== 'desktop'
    const compact = kind === 'compact'
    const page = await browser.newPage({
      viewport: compact ? { width: 1097, height: 659 } : { width: 960, height: 540 }, deviceScaleFactor: compact ? 1.75 : 2, isMobile: mobile, hasTouch: mobile,
    })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
    await page.route('**/ultra.html', route => route.fulfill({
      contentType: 'text/html',
      body: '<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;overflow:hidden}canvas{width:100vw;height:100vh}</style><link rel="icon" href="data:,"><canvas id="realm"></canvas><canvas id="labels" hidden></canvas>',
    }))
    await page.goto(server.resolvedUrls.local[0] + 'ultra.html')
    const result = await page.evaluate(async ({ mobile, capture, compact, sweep }) => {
      let seed = 937
      Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
      const { createView, observeImages } = await import('/src/render/view.js')
      const { createActor } = await import('/src/render/actors/actors.js')
      const { createWorld, join } = await import('/src/core/sim.js')
      const settings = { mobile, quality: 2, preset: 2, resolution: 125, shadow: 2048,
        adaptive: false, characters: 'full', scenery: 'full', weather: 'full' }
      if (compact) Object.assign(settings, {
        quality: .6, preset: .75, resolution: 100, shadow: 0, adaptive: true,
        characters: 'auto', scenery: 'auto', weather: 'auto', bufferQuality: 2 / 3,
      })
      const world = createWorld()
      world.time = 35
      const hero = join(world, 'me', 'Rune')
      const canvas = document.querySelector('#realm')
      const images = observeImages()
      const view = await createView(canvas, document.querySelector('#labels'), settings)
      try {
        seed = 937
        await view.prepare(hero, images)
      } finally {
        images.release()
      }
      const gl = canvas.getContext('webgl2')
      const sample = createActor('mage')
      const proto = Object.getPrototypeOf(sample.root.getObjectByName('mageHead'))
      const original = proto.onBeforeRender
      let heroTriangles, shadowSize, environment, crossing, orbit = false
      proto.onBeforeRender = function (renderer, scene, ...args) {
        if (this.name === 'mageHead') {
          if (orbit) scene.traverseVisible(node => {
            if (node.material?.defines?.PLOT_BLEND) crossing = true
          })
          heroTriangles = (this.geometry.index.count + this.parent.geometry.index.count) / 3
          shadowSize = scene.children.find(o => o.isDirectionalLight)?.shadow.map?.width
          environment = !!scene.environment
        }
        original.call(this, renderer, scene, ...args)
      }
      try {
        view.resize()
        view.vista(true, true)
        seed = 937
        await view.arrive(world, 'me', false)
        // Let the lens settle. Pin the simulation and use identical animation deltas.
        for (let i = 0; i < 18; i++) view.render(world, 'me', 0.125, [])
        const { width, height } = canvas
        const pixels = new Uint8Array(width * height * 4)
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
        const light = i => (pixels[i] * 54 + pixels[i + 1] * 183 + pixels[i + 2] * 19) / 256
        // Scene and cloak measurements use the same pixel rectangles and
        // brightness units in each capture. Edge is the mean absolute
        // brightness change to the right and above each sample.
        function patch(x0, y0, x1, y1) {
          let brightness = 0, edge = 0, dark = 0, count = 0
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
            const i = ((height - 1 - y) * width + x) * 4
            const l = light(i)
            if (l < 5) dark++
            brightness += l
            edge += Math.abs(l - light(i + 4)) + Math.abs(l - light(i + 4 * width))
            count++
          }
          return { dark, brightness: +(brightness / count).toFixed(3), edge: +(edge / (2 * count)).toFixed(3) }
        }
        // The near rim of the right Sanctuary brazier stays beside the
        // player. Fragments discarded here turn the fire behind it into
        // isolated bright points even in a completely static view.
        let pinholes = 0
        if (!compact) for (let y = 681; y < 703; y++) for (let x = 1365; x < 1430; x++) {
          const i = ((height - 1 - y) * width + x) * 4
          const neighbour = Math.max(light(i - 4), light(i + 4), light(i - 4 * width), light(i + 4 * width))
          if (light(i) - neighbour > 50) pinholes++
        }
        const metrics = {
          width, height, heroTriangles, pinholes, shadowSize, environment,
          msaa: gl.getContextAttributes().antialias,
          floatSupport: !!gl.getExtension('EXT_color_buffer_float'), error: gl.getError(),
          calls: view.renderInfo.calls, triangles: view.renderInfo.triangles,
          scene: patch(0, 1, width - 1, height),
          mage: compact ? patch(240, 182, 350, 334) : patch(700, 555, 840, 797),
          sky: compact ? patch(330, 4, 540, 100) : patch(850, 10, 1450, 300),
          png: capture ? canvas.toDataURL('image/png').split(',')[1] : undefined,
        }
        if (sweep) {
          const { clock } = await import('/src/core/almanac.js')
          const { climate } = await import('/src/world/climate.js')
          metrics.phases = []
          for (const hour of [8, 10, 12, 14, 18, 20, 22, 1, 4, 6]) {
            world.time = ((hour + 24 - 6.75) % 24) * 30
            for (let i = 0; i < 3; i++) view.render(world, 'me', 0.125, [])
            gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
            let isolated = 0
            for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
              const i = (y * width + x) * 4
              if (light(i) < 4 && light(i - 4) > 24 && light(i + 4) > 24 &&
                  light(i - width * 4) > 24 && light(i + width * 4) > 24) isolated++
            }
            // The starter wraith's back is in shade, just above the barrels.
            // Exclude the brazier and check for crushed blacks on compact tablets.
            if (compact && hour === 14) metrics.wraith = patch(480, 187, 517, 245)
            metrics.phases.push([clock(world).label, climate(world, hero).kind, isolated, gl.getError()])
          }
          // Inspect the live draw list at ten-degree intervals in Rookhaven,
          // then go through the cathedral door and repeat inside the nave.
          const { BUILDINGS } = await import('/src/world/houses.js')
          metrics.routes = []
          orbit = true
          for (const [location, x, z] of [
            ['street', -29.8, 2.4], ['door', -40, 4.35], ['nave', BUILDINGS[0].cx, 0],
          ]) {
            Object.assign(hero, { x, z })
            view.center()
            view.vista(true, true)
            await view.arrive(world, 'me', false)
            for (let i = 0; i < 20; i++) view.render(world, 'me', .125, [])
            let mage = 0, blends = 0, errors = 0
            for (let i = 0; i < 36; i++) {
              view.orbit(Math.PI / 18, 0)
              heroTriangles = 0
              crossing = false
              view.render(world, 'me', .125, [])
              if (heroTriangles) mage++
              if (crossing) blends++
              if (gl.getError()) errors++
            }
            metrics.routes.push({ location, mage, blends, errors })
          }
        }
        return metrics
      } finally {
        proto.onBeforeRender = original
        sample.dispose()
        view.clearActors()
      }
    }, { mobile, capture: !!label, compact, sweep })
    const { png, ...metrics } = result
    console.log(JSON.stringify({ kind, ...metrics }))
    if (png) writeFileSync('test-results/ultra-' + label + '-' + kind + '.png', Buffer.from(png, 'base64'))
    assert.deepEqual(errors, [])
    if (sweep) {
      assert.equal(result.phases.length, 10)
      for (const { location, mage, blends, errors } of result.routes) {
        assert.equal(errors, 0, location)
        assert.equal(mage, 36, location)
        if (location === 'nave') assert.equal(blends, 0)
        else assert.ok(blends > 0 && blends < 36, location)
      }
      for (const [time, weather, isolated, error] of result.phases) {
        assert.equal(error, 0)
        assert.ok(isolated < 10, kind + ' ' + time + ' ' + weather + ' isolated black pixels ' + isolated)
      }
    }
    if (compact) {
      assert.deepEqual([result.width, result.height], [731, 439])
      assert.ok(result.wraith.dark < 430, 'backlit wraith loses its cloth and trim')
      assert.ok(!result.msaa && !result.shadowSize)
      assert.equal(result.error, 0)
      await page.close()
      continue
    }
    assert.deepEqual([result.width, result.height, result.shadowSize], [1920, 1080, 2048])
    assert.equal(result.error, 0)
    assert.ok(result.msaa)
    if (result.floatSupport) assert.ok(result.environment)
    assert.ok(result.heroTriangles >= 50000, 'Ultra must use the complete starter outfit')
    assert.equal(result.sky.dark, 0, 'black pixels in the unobstructed daytime sky')
    assert.ok(result.pinholes < 5, 'stippled brazier rim beside the mage')
    assert.ok(result.mage.brightness > 8 && result.mage.edge > 6)
    await page.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
