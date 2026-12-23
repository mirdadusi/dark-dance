// Isolate the actual monster materials from trees, rain, terrain and postprocessing.
// The contact sheet compares compact mobile geometry (left) to Ultra (right).
import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const errors = []
  const page = await browser.newPage()
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.route('**/monsters.html', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,"><body style="margin:0">',
  }))
  await page.goto(server.resolvedUrls.local[0] + 'monsters.html')
  const rows = await page.evaluate(async () => {
    const { cueFor, monster, monsterLooks } = await import('/tests/monster-render-cases.js')
    const { reflectionProbe } = await import('/src/render/probe.js')
    const { prepareVisages } = await import('/src/render/actors/visages.js')
    const T = await import('/node_modules/three/build/three.module.js')
    const looks = [...monsterLooks()]
    const size = 160, cols = 6, pitch = size + 22
    const sheet = document.createElement('canvas')
    document.body.append(sheet)
    sheet.width = cols * size * 2
    sheet.height = Math.ceil(looks.length / cols) * pitch
    const ctx = sheet.getContext('2d')
    ctx.fillStyle = '#364047'
    ctx.fillRect(0, 0, sheet.width, sheet.height)
    ctx.font = '14px sans-serif'
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(42, 1, 0.1, 40)
    const sun = new T.DirectionalLight(0xfff1de, 2.4)
    sun.position.set(1.2, 1, 2)
    scene.add(sun, new T.HemisphereLight(0xbdddee, 0x918479, 1.65))
    const pixels = new Uint8Array(size * size * 4)
    const results = []
    await prepareVisages()
    for (const compact of [true, false]) {
      const renderer = new T.WebGLRenderer({ alpha: true, antialias: !compact })
      renderer.setSize(size, size)
      const gl = renderer.getContext()
      if (!compact && gl.getExtension('EXT_color_buffer_float')) reflectionProbe(scene, false)
      let seed = 937
      Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
      for (const [i, look] of looks.entries()) {
        const actor = monster(look, { mobile: compact, quality: compact ? 0.6 : 2, characters: 'auto' })
        const cue = cueFor(look)
        scene.add(actor.root)
        const height = look.kind === 'warden' ? 5.85 : look.kind === 'wraith' ? 3.2 : 2.85
        camera.position.set(0.30 * height, 0.55 * height, 1.42 * height)
        camera.lookAt(0, height * 0.425, 0)
        let ink = 0, isolated = 0
        for (const cast of [0, 0.4]) {
          let opaque = 0
          for (let frame = 0; frame < 10; frame++) {
            actor.animate((frame + (cast ? 10 : 0)) / 30, 1 / 30, { ...cue, alert: true, cast })
          }
          renderer.render(scene, camera)
          gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
          for (let p = 0; p < pixels.length; p += 4) {
            if (pixels[p + 3] < 250) continue
            opaque++
            const pixel = p / 4
            if (pixel % size === 0 || pixel % size === size - 1) continue
            if (Math.max(pixels[p], pixels[p + 1], pixels[p + 2]) > 3) continue
            // A black speck surrounded on four sides by lit opaque material.
            if ([-4, 4, -4 * size, 4 * size].every(d => pixels[p + d + 3] > 249 &&
              Math.max(pixels[p + d], pixels[p + d + 1], pixels[p + d + 2]) > 24)) isolated++
          }
          if (opaque < 200) throw Error(look.label + ' missing body at cast ' + cast)
          ink += opaque
        }
        const x = i % cols * size * 2, y = Math.floor(i / cols) * pitch
        ctx.drawImage(renderer.domElement, x + (compact ? 0 : size), y)
        if (!compact) {
          ctx.fillStyle = '#f1ead5'
          ctx.fillText(look.label, x + 8, y + size + 14, size * 2 - 12)
        }
        results.push({ label: look.label, compact, ink, isolated, error: gl.getError() })
        scene.remove(actor.root)
        actor.dispose()
      }
      scene.environment?.dispose()
      renderer.dispose()
    }
    return results
  })
  mkdirSync('test-results', { recursive: true })
  await page.locator('canvas').screenshot({ path: 'test-results/monster-render.png' })
  assert.deepEqual(errors, [])
  assert.deepEqual(rows.filter(r => r.error), [])
  assert.deepEqual(rows.filter(r => r.isolated), [])
  console.log(rows.length + ' tier samples, ' + rows.length * 2 + ' rendered poses. Opaque samples ' +
    rows.reduce((sum, r) => sum + r.ink, 0) + ', no isolated black pixels.')
} finally {
  await browser?.close()
  await server.close()
}
