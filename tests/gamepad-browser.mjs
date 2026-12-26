// Exercise the shared browser client and solo simulation. The only fake device
// is a standard-mapped Gamepad API snapshot. No public server or test account.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'

const data = mkdtempSync(join(tmpdir(), 'velthrain-gamepad-'))
const port = '4968'
const root = 'http://127.0.0.1:' + port + '/'
const server = spawn(process.execPath, process.argv.includes('--dev') ? ['server.js', '--dev'] : ['server.js'], {
  env: {
    ...process.env,
    PORT: port,
    HOST: '127.0.0.1',
    VELTHRAIN_DATA_DIR: data,
    VELTHRAIN_PUBLIC_URL: '',
    VELTHRAIN_HOST_KEY: '',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const stopped = once(server, 'exit')
const errors = []
let browser, page
// Advance real frames so the simulation, as well as the controller, has read each input.
async function hold(button = -1, axes = [0, 0, 0, 0], frames = 2) {
  await page.evaluate(async ({ button, axes, frames }) => {
    window.pad.axes = axes
    window.pad.buttons.forEach((b, i) => { b.pressed = i === button })
    for (let i = 0; i < frames; i++) await new Promise(requestAnimationFrame)
  }, { button, axes, frames })
}
async function tap(button) {
  await hold(button)
  await hold()
}
function player() {
  return page.evaluate(() => {
    // Saving this way disarms the pad. Before a fresh movement or cast,
    // give the game a neutral sample. Keep held-input tests explicit.
    window.dispatchEvent(new Event('pagehide'))
    return JSON.parse(localStorage.getItem('dd.solo')).world.players.me
  })
}

try {
  await once(server.stdout, 'data')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(20000)
  page.on('pageerror', (err) => errors.push(err.message))
  await page.addInitScript(() => {
    window.pad = {
      connected: true, mapping: 'standard', index: 1, axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [null, window.pad] })
  })
  await page.goto(root)
  await page.waitForSelector('.census.ready')
  await hold()
  await tap(1) // Close the account gateway.
  await page.waitForSelector('#home nav button')
  await tap(13)
  await tap(13)
  assert.equal(await page.evaluate(() => document.activeElement.id), 'enter')
  await tap(0)
  await page.waitForSelector('#heroName')
  await hold()
  await tap(11)
  await page.waitForSelector('#play.scenic #bar')
  assert.deepEqual(await page.locator('.skill key').allTextContents(), ['RT', 'LT', 'LB', 'B', 'RB', 'X'])
  assert.ok(await page.isVisible('.skill key'))
  const before = await player()
  await hold()
  await hold(-1, [1, 0, 0, 0], 5)
  await hold()
  assert.ok((await player()).x > before.x)
  await hold()
  await hold(-1, [0, 0, 1, 0], 5)
  await hold()
  assert.doesNotMatch(await page.innerText('#bearing'), /000°/)
  await tap(10)
  await page.locator('#bearing').filter({ hasText: '000°' }).waitFor()
  await tap(15)
  assert.equal(await page.innerText('#heading'), 'Equipment')
  await hold(1, [0, 0, 0, 0], 5)
  assert.equal((await player()).mp, before.mp, 'Backing out must not trigger Blink')
  await hold()
  await tap(12)
  await page.focus('#panel [data-do="travel:1"]')
  await tap(0)
  await page.locator('#interact').filter({ hasText: 'Trade with Mara' }).waitFor()
  await tap(0)
  assert.match(await page.innerText('#heading'), /Mara/)
  await tap(1)
  await tap(6)
  assert.ok((await player()).mp < before.mp, 'Fireball must spend mana')

  await hold()
  await hold(7, [1, 0, 0, 0])
  await page.evaluate(() => { window.pad.connected = false })
  await hold()
  const stoppedMage = await player()
  await hold(-1, [0, 0, 0, 0], 4)
  assert.equal((await player()).x, stoppedMage.x, 'Disconnect must stop movement')
  assert.equal(await page.locator('.skill key').first().textContent(), 'LMB')
  await page.evaluate(() => { window.pad.connected = true })
  await hold()
  await page.evaluate(() => {
    Object.defineProperty(document, 'hasFocus', { value: () => false, configurable: true })
  })
  await hold(4, [1, 0, 0, 0])
  await page.evaluate(() => { delete document.hasFocus })
  await hold(4, [1, 0, 0, 0])
  assert.equal((await player()).x, stoppedMage.x, 'Refocusing must not resume held movement')
  assert.ok((await player()).mp >= stoppedMage.mp, 'No spell while unfocused or held through refocus')
  await hold()
  await tap(9)
  assert.equal(await page.innerText('#heading'), 'Paused')
  await page.click('#panel [data-do="settings"]')
  // Panel changes reset the reader. Sample a released pad before the
  // next press even if Playwright focuses the select in the same frame.
  await hold()
  await page.focus('#quality')
  const quality = await page.inputValue('#quality')
  await tap(15)
  assert.notEqual(await page.inputValue('#quality'), quality)
  await page.locator('#gamepad').uncheck()
  await tap(1)
  assert.equal(await page.innerText('#heading'), 'Settings')
  await page.goto(root + '?menu=1')
  await page.click('#home [data-do="settings"]')
  assert.equal(await page.locator('#gamepad').isChecked(), false)
  await page.locator('#gamepad').check()
  await hold()
  await tap(1)
  assert.ok(await page.isHidden('#veil'))
  assert.deepEqual(errors, [])
  console.log('Passed controller menus, travel, merchant, camera, movement, casting, gear, focus, disconnect and settings.')
} catch (error) {
  console.error(errors)
  throw error
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
