// Live build on a disposable server. No test accounts on the public realm.
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createWorld, join as joinWorld, saveWorld } from '../src/core/sim.js'
import { elders, FALLS, CAVES } from '../src/world/caverns.js'

const data = mkdtempSync(join(tmpdir(), 'dark-dance-echoes-'))
const port = '4954'
const root = 'http://127.0.0.1:' + port + '/'
const server = spawn(process.execPath, ['server.js'], {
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
const see = (s, t) => page.locator(s).filter({ hasText: t }).first().waitFor()
const shot = (id) => page.screenshot({ path: 'test-results/echoes-' + id + '.jpg', quality: 94 })
const press = (key) => page.keyboard.press(key)
const wait = (t) => page.waitForTimeout(t)
const snapshot = () =>
  page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    return JSON.parse(localStorage.getItem('dd.solo')).world
  })
const click = (id) =>
  page
    .locator('#panel [data-do="' + id + '"]')
    .first()
    .click()
const ready = (name) => see('#interact:not(.walking)', name)
async function openMap() {
  await press('m')
  await page.waitForSelector('#chart')
}
async function follow(id, text) {
  console.log('Walking to', text)
  await click('guide:' + id)
  await ready(text)
  await wait(350)
}
async function start(shared, mobile = false) {
  page = await browser.newPage(
    mobile
      ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1440, height: 900 } },
  )
  page.setDefaultTimeout(30000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(String(e))
  })
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.goto(root)
  await page.waitForSelector('.census.ready')
  await see('#heading', 'The Ashen Vale')
  if (shared) {
    await page.fill('#accountName', 'Neri')
    await page.fill('#pass', 'Prism and key 39')
    await page.fill('#passAgain', 'Prism and key 39')
    await page.check('#conduct')
    await page.click('#accountForm button')
    await see('#heroName', 'Neri')
  } else {
    await page.click('.gateway [data-do=enter]')
    await see('#heroName', 'Vael')
    await page.click('#openVista')
  }
  await page.waitForSelector('.scenic #bar')
  await wait(400)
}

async function tour(i) {
  const fall = FALLS[i],
    npc = elders[i],
    cave = CAVES[i]
  await press('j')
  await click('pilgrims')
  await see('#heading', 'Elder Tales')
  await wait(350)
  await shot('tales' + i)
  await press('j')
  await openMap()
  await wait(330)
  await shot('atlas' + i)
  await click('travel:' + (10 + i))
  await see('#zone', fall.name)
  await ready('Talk to ' + npc.name)
  await wait(1250)
  await shot('shore' + i)
  await press('u')
  await wait(250)
  await shot('falls' + i)
  await press('u')
  await press('t')
  await page.waitForSelector('#speaker')
  await wait(470)
  await shot('elder' + i)
  await click('pledge:' + i)
  await follow('riverspring', 'Gather water')
  await press('t')
  await see('#goal', 'Return to')
  await openMap()
  await wait(320)
  await shot('map' + i)
  await follow('riverelder', 'Talk to ' + npc.name)
  await press('t')
  await see('.cityTalk', 'Claim & continue')
  await click('pledge:' + i)
  await follow('rivergate', 'Enter ' + cave.name)
  await press('t')
  await see('#zone', cave.name)
  await wait(950)
  await shot('entry' + i)
  await press('u')
  await wait(480)
  await shot('cave' + i)
  await press('u')
  await openMap()
  await wait(400)
  await shot('floor' + i)
  await click('exit')
  await ready('Enter ' + cave.name)
  await page.reload()
  await page.waitForSelector('.census.ready')
  if (i) {
    await page.fill('#pass', 'Prism and key 39')
    await page.check('#conduct')
    await page.click('#accountForm button')
  } else await click('enter')
  await ready('Enter ' + cave.name)
  await see('#goal', cave.name)
  if (!i) assert.equal((await snapshot()).players.me.pilgrimage[i].phase, 3)
  console.log(fall.name, 'tour, quest hand-in, cave and reload passed.')
}
async function mastery() {
  const w = createWorld()
  joinWorld(w, 'me', 'Vael', { level: 8, xp: 51 })
  await page.goto(root)
  await page.evaluate((s) => localStorage.setItem('dd.solo', JSON.stringify(s)), saveWorld(w))
  await page.reload()
  await click('enter')
  await see('#heroName', 'Vael')
  await press('c')
  await click('ascent')
  await see('#heading', 'Path of the Mage')
  await click('mastery:0:1')
  await click('mastery:1:1')
  await wait(420)
  await shot('mastery')
  await press('c')
  const mage = (await snapshot()).players.me
  assert.deepEqual(mage.mastery, [1, 1, ...Array(12).fill(0)])
  assert.equal(mage.maxHp, 239)
  console.log('Permanent mastery choices and derived stats passed.')
}
try {
  mkdirSync('test-results', { recursive: true })
  await once(server.stdout, 'data')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  await start(false)
  await tour(0)
  await mastery()
  await page.close()
  await start(true)
  await tour(1)
  assert.deepEqual(errors, [])
} catch (e) {
  if (page && !page.isClosed()) {
    await shot('failure')
    console.error((await page.locator('body').innerText()).slice(-470), errors)
  }
  throw e
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
