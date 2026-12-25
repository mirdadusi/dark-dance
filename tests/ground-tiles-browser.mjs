// Damage two compact images, then observe the actual Three loading boundary.
// Use a private loopback Vite session without creating an account.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  for (const canResize of [true, false]) {
    const page = await browser.newPage()
    try {
      const requests = []
      const errors = []
      page.on('pageerror', e => errors.push(e.message))
      await page.route('**/tiles.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
      await page.route('**/assets/*', route => {
        const { pathname, search } = new URL(route.request().url())
        const file = pathname.split('/').pop()
        requests.push({ file, search })
        if (file === 'forest_ground_04_diff_512.webp')
          return route.fulfill({ contentType: 'image/webp', body: 'damaged file' })
        if (file === 'rock_wall_08_nor_gl_512.webp')
          return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>' })
        return route.continue()
      })
      await page.goto(server.resolvedUrls.local[0] + 'tiles.html')
      const result = await page.evaluate(async canResize => {
        await import('/@vite/env')
        const { startGround, surface, warmGround } = await import('/src/render/realm.js')
        const { observeImages } = await import('/src/render/view.js')
        const { textureJobs } = await import('/src/render/loading.js')
        if (!canResize) window.createImageBitmap = undefined
        const batch = observeImages()
        startGround({ mobile: true, quality: .75 })
        const tile = surface('forest_ground_04')
        warmGround({ initTexture() {} })
        await batch.settled()
        batch.release()
        const before = [], after = []
        const jobs = textureJobs({
          initTexture(map) { after.push([map.image.width, map.flipY, map.anisotropy]) },
        }, true)
        warmGround({ initTexture(map) {
          before.push(map.image.width)
          jobs.initTexture(map)
        } })
        await jobs.drain()
        return { before, after, same: tile === surface('forest_ground_04') }
      }, canResize)
      assert.deepEqual(errors, [])
      assert.ok(result.same)
      assert.equal(result.before.length, 8)
      assert.equal(result.before.filter(width => width === 1024).length, canResize ? 2 : 8)
      assert.deepEqual(result.after, Array(8).fill(canResize ? [512, false, 1] : [1024, true, 4]))
      assert.equal(requests.length, canResize ? 10 : 8)
      assert.equal(new Set(requests.map(r => r.file)).size, requests.length)
      assert.equal(requests.filter(r => r.file.endsWith('.webp')).length, canResize ? 8 : 0)
      for (const { search } of requests) assert.match(search, /^\?tile=[\w-]{43}$/)
      console.log(canResize ? 'Recovered both rejected images before upload' : 'Retained original maps without bitmap support')
    } finally { await page.close() }
  }
} finally {
  await browser?.close()
  await server.close()
}
