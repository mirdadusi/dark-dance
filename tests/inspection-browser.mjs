// Render only the cropped robe in its own WebGL context, like the mirror
// when the full figure has been rendered only by the world camera.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  plugins: [{
    name: 'inspection-replay',
    resolveId(id) { if (id === '/fixture.js') return id },
    load(id) { if (id === '/fixture.js') return "export * from 'three'" },
  }],
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error',
})
let browser
try {
  await server.listen()
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
  await page.route('**/inspect.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(server.resolvedUrls.local[0] + 'inspect.html')
  const results = await page.evaluate(async () => {
    const T = await import('/fixture.js')
    const { prepareActor } = await import('/src/render/actors/actors.js')
    const { finishNow } = await import('/src/render/slices.js')
    const { inspectionGeometry } = await import('/src/render/inspection.js')
    const results = []
    for (const reduced of [true, false]) {
      const renderer = new T.WebGLRenderer()
      renderer.setSize(128, 128)
      const gl = renderer.getContext()
      // Count only allocations issued after context creation. Hold no
      // buffer references so this test cannot keep the geometry alive.
      let buffers = 0, arrays = 0
      for (const [name, count] of [
        ['createBuffer', () => buffers++], ['deleteBuffer', () => buffers--],
        ['createVertexArray', () => arrays++], ['deleteVertexArray', () => arrays--],
      ]) {
        const original = gl[name].bind(gl)
        gl[name] = (...args) => { count(); return original(...args) }
      }
      const camera = new T.OrthographicCamera(-1, 1, 2, 0, .1, 8)
      camera.position.z = 3
      const scene = new T.Scene()
      const surface = new T.MeshBasicMaterial()
      const actor = finishNow(prepareActor('mage', { reduced }))
      const [body] = actor.root.children
      let views = 0, retired = 0, activeBuffers = 0, retiredBytes = 0
      const counted = new WeakSet()
      for (let i = 0; i < 48; i++) {
        const pose = { weapon: i % 8, armor: 1 + Math.floor(i % 24 / 8), portrait: !reduced }
        actor.animate(i, 1 / 30, pose)
        const robe = body.geometry
        const close = inspectionGeometry(robe, i % 2 ? 'face' : 'armor')
        if (close === robe || robe.drawRange.count !== Infinity) throw Error('Invalid mirror crop')
        if (!counted.has(robe)) {
          counted.add(robe)
          views++
          const attributes = [...Object.values(robe.attributes), robe.index]
          const n = attributes.length
          const size = attributes.reduce((sum, a) => sum + a.array.byteLength, 0)
          activeBuffers += n
          robe.addEventListener('dispose', () => { retired++; activeBuffers -= n; retiredBytes += size })
        }
        // Isolate independent binding state from the portrait's other draws.
        const mesh = new T.Mesh(close, surface)
        mesh.frustumCulled = false
        scene.add(mesh)
        renderer.render(scene, camera)
        scene.remove(mesh)
        if (renderer.info.render.triangles !== close.drawRange.count / 3) throw Error('Incomplete outfit')
        if (i % 24 === 23) results.push({
          reduced, views, retired, retiredBytes, activeBuffers, buffers, arrays,
          geometries: renderer.info.memory.geometries,
        })
      }
      if (gl.isContextLost() || gl.getError()) throw Error('Inspection WebGL error')
      actor.dispose()
      surface.dispose()
      renderer.dispose()
    }
    return results
  })
  console.table(results)
  assert.deepEqual(errors, [])
  for (const sample of results) {
    assert.ok(sample.retired > 0 && sample.retired < sample.views)
    assert.equal(sample.geometries, sample.views - sample.retired)
    assert.equal(sample.buffers, sample.activeBuffers)
    assert.equal(sample.arrays, sample.geometries)
  }
} finally {
  await browser?.close()
  await server.close()
}
