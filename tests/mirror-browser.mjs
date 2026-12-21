import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as path } from 'node:path'
import { chromium } from 'playwright'
import { createWorld, join, saveWorld, advanceTime } from '../src/core/sim.js'

const data = mkdtempSync(path(tmpdir(), 'dark-dance-mirror-'))
const port = 5093
const server = spawn(process.execPath, ['server.js', ...process.argv.slice(2)], {
  env: {
    ...process.env,
    PORT: String(port),
    HOST: '127.0.0.1',
    DARK_DANCE_DATA_DIR: data,
    DARK_DANCE_PUBLIC_URL: '',
    DARK_DANCE_HOST_KEY: '',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const stopped = once(server, 'exit')
let browser, page
const errors = []
const wait = (t) => page.waitForTimeout(t)
const click = (id) =>
  page
    .locator('#panel [data-do="' + id + '"]')
    .first()
    .click()
const see = (s, t) => page.locator(s).filter({ hasText: t }).first().waitFor()
const shot = async (id) => {
  await wait(320)
  return page.screenshot({ path: 'test-results/mirror-' + id + '.jpg', quality: 91 })
}
async function setup() {
  const w = createWorld()
  join(w, 'me', 'Vael', {
    level: 20,
    version: 2,
    appearance: 'woman',
    talents: [8, 5, 6],
    armor: 6,
    armors: [6],
    weapons: [7],
    weapon: 7,
  })
  advanceTime(w, 107)
  await page.goto('http://127.0.0.1:' + port + '/')
  await page.evaluate((s) => localStorage.setItem('dd.solo', JSON.stringify(s)), saveWorld(w))
  await page.reload()
  await click('enter')
  await see('#heroName', 'Vael')
}
try {
  mkdirSync('test-results', { recursive: true })
  await once(server.stdout, 'data')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(String(e))
  })
  page.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text())
      console.error(e.text().slice(0, 800))
    }
  })
  page.setDefaultTimeout(18000)
  await setup()
  const loadout = () =>
    page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      const { level, armor, weapon, appearance } = JSON.parse(localStorage.getItem('dd.solo')).world.players
        .me
      return { level, armor, weapon, appearance }
    })
  const before = await loadout()
  await page.click('#hero')
  await click('appearance')
  const mirror = page.locator('.mirror')
  await mirror.waitFor()
  await shot('portrait')
  const pressed = async (selector) => {
    const button = mirror.locator('button' + selector)
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
  }
  await pressed('[data-light="dawn"]')
  await pressed('[data-zoom="armor"]')
  const range = mirror.getByRole('slider')
  await range.press('ArrowRight')
  assert.equal(await mirror.locator('output').innerText(), '105%')
  await mirror.locator('.regalia').press('ArrowLeft')
  await shot('dawn')
  await pressed('[data-zoom="whole"]')
  assert.equal(await range.inputValue(), '100')
  await pressed('[data-light="forge"]')
  await pressed('[data-appearance="man"]')
  await shot('forge')
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [360, 640],
  ]) {
    await page.setViewportSize({ width, height })
    await wait(250)
    const panel = await page
      .locator('#panel')
      .evaluate((el) => ({ width: el.clientWidth, content: el.scrollWidth }))
    assert.ok(panel.content <= panel.width + 2, JSON.stringify(panel))
    const rect = await mirror.locator('canvas').boundingBox()
    assert.ok(rect.width > 145 && rect.height > 125, JSON.stringify(rect))
    const apply = await page.locator('#keepAppearance').boundingBox()
    assert.ok(apply.y + apply.height < height - 12, JSON.stringify({ width, height, apply }))
    await shot('screen-' + width)
  }
  await page.click('#keepAppearance')
  await wait(300)
  assert.deepEqual(await loadout(), { ...before, appearance: 'man' })
  assert.deepEqual(errors, [])
  console.log('Mirror lighting, zoom, framing, phone layout and equipment retention passed.')
} catch (error) {
  if (page && !page.isClosed()) await shot('error')
  throw error
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
