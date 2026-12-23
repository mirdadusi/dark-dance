import { createWorld, join as addMage } from '../src/core/sim.js'
import { BUILDINGS } from '../src/world/houses.js'
import { DUNGEONS } from '../src/world/places.js'
import { chromium, webkit } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync, existsSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const data = mkdtempSync(join(tmpdir(), 'velthrain-frames-'))
const port = 5041
const server = spawn(process.execPath, ['server.js'], {
  env: {
    ...process.env,
    PORT: String(port),
    HOST: '127.0.0.1',
    VELTHRAIN_DATA_DIR: data,
    VELTHRAIN_HOST_KEY: '',
    VELTHRAIN_PUBLIC_URL: '',
    VELTHRAIN_TRUST_PROXY: '0',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  await once(server.stdout, 'data')
  const isWebKit = !!process.env.WEBKIT_BIN
  browser = isWebKit
    ? await webkit.launch({ executablePath: process.env.WEBKIT_BIN })
    : await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const device = process.argv[2] || 'mac'
  const [width, height, deviceScaleFactor] = {
    mac: [1440, 900, 2],
    tablet: [1194, 834, 2],
    landscape: [1280, 800, 1.5],
    phone: [390, 844, 3],
  }[device]
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor,
    hasTouch: device !== 'mac',
    isMobile: device !== 'mac',
  })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  // The loopback shell is real. Only its socket is replaced, to replay
  // exactly the same hard cuts while retaining the same renderer and caches.
  const w = createWorld()
  const p = addMage(w, 'test', 'Rowan')
  let socket
  await page.routeWebSocket('**/party*', (ws) => {
    socket = ws
    ws.onMessage(() => {
      if (!w.online) {
        w.online = 1
        ws.send(JSON.stringify({ type: 'welcome', code: 'ashen-vale', id: p.id, world: w }))
      }
    })
  })
  await page.addInitScript((quality) => {
    if (quality) localStorage.setItem('dd.settings', JSON.stringify({ quality, adaptive: false }))
    window.samples = []
    let last = 0
    function tick(now) {
      if (last) samples.push(now - last)
      last = now
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, Number(process.env.FIXED_QUALITY))
  await page.goto('http://127.0.0.1:' + port + '/')
  await page.waitForSelector('.census.ready')
  await page.fill('#accountName', 'Rowan')
  const pw = randomBytes(16).toString('hex')
  await page.fill('#pass', pw)
  await page.fill('#passAgain', pw)
  await page.check('#conduct')
  const started = Date.now()
  await page.click('#accountForm button')
  await page.waitForSelector('#heroName:has-text("Rowan")')
  console.log('First HUD', Date.now() - started)
  await page.waitForTimeout(1400)
  const [cathedral, observatory] = BUILDINGS
  const stops = [
    ['Rookhaven', -29, 9],
    ['Cathedral door', cathedral.x, cathedral.z],
    ['Cathedral', cathedral.cx, cathedral.entryZ],
    ['Rookhaven return', cathedral.x, cathedral.z],
    ['Alderwick', 74, 24],
    ['Observatory', observatory.cx, observatory.entryZ],
    ['Crypt door', DUNGEONS[0].x, DUNGEONS[0].z],
    ['Crypt', DUNGEONS[0].cx, 18],
    ['Embervault', DUNGEONS[1].cx, 18],
    ['Sanctuary', 0, 0],
  ]
  const rounds = Number(process.env.ROUNDS) || 2
  for (let round = 1; round <= rounds; round++) {
    for (const [name, x, z] of stops) {
      await page.evaluate(() => (samples.length = 0))
      Object.assign(p, { x, z })
      w.time += 1
      socket.send(JSON.stringify({ type: 'state', world: w, events: [] }))
      await page.waitForTimeout(1150)
      const result = await page.evaluate(() => ({
        samples: samples.slice(),
        zone: document.querySelector('#zone').textContent,
      }))
      assert.ok(result.samples.length > 3, name)
      const slow = result.samples.filter((t) => t > 50.5)
      console.log(
        JSON.stringify({
          round,
          name,
          zone: result.zone,
          peak: Math.round(Math.max(...result.samples)),
          stalls: slow.length,
          over: Math.round(slow.reduce((sum, t) => sum + t - 50, 0)),
        }),
      )
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  if (server.exitCode === null) {
    const exited = once(server, 'exit')
    server.kill()
    await exited
  }
  rmSync(data, { recursive: true, force: true })
}
