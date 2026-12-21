import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { continents, crossing } from '../src/client/atlas/horizon.js'

const data = mkdtempSync(join(tmpdir(), 'dark-dance-atlas-'))
const port = '4975'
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
let browser, page
async function tour(touch) {
  page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1400, height: 840 },
    isMobile: touch,
    hasTouch: touch,
  })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => errors.push(String(e)))
  const click = (selector) => (touch ? page.tap(selector) : page.click(selector))
  const shot = async (label) => {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(275)
    await page.screenshot({ path: 'test-results/dd016-atlas-' + label + '.jpg', quality: 94 })
  }
  const fits = async () =>
    assert.ok(await page.locator('#panel').evaluate((p) => p.scrollWidth <= p.clientWidth + 1))
  const state = () =>
    page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      const { x, z, scrolls } = JSON.parse(localStorage.getItem('dd.solo')).world.players.me
      return { x, z, scrolls }
    })
  await page.goto('http://127.0.0.1:' + port + '/')
  await page.waitForSelector('.census.ready')
  await click('.gateway [data-do=enter]')
  await page.waitForSelector('#heroName')
  if (touch) await click('#radar')
  else await page.keyboard.press('m')
  await page.waitForSelector('#chart')
  await fits()
  const before = await state()
  await click('[data-do=horizon]')
  await page.waitForSelector('#panel.horizon')
  await fits()
  await shot(touch ? 'portrait' : 'desktop')
  for (const [i, land] of continents.entries()) {
    await click(`[data-land="${i}"]`)
    assert.equal(await page.innerText('.seaBook h3'), land.name)
    for (const [j, area] of land.areas.entries()) {
      await click(`[data-${touch ? 'pin' : 'stop'}="${j}"]`)
      assert.ok((await page.innerText('.seaTale')).includes(area.task))
      await fits()
    }
    if (touch && i === 1) {
      await page.setViewportSize({ width: 844, height: 390 })
      await fits()
      await shot('landscape')
      const box = await page.locator('.seaOrigin').boundingBox()
      assert.ok(box.y + box.height <= page.viewportSize().height)
    }
  }
  assert.ok((await page.textContent('.seaBook')).includes('Playable fjords'))
  await click('.seaOrigin')
  const target = page.locator('.seaTarget')
  assert.equal(await target.getAttribute('data-do'), 'travel:' + crossing(2))
  assert.deepEqual(await state(), before)
  await fits()
  await click('[data-do="atlas:1"]')
  await click('[data-do=horizon]')
  if (touch) await click('#panel .close')
  else await page.keyboard.press('Escape')
  await page.waitForSelector('#chart')
  assert.equal(await page.getAttribute('[data-do="atlas:1"]', 'aria-pressed'), 'true')
  await page.close()
}
try {
  mkdirSync('test-results', { recursive: true })
  await once(server.stdout, 'data')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  await tour(false)
  await tour(true)
  assert.deepEqual(errors, [])
  console.log(
    'Passed atlas keyboard, touch, rotation, nine charted areas, Vale marker and unchanged player state.',
  )
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: 'test-results/dd016-atlas-failure.jpg' })
  console.error(errors)
  throw error
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
