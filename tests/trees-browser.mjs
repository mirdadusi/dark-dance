// Render a real Vale fir in isolation so other scenery cannot mask a shader
// problem. Exercise the same instanced trunk and needles that gameplay draws.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
  const errors = []
  const page = await browser.newPage({ hasTouch: true })
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.route('**/trees.html', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">',
  }))
  await page.goto(server.resolvedUrls.local[0] + 'trees.html')
  const result = await page.evaluate(async () => {
    const { createWilds } = await import('/src/render/world/wilds.js')
    const { grove } = await import('/src/world/grove.js')
    const { terrainHeight } = await import('/src/world/land.js')
    const T = await import('/node_modules/three/build/three.module.js')
    const tree = grove(0, 0).trees.find(t => t.kind >= 2)
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(54, 1, 0.1, 90)
    const update = createWilds(scene, camera, () => null, { mobile: true, quality: 0.75 })
    const renderer = new T.WebGLRenderer({ alpha: true })
    renderer.setSize(256, 256)
    scene.add(new T.AmbientLight(0xffffff, 3))
    const { x, z } = tree
    const y = terrainHeight(x, z)
    camera.position.set(x, y + 1.65, z + 6)
    camera.lookAt(x, y + 2.4, z)
    camera.updateMatrixWorld()
    for (let frame = 0; frame < 60; frame++) update(x, z - 4, frame / 30)
    const parts = []
    const coverage = []
    const matrix = new T.Matrix4()
    for (const mesh of scene.children) {
      if (!mesh.isInstancedMesh) continue
      mesh.visible = false
      if (!['Fir', 'Needles'].includes(mesh.name)) continue
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        if (Math.hypot(matrix.elements[12] - x, matrix.elements[14] - z) > 0.001) continue
        coverage.push(mesh.geometry.attributes.instanceCover.array[i])
        mesh.visible = true
        mesh.setMatrixAt(0, matrix)
        mesh.instanceMatrix.needsUpdate = true
        mesh.count = 1
        parts.push(mesh)
        break
      }
    }
    const pixels = new Uint8Array(256 * 256 * 4)
    const gl = renderer.getContext()
    const counts = [0, 128, 255].map(value => {
      for (const mesh of parts) {
        const cover = mesh.geometry.attributes.instanceCover
        cover.array[0] = value
        cover.needsUpdate = true
      }
      renderer.render(scene, camera)
      gl.readPixels(0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      let count = 0
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) count++
      return count
    })
    return { coverage, counts, draws: renderer.info.render.calls }
  })
  assert.deepEqual(errors, [])
  assert.deepEqual(result.coverage, [0, 0])
  assert.equal(result.draws, 2)
  const [cleared, partial, solid] = result.counts
  assert.equal(cleared, 0)
  assert.ok(solid > 500 && partial > solid * 0.44 && partial < solid * 0.56, JSON.stringify(result))
  console.log('Vale fir in Low', result)
} finally {
  await browser?.close()
  await server.close()
}
