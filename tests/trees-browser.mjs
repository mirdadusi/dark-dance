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
        const fade = mesh.children[0]
        const cover = mesh.geometry.attributes.instanceCover
        cover.array[0] = fade && value < 255 ? 0 : value
        cover.needsUpdate = true
        if (fade) {
          fade.visible = value === 128
          fade.count = fade.visible ? 1 : 0
          mesh.getMatrixAt(0, matrix)
          fade.setMatrixAt(0, matrix)
          fade.instanceMatrix.needsUpdate = true
          const alpha = fade.geometry.attributes.instanceCover
          alpha.array[0] = value
          alpha.needsUpdate = true
        }
      }
      renderer.render(scene, camera)
      gl.readPixels(0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      let count = 0, mixed = 0, holes = 0
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i]) count++
        if (pixels[i] > 0 && pixels[i] < 255) mixed++
        const x = (i >> 2) % 256
        if (!pixels[i] && x > 0 && x < 255 && pixels[i-4] && pixels[i+4] &&
            pixels[i-1024] && pixels[i+1024]) holes++
      }
      return { count, mixed, holes, draws: renderer.info.render.calls }
    })
    // Sweep an actual merged wall past the lens. With a clear framebuffer
    // we can distinguish real alpha from a pattern of discarded pixels.
    const { masonryKit } = await import('/src/render/world/masonry.js')
    const kit = masonryKit(() => null, () => null)
    const town = kit.region(0, 0)
    town.footprint(1.165, 4, 2, 1)
    town.box('stone', 0x9ca8bc, 1.165, 1.5, 4, 2, 3, 1)
    const room = kit.region(0, 0, true)
    room.box('stone', 0x9ca8bc, 0, 2.5, 4, 6, 5, 1)
    const wall = town.finish().group, hall = room.finish().group
    scene.clear()
    scene.add(new T.AmbientLight(0xffffff, 3), wall, hall)
    kit.focus.value.set(0, 1.08, 0)
    function look(x, inside, y) {
      camera.position.set(x, y, 8)
      camera.lookAt(kit.focus.value)
      camera.updateMatrixWorld()
      kit.inHouse.value = Number(inside)
      wall.visible = !inside
      hall.visible = inside
      kit.sightline(camera.position)
      renderer.render(scene, camera)
      gl.readPixels(0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      let holes = 0, mixed = 0, solid = 0
      for (let i = 3; i < pixels.length; i += 4) {
        const col = (i >> 2) % 256
        if (pixels[i] === 255) solid++
        else if (pixels[i]) mixed++
        else if (col && col !== 255 && pixels[i-4] && pixels[i+4] && pixels[i-1024] && pixels[i+1024]) holes++
      }
      return { holes, mixed, solid, calls: renderer.info.render.calls, error: gl.getError() }
    }
    const street = [0.8, .14, 0, -.14, -.8].map(x => look(x, false, 1.6))
    const inside = [[0, 1.6], [1, 6.7], [-2, 10]].map(([x, y]) => look(x, true, y))
    return { coverage, counts, street, inside }
  })
  assert.deepEqual(errors, [])
  assert.deepEqual(result.coverage, [0, 0])
  const [cleared, partial, solid] = result.counts
  assert.equal(cleared.count, 0)
  assert.equal(solid.draws, 2)
  assert.ok(solid.count > 500 && partial.count > solid.count * .98, JSON.stringify(result))
  assert.ok(partial.mixed > .8 * solid.count)
  assert.ok(partial.holes <= solid.holes + 4)
  console.log('Vale fir, facade and interior in Low', result)
  for (const sample of [...result.street, ...result.inside]) {
    assert.equal(sample.error, 0)
    assert.equal(sample.holes, 0)
  }
  assert.equal(result.street[0].solid + result.street[0].mixed, 0)
  assert.ok(result.street[4].solid > 10000)
  for (const sample of result.street.slice(1, 4)) assert.ok(sample.mixed > 10000)
  assert.deepEqual(result.street.map(s => s.calls), [1, 2, 2, 2, 1])
  assert.ok(result.inside.some(s => s.solid > 2000))
} finally {
  await browser?.close()
  await server.close()
}
