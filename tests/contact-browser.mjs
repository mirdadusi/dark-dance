// Inspect real camera poses and live transition meshes, retaining the normal
// scene, frustum culling, shaders and character for the gameplay captures.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const capture = !!process.env.VELTHRAIN_CONTACT_CAPTURE
const server = await createServer({
  plugins: [{
    name: 'inspect-contact',
    transform(code, id) {
      if (id.endsWith('/src/render/view.js'))
        return code.replace('const scene = new T.Scene()', 'const scene = new T.Scene(); window.inspectContact = () => ({renderer, scene, camera, T})')
    },
  }],
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error',
})
let browser
try {
  await server.listen()
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  for (const mobile of [true, false]) {
    const errors = []
    const page = await browser.newPage({
      viewport: mobile ? { width: 1097, height: 659 } : { width: 1024, height: 640 },
      deviceScaleFactor: mobile ? 1.75 : 1, hasTouch: mobile, isMobile: mobile,
    })
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
    await page.route('**/walking.html', route => route.fulfill({
      contentType: 'text/html',
      body: '<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}canvas{width:100vw;height:100vh}</style><link rel="icon" href="data:,"><canvas id="realm"></canvas><canvas id="labels" hidden></canvas>',
    }))
    await page.goto(server.resolvedUrls.local[0] + 'walking.html')
    const samples = await page.evaluate(async ({ mobile, capture }) => {
      const { createView, observeImages } = await import('/src/render/view.js')
      const { contactRoute } = await import('/tests/contact-route.js')
      const { createWorld, join, step } = await import('/src/core/sim.js')
      const { actorRadius } = await import('/src/world/land.js')
      const settings = mobile ? {
        mobile, quality: .6, preset: .75, resolution: 100, shadow: 0, adaptive: true,
        characters: 'auto', scenery: 'auto', weather: 'auto', bufferQuality: 2 / 3,
      } : {
        mobile, quality: 2, preset: 2, resolution: 125, shadow: 2048,
        adaptive: false, characters: 'full', scenery: 'full', weather: 'full',
      }
      const world = createWorld()
      world.publicRealm = mobile
      const hero = join(world, 'me', 'Mira')
      const canvas = document.querySelector('#realm')
      const images = observeImages()
      const view = await createView(canvas, document.querySelector('#labels'), settings)
      try {
        await view.prepare(hero, images)
      } finally {
        images.release()
      }
      const { scene, camera, renderer, T } = window.inspectContact()
      const target = new T.WebGLRenderTarget(384, 240)
      const pixels = new Uint8Array(384 * 240 * 4)
      // Draw only the affected transparent meshes from the same camera to
      // measure the obstacle independently of grass, UI and character color.
      function measure(item) {
        const part = new T.Scene()
        part.add(new T.AmbientLight(0xffffff, 3))
        let found = 0
        scene.traverseVisible(mesh => {
          if (!mesh.isMesh || !mesh.material.transparent) return
          if (item.type === 'house') {
            if (!mesh.material.defines?.PLOT_BLEND) return
          } else {
            if (mesh.name !== (item.type === 'fir' ? 'Fir transition' : 'Outcrop transition')) return
            const m = mesh.instanceMatrix.array
            let hit = false
            for (let i = 0; i < mesh.count; i++) {
              if (Math.hypot(m[16*i+12] - item.x, m[16*i+14] - item.z) < .001) hit = true
            }
            if (!hit) return
          }
          found++
          const copy = mesh.clone(false)
          copy.matrixAutoUpdate = false
          copy.matrix.copy(mesh.matrixWorld)
          part.add(copy)
        })
        const previous = renderer.getRenderTarget()
        const color = renderer.getClearColor(new T.Color()), alpha = renderer.getClearAlpha()
        renderer.setRenderTarget(target)
        renderer.setClearColor(0, 0)
        renderer.render(part, camera)
        renderer.readRenderTargetPixels(target, 0, 0, 384, 240, pixels)
        renderer.setRenderTarget(previous)
        renderer.setClearColor(color, alpha)
        let base = 0, faint = 0
        for (let i = 3; i < pixels.length; i += 4) {
          if (pixels[i] >= 100) base++
          if (pixels[i] > 4 && pixels[i] < 100) faint++
        }
        part.children.forEach(m => { if (m.isInstancedMesh) m.dispose() })
        return { found, base, faint, error: renderer.getContext().getError() }
      }
      const rows = []
      const draw = () => view.render(world, 'me', .1, [], null, mobile)
      view.resize()
      for (const item of contactRoute()) {
        const face = item.z - item.r
        Object.assign(hero, { x: item.x, z: face - 1.5 })
        world.time = 35
        view.center()
        view.vista(true, true)
        await view.arrive(world, 'me', mobile)
        for (let i = 0; i < 10; i++) {
          step(world, { me: { z: 1 } }, .05)
          draw()
        }
        const gap = Math.abs(face - hero.z - actorRadius)
        for (const mode of ['shoulder', 'overhead', 'clear']) {
          view.center()
          view.vista(mode !== 'overhead', true)
          if (mode === 'clear') view.orbit(Math.PI, 0)
          for (let i = 0; i < 12; i++) draw()
          const png = capture ? canvas.toDataURL('image/png').split(',')[1] : undefined
          const calls = view.renderInfo.calls
          const inside = item.type === 'house' && Math.abs(camera.position.x - item.x) < item.w / 2 &&
            Math.abs(camera.position.z - item.z) < item.d / 2
          rows.push({ item: item.type, mode, gap, calls, inside, png, ...measure(item) })
        }
      }
      target.dispose()
      return rows
    }, { mobile, capture })
    const type = mobile ? 'low' : 'full'
    for (const row of samples) {
      if (row.png) {
        mkdirSync('test-results', { recursive: true })
        writeFileSync(`test-results/contact-${type}-${row.item}-${row.mode}.png`, Buffer.from(row.png, 'base64'))
        delete row.png
      }
      console.log(type, row.item, row.mode, row.found, row.base, row.faint, row.calls)
    }
    assert.deepEqual(errors, [])
    for (const row of samples) {
      assert.ok(row.gap < .002, JSON.stringify(row))
      assert.equal(row.error, 0)
      if (row.mode === 'clear') {
        assert.equal(row.found, 0, JSON.stringify(row))
      } else {
        assert.ok(row.found && row.base > 20 && row.faint > 20, JSON.stringify(row))
      }
      if (row.item === 'house' && row.mode === 'shoulder') assert.ok(row.inside, JSON.stringify(row))
    }
    await page.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
