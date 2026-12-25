// Compare rendered pixels at fixed quality across shadow-only setting changes.
import { strict as assert } from 'node:assert'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const fixture = {
  name: 'shadow-test',
  resolveId(id) { if (id === '/fixture.js') return id },
  load(id) {
    if (id === '/fixture.js') return "export * from 'three'; export * from '/src/render/shadow-target.js'"
  },
}
const server = await createServer({
  plugins: [fixture], server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error',
})
let browser
try {
  await server.listen()
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const page = await browser.newPage()
  const errors = []
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
  await page.route('**/shadow.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(server.resolvedUrls.local[0] + 'shadow.html')
  const result = await page.evaluate(async () => {
    const T = await import('/fixture.js')
    const renderer = new T.WebGLRenderer()
    const size = 256
    renderer.setSize(size, size)
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    const gl = renderer.getContext()
    const scene = new T.Scene()
    const eye = new T.OrthographicCamera(-3, 3, 3, -3, .1, 50)
    eye.position.set(0, 7, 0)
    eye.up.set(0, 0, -1)
    eye.lookAt(0, 0, 0)
    const sun = new T.DirectionalLight(0xffffff, 3)
    sun.position.set(5, 6, 2)
    sun.shadow.normalBias = .02
    const surface = new T.MeshLambertMaterial()
    const floor = new T.Mesh(new T.PlaneGeometry(8, 8), surface)
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    const tower = new T.Mesh(new T.BoxGeometry(1, 2, 1), surface)
    tower.position.y = 1
    tower.castShadow = true
    scene.add(sun, floor, tower)
    const samples = []
    for (const side of [0, 1024, 0, 2048, 1024]) {
      T.configureShadows(renderer, sun, side)
      T.ensureShadowTarget(renderer, sun)
      renderer.render(scene, eye)
      const pixels = new Uint8Array(size * size * 4)
      gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      if (gl.getError() || gl.isContextLost()) throw Error('Shadow transition failed')
      const dark = pixels.reduce((n, value, i) => n + (i % 4 === 0 && value < 100), 0)
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', pixels)).toBase64()
      samples.push({ side, hash, dark })
    }
    return samples
  })
  assert.deepEqual(errors, [])
  const [unlit, small, disabled, large, restored] = result
  assert.deepEqual(disabled, unlit)
  assert.deepEqual(restored, small)
  for (const cast of [small, large]) assert.ok(cast.dark > unlit.dark + 1000)
  console.log('Shadow side and shaded pixels', result.map(({ side, dark }) => [side, dark]))
} finally {
  await browser?.close()
  await server.close()
}
