// Input reaches the normal client. Read the actual projected elevation on
// its compass to catch a blocked lens even if the input pitch changed.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'

const data = mkdtempSync(join(tmpdir(), 'dark-dance-sky-'))
const port = '4988'
const server = spawn(process.execPath, ['server.js', ...process.argv.slice(2)], {
  env: {
    ...process.env,
    PORT: port,
    HOST: '127.0.0.1',
    DARK_DANCE_DATA_DIR: data,
    DARK_DANCE_PUBLIC_URL: '',
    DARK_DANCE_HOST_KEY: '',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const stopped = once(server, 'exit')
const errors = []
let browser
async function exercise(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 800 },
    isMobile: touch,
    hasTouch: touch,
  })
  page.on('pageerror', (err) => errors.push(String(err)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(-440))
  })
  page.setDefaultTimeout(25000)
  if (!touch)
    await page.addInitScript(() => {
      window.pad = {
        connected: true,
        mapping: 'standard',
        index: 0,
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
      }
      Object.defineProperty(navigator, 'getGamepads', { value: () => [window.pad] })
    })
  const press = (key) => page.keyboard.press(key)
  const see = (pattern) => page.locator('#bearing').filter({ hasText: pattern }).waitFor()
  const level = () => see(/000°$/)
  const zenith = () => see('↑86°')
  const mage = () =>
    page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      return JSON.parse(localStorage.getItem('dd.solo')).world.players.me
    })
  await page.goto('http://127.0.0.1:' + port + '/')
  await page.waitForSelector('.census.ready')
  await page.click('.gateway [data-do=enter]')
  await page.waitForSelector('#heroName')
  const before = await mage()
  if (!touch) {
    // Solo's overhead view can also be dragged up. Mode remains unchanged.
    async function drag(button) {
      await page.mouse.move(568, 548)
      await page.mouse.down({ button })
      await page.mouse.move(568, 87, { steps: 7 })
      await page.mouse.up({ button })
    }
    await drag('middle')
    await drag('middle')
    await zenith()
    assert.equal(await page.getAttribute('#openVista', 'aria-pressed'), 'false')
    await press('Home')
    await page.waitForSelector('#bearing', { state: 'hidden' })
    await press('p')
    await level()
    await page.waitForTimeout(1000)
    await drag('right')
    await zenith()
    await press('Home')
    await level()
    await page.keyboard.down('ArrowUp')
    await zenith()
    await page.keyboard.up('ArrowUp')
    await press('Home')
    await level()
    await page.evaluate(() => {
      window.pad.axes[3] = -1
    })
    await zenith()
    await page.evaluate(() => {
      window.pad.axes[3] = 0
      window.pad.buttons[10].pressed = true
    })
    await level()
    await page.evaluate(() => {
      window.pad.buttons[10].pressed = false
    })
  } else {
    await page.tap('#openVista')
    await level()
    await page.waitForTimeout(1000)
    const session = await page.context().newCDPSession(page)
    for (let n = 0; n < 2; n++) {
      for (const [type, y] of [
        ['touchStart', 249],
        ['touchMove', 200],
        ['touchMove', 70],
        ['touchEnd', 0],
      ]) {
        await session.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 374, y }] : [] })
      }
    }
    await zenith()
    await page.touchscreen.tap(437, 143)
    await page.waitForTimeout(420)
    await page.tap('#bearing')
    await level()
  }
  const after = await mage()
  assert.equal(after.mp, before.mp)
  assert.equal(after.x, before.x)
  assert.equal(after.z, before.z)
  await page.click('.skill:nth-child(2)')
  await page.waitForFunction(() => !document.querySelector('#mp').textContent.startsWith('100/'))
  await page.close()
}
try {
  await once(server.stdout, 'data')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  await exercise(false)
  await exercise(true)
  assert.deepEqual(errors, [])
  console.log('Passed free look on mouse, keyboard, controller and touch, sky tap safety, reset and casting.')
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
