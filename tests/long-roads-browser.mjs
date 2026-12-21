import { ROOMS } from '../src/world/places.js'
import { step } from '../src/core/sim.js'
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as path } from 'node:path'
import { chromium } from 'playwright'
import { createWorld, join, saveWorld, advanceTime } from '../src/core/sim.js'

const data = mkdtempSync(path(tmpdir(), 'dark-dance-roads-'))
const port = 5072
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
const press = (key) => page.keyboard.press(key)
const click = (id) =>
  page
    .locator('#panel [data-do="' + id + '"]')
    .first()
    .click()
const see = (s, t) => page.locator(s).filter({ hasText: t }).first().waitFor()
const shot = async (id) => {
  await wait(320)
  return page.screenshot({ path: 'test-results/roads-' + id + '.jpg', quality: 87 })
}
const snapshot = () =>
  page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    return JSON.parse(localStorage.getItem('dd.solo')).world.players.me
  })
async function setup(time, x = 0, z = 0, school = '') {
  const w = createWorld()
  const mage = join(w, 'me', 'Vael', {
    level: 20,
    appearance: 'woman',
    school,
    gold: 900,
    armor: 2,
    armors: [2],
    weapons: [2],
    weapon: 2,
  })
  Object.assign(mage, { x, z })
  if (x === ROOMS[0].cx || x === ROOMS[1].cx) w.entered[x === ROOMS[0].cx ? 0 : 1] = true
  if (x === ROOMS[1].cx) {
    mage.vows[1] = 4
    mage.z = -30
    step(w, { me: { action: 'vow:4' } })
    mage.z = z
  }
  advanceTime(w, time)
  await page.goto('http://127.0.0.1:' + port + '/')
  await page.evaluate((s) => localStorage.setItem('dd.solo', JSON.stringify(s)), saveWorld(w))
  await page.reload()
  await click('enter')
  await see('#heroName', 'Vael')
  if (!(await page.locator('.scenic #bar').count())) await page.click('#openVista')
  await page.waitForSelector('.scenic #bar')
  await wait(1200)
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
  await setup(98, -222, -16, 'time')
  await page.mouse.move(640, 495)
  await page.mouse.down({ button: 'right' })
  await page.mouse.move(640, 451, { steps: 5 })
  await page.mouse.up({ button: 'right' })
  await wait(2100)
  await shot('veyr')
  await press('m')
  await page.waitForSelector('#chart')
  await shot('atlas')
  await press('m')
  await setup(136, ROOMS[4].cx, 13, 'time')
  await shot('nave')
  await press('j')
  await click('vows')
  await see('#panel', 'The Choir Below')
  await shot('vows')
  await click('map')
  await page.waitForSelector('#chart')
  await shot('cathedral-map')
  await click('guide:vault0')
  await see('#interact', 'Stop walking')
  await page.waitForFunction(() => document.querySelector('#interact').innerText.includes('Unfold'), null, {
    timeout: 39000,
  })
  await press('t')
  await wait(380)
  assert.equal((await snapshot()).vows[2], 1)
  await page.reload()
  await click('enter')
  await see('#heroName', 'Vael')
  assert.equal((await snapshot()).vows[2], 1)
  console.log('Cathedral route, seal and reload passed.')
  await setup(108, ROOMS[0].cx, 8, 'time')
  await shot('hall')
  await press('m')
  await page.waitForSelector('#chart')
  await shot('castle-map')
  await click('guide:vault0')
  await see('#interact', 'Stop walking')
  await setup(144, ROOMS[1].cx, -54, 'fire')
  await shot('vault')
  await setup(150, -249, 80, 'time')
  await shot('grove')
  await setup(113, 242, 141, 'time')
  await shot('scar')
  await setup(103, -174, -250, 'time')
  await shot('ridge')
  await setup(130, -96, 270, 'time')
  await shot('fen')
  assert.deepEqual(errors, [])
  console.log('Castle atlas, underground battle and four regional scenes passed.')
} catch (e) {
  if (page && !page.isClosed()) {
    await shot('failure')
    console.log((await page.locator('body').innerText()).slice(-400), errors.slice(0, 3))
  }
  throw e
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
