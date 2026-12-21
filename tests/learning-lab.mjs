import { createServer } from 'vite'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'

// Ephemeral development server. No WebSocket game host or player files.
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1250, height: 910 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto(server.resolvedUrls.local[0] + 'tools/learning-lab.html')
  await page.waitForSelector('canvas')
  const text = (id) => page.locator('#' + id).innerText()
  const finish = () => page.waitForFunction(() => document.querySelector('#play').textContent === 'Run again')
  const health = await text('hp')
  await page.click('#tick')
  assert.equal(await text('time'), '70.05 s')
  await page.click('#play')
  await finish()
  assert.notEqual(await text('hp'), health)
  await page.click('#reset')
  await page.locator('#yaw').press('ArrowRight')
  assert.equal(await text('angle'), '15°')
  await page.click('#safe')
  await finish()
  assert.match(await text('status'), /Sheltered/)
  assert.equal(await text('hp'), health)
  await page.setViewportSize({ width: 390, height: 844 })
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  assert.deepEqual(errors, [])
  console.log('Passed single step, orbit, storm impact, safe path and phone layout.')
} finally {
  await browser?.close()
  await server.close()
}
