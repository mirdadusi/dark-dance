import { CAVES } from '../src/world/caverns.js'
// Isolate the renderer from save data and public accounts, then sample the
// actual WebGL framebuffer at fixed points on the simulation clock.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'

const errors = []
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  logLevel: 'error',
})
const browser = process.env.WEBKIT_BIN
  ? await webkit.launch({ executablePath: process.env.WEBKIT_BIN })
  : await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
async function check(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 800 },
    isMobile: touch,
    hasTouch: touch,
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.route('**/preview.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<meta name="viewport" content="width=device-width, initial-scale=1"><canvas id="world"></canvas><canvas id="labels" hidden></canvas>',
    }),
  )
  const port = server.httpServer.address().port
  await page.goto('http://127.0.0.1:' + port + '/preview.html')
  await page.evaluate(async () => {
    const { createView } = await import('/src/render/view.js')
    const { createWorld, join } = await import('/src/core/sim.js')
    const { climate } = await import('/src/world/climate.js')
    const canvas = document.querySelector('#world')
    const settings = { quality: 1.25 }
    const view = await createView(canvas, document.querySelector('#labels'), settings)
    const gl = canvas.getContext('webgl2')
    const instances = []
    const draw = gl.drawElementsInstanced
    gl.drawElementsInstanced = function (mode, count, type, offset, total) {
      if (count === 6 && total > 3000) instances.push(total)
      return draw.apply(this, arguments)
    }
    const w = createWorld()
    const p = join(w, 'me', 'Mara', { level: 13 })
    window.paint = ([time, x = 0, z = 0, quality = 1.25, overhead = false, dt = .03], settle = 0) => {
      if (settings.quality !== quality) {
        settings.quality = quality
        view.resize()
      }
      view.vista(!overhead, true)
      w.time = time
      Object.assign(p, { x, z })
      const air = climate(w, p)
      for (let i = 0; i < settle; i++) view.render(w, 'me', .03, [], undefined)
      instances.length = 0
      view.render(w, 'me', dt, [], undefined)
      const [width, height] = [gl.drawingBufferWidth, gl.drawingBufferHeight]
      const pixels = new Uint8Array(width * height * 4)
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      const rgb = [0, 0, 0]
      let n = 0
      for (let i = 0; i < pixels.length; i += 4 * 63) {
        n++
        for (let j = 0; j < 3; j++) rgb[j] += pixels[i + j]
      }
      return { rgb: rgb.map((k) => k / n), kind: air.kind, error: gl.getError(), instances: [...instances] }
    }
    window.paint([0])
  })
  await page.waitForLoadState('networkidle')
  const paint = async (args, expected) => {
    const { rgb, kind, error } = await page.evaluate((a) => window.paint(a), args)
    assert.equal(error, 0)
    assert.equal(kind, expected)
    assert.ok(Math.max(...rgb) > 10 && Math.min(...rgb) < 220, 'blank image ' + rgb)
    return rgb
  }
  await paint([0], 'fog')
  await paint([35], 'clear')
  const rain = await paint([103], 'rain')
  const storm = await paint([151], 'storm')
  const bolt = await paint([166.04], 'storm')
  assert.ok(bolt[2] > storm[2], 'lightning must illuminate the scene')
  const blood = await paint([452], 'blood')
  assert.ok(blood[0] > blood[2] && blood[0] / blood[2] > rain[0] / rain[2])
  const snow = await paint([105, -59, -138], 'snow')
  assert.ok(snow[2] > snow[0])
  // Hold time, view and the animation clock steady across a two-centimetre step.
  const [south, north] = await page.evaluate(() => {
    window.paint([103, -59, -98], 19)
    return [-97.99, -98.01].map(z => window.paint([103, -59, z, 1.25, false, 0]))
  })
  const delta = Math.max(...south.rgb.map((v, i) => Math.abs(v - north.rgb[i])))
  console.log('Snow line', { draws: south.instances.length, instances: south.instances, delta })
  assert.equal(south.kind, 'rain')
  assert.equal(north.kind, 'snow')
  for (const frame of [south, north]) {
    assert.equal(frame.error, 0)
    assert.deepEqual(frame.instances, [4185])
  }
  assert.ok(delta < 2, 'The scenery jumped when the weather label changed')
  await paint([166, CAVES[0].cx, 17], 'storm')
  await paint([103, 0, 0, 1, true], 'rain')
  await paint([452, 0, 0, 0.75], 'blood')
  await paint([35, 26, -139, 2], 'clear')
  await page.close()
  assert.deepEqual(errors, [])
  console.log(
    touch ? 'Touch' : 'Desktop',
    'weather, blood moon, lightning, cave and graphics switches passed.',
  )
}
try {
  await server.listen()
  await check(false)
  await check(true)
} finally {
  await browser.close()
  await server.close()
}
