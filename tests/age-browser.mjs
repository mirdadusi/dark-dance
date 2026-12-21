import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as path } from 'node:path'
import { chromium } from 'playwright'
import { createWorld, join, saveWorld, advanceTime } from '../src/core/sim.js'

const data = mkdtempSync(path(tmpdir(), 'dark-dance-age-'))
const port = 4968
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
const shot = (id) => page.screenshot({ path: 'test-results/age-' + id + '.jpg', quality: 94 })
const snapshot = () =>
  page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    return JSON.parse(localStorage.getItem('dd.solo')).world.players.me
  })
async function setup(time, x = 0, z = 0, school = '') {
  const w = createWorld()
  const mage = join(w, 'me', 'Vael', {
    level: 20,
    school,
    gold: 900,
    armor: 2,
    armors: [2],
    weapons: [2],
    weapon: 2,
  })
  Object.assign(mage, { x, z })
  advanceTime(w, time)
  await page.goto('http://127.0.0.1:' + port + '/')
  await page.evaluate((s) => localStorage.setItem('dd.solo', JSON.stringify(s)), saveWorld(w))
  await page.reload()
  await click('enter')
  await see('#heroName', 'Vael')
  if (!(await page.locator('.scenic #bar').count())) await page.click('#openVista')
  await page.waitForSelector('.scenic #bar')
  await wait(540)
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
    if (e.type() === 'error') errors.push(e.text())
  })
  page.setDefaultTimeout(18000)
  await setup(144)
  await press('y')
  await see('#heading', 'Schools of Magic')
  await click('see:3')
  await wait(650)
  await shot('stormcaller')
  await click('school:3')
  await click('branch:0:1')
  await click('branch:1:2')
  await wait(410)
  await shot('perks')
  await press('y')
  await page.locator('#ultimate').waitFor()
  await press('x')
  await page.waitForFunction(() => parseInt(document.querySelector('#ultimate kbd').textContent) > 0)
  await shot('invocation')
  const stats = await snapshot()
  assert.equal(stats.school, 'storm')
  assert.deepEqual(stats.branches[3], [1, 2])
  assert.ok(stats.signatureCd > 0)
  console.log('School preview, two gifts and signature cast passed.')
  await setup(63, 60, 27, 'ice')
  await see('#interact', 'Trade with the caravan')
  await press('u')
  await wait(280)
  await shot('wagon')
  await press('u')
  await press('t')
  await click('supply:1')
  await click('done')
  assert.equal((await snapshot()).gold, 882)
  console.log('Road merchant purchase passed.')
  await setup(455, 0, 0, 'fire')
  await press('u')
  await wait(490)
  await shot('moon')
  await press('u')
  await press('h')
  await see('#conditions', 'Rookhaven')
  await wait(410)
  await shot('defense')
  await click('guide:vigil')
  await see('#zone', 'Rookhaven')
  await wait(420)
  await shot('city')
  console.log('Blood moon and gate journey passed.')
  await setup(5, -134, 48, 'time')
  await see('#interact', 'Open Pinewood cache')
  await press('t')
  await wait(280)
  assert.equal((await snapshot()).caches, 1)
  assert.deepEqual(errors, [])
  console.log('Treasure and error checks passed.')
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
