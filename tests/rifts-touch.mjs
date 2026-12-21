// The later gates are level-locked. Start each route with a prepared local
// character at Sanctuary, while leaving its world and encounters untouched.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createWorld, join as mage, saveWorld, advanceTime } from '../src/core/sim.js'
import { rifts } from '../src/expeditions/rifts/rifts.js'
const data = mkdtempSync(join(tmpdir(), 'dark-dance-rift-touch-'))
const root = 'http://127.0.0.1:5096/'
const server = spawn(process.execPath, ['server.js'], {
  env: {
    ...process.env,
    PORT: '5096',
    HOST: '127.0.0.1',
    DARK_DANCE_DATA_DIR: data,
    DARK_DANCE_PUBLIC_URL: '',
    DARK_DANCE_HOST_KEY: '',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const stopped = once(server, 'exit')
const errors = []
let browser, page
async function shot(name) {
  await page.waitForTimeout(275)
  await page.screenshot({ path: 'test-results/rifts-touch-' + name + '.jpg', quality: 90 })
}
async function run(i) {
  const w = createWorld()
  mage(w, 'me', 'Mara', { level: 16, appearance: 'woman', riftMarks: 1, attunement: 0 })
  advanceTime(w, 107)
  await page.goto(root)
  await page.evaluate((snapshot) => localStorage.setItem('dd.solo', JSON.stringify(snapshot)), saveWorld(w))
  await page.reload()
  await page.tap('#panel [data-do=enter]')
  await page.waitForSelector('#heroName')
  await page.tap('#openVista')
  await page.tap('#riftTrack')
  await page.tap('[data-do="riftTab:' + i + '"]')
  await shot(i + '-guide')
  await page.tap('[data-do="toRift:' + i + '"]')
  await page.locator('#interact').filter({ hasText: 'Inspect' }).waitFor()
  await shot(i + '-gate')
  await page.tap('#interact')
  await page.tap('[data-do="rift:' + i + '"]')
  await page.waitForFunction(() => document.querySelector('#riftAlert').textContent.includes('Dodge now'))
  await shot(i + '-dodge')
  await page.tap('.skill:nth-child(4)')
  await page.waitForSelector('.skill.primed')
  await page.tap('.skill:nth-child(2)')
  await page.waitForSelector('.skill.primed', { state: 'detached', timeout: 3000 })
  const snap = await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    return JSON.parse(localStorage.getItem('dd.solo')).world
  })
  assert.equal(snap.rifts[i].phase, 'wave')
  assert.equal(snap.players.me.weaveUntil, 0)
  assert.ok(snap.players.me.cd[1] > 0)
  console.log('Passed touch route, warning, Blink and Cinderwake at ' + rifts[i].name)
}
try {
  mkdirSync('test-results', { recursive: true })
  await once(server.stdout, 'data')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(18000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 200))
  })
  await run(1)
  await page.setViewportSize({ width: 390, height: 844 })
  await run(2)
  assert.deepEqual(errors, [])
} catch (error) {
  if (page && !page.isClosed()) await shot('error')
  throw error
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
