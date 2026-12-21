// Take a new mage from Sanctuary to the first rift with real input and game data.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
const data = mkdtempSync(join(tmpdir(), 'dark-dance-rifts-'))
const root = 'http://127.0.0.1:5094/'
const server = spawn(process.execPath, ['server.js', ...process.argv.slice(2)], {
  env: {
    ...process.env,
    PORT: '5094',
    HOST: '127.0.0.1',
    DARK_DANCE_DATA_DIR: data,
    DARK_DANCE_PUBLIC_URL: '',
    DARK_DANCE_HOST_KEY: '',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const stopped = once(server, 'exit')
const errors = []
let browser, page, rotation
async function start(touch = false) {
  const view = touch
    ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
    : { viewport: { width: 1380, height: 840 } }
  const p = await browser.newPage(view)
  p.setDefaultTimeout(15500)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 200))
  })
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await p.goto(root)
  await p.click('#panel [data-do=enter]')
  await p.waitForSelector('#heroName')
  await p.waitForSelector('#riftTrack')
  return p
}
async function inspectLayout() {
  assert.ok(await page.locator('#panel').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  assert.ok(await page.isVisible('.weaveInfo'))
}
const click = (id) => page.click('#panel [data-do="' + id + '"]')
const press = (key) => page.keyboard.press(key)
const wait = (t) => page.waitForTimeout(t)
async function shot(name) {
  await wait(245)
  await page.screenshot({ path: 'test-results/rifts-' + name + '.jpg', quality: 90 })
}
const snapshot = () =>
  page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    const w = JSON.parse(localStorage.getItem('dd.solo')).world
    const p = w.players.me
    return {
      x: p.x,
      z: p.z,
      hp: p.hp,
      combat: p.combat,
      marks: p.riftMarks,
      attuned: p.attunement,
      phase: w.rifts[0]?.phase,
      wave: w.rifts[0]?.wave,
      mp: p.mp,
    }
  })
try {
  mkdirSync('test-results', { recursive: true })
  await once(server.stdout, 'data')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  page = await start(true)
  await page.tap('#riftTrack')
  await inspectLayout()
  await shot('phone')
  await click('riftTab:1')
  await page.waitForSelector('.riftBanner[data-i="1"]')
  await inspectLayout()
  await page.setViewportSize({ width: 844, height: 390 })
  await click('riftTab:2')
  await inspectLayout()
  await shot('landscape')
  assert.equal(await page.locator('[data-do="toRift:2"]').count(), 0)
  await page.close()
  page = await start()
  await press('p')
  await wait(400)
  await press('n')
  await inspectLayout()
  await shot('journal')
  await click('riftTab:1')
  await shot('briar')
  await click('riftTab:2')
  await shot('ice')
  await click('riftTab:0')
  await click('toRift:0')
  await wait(600)
  await shot('approach')
  await page.waitForFunction(() => !document.querySelector('#interact').classList.contains('walking'))
  console.log('Walk', await snapshot())
  if (!(await page.locator('#interact').innerText()).includes('Inspect')) {
    await page.keyboard.down('1')
    await wait(4400)
    await page.keyboard.up('1')
    await page.waitForFunction(() => {
      window.dispatchEvent(new Event('pagehide'))
      return JSON.parse(localStorage.getItem('dd.solo')).world.players.me.combat <= 0
    })
    await press('n')
    await click('toRift:0')
  }
  await page.locator('#interact').filter({ hasText: 'Inspect' }).waitFor()
  await shot('gate')
  await press('t')
  await click('rift:0')
  await page.keyboard.down('1')
  rotation = setInterval(() => {
    if (!page.isClosed()) press('2').catch(() => {})
  }, 1000)
  await page.waitForFunction(() => document.querySelector('#riftTrack').innerText.includes('Wave 2'))
  await shot('battle')
  await page.waitForFunction(() => document.querySelector('#zone').textContent.includes('Orven'))
  await shot('boss')
  await page.waitForFunction(() => document.querySelector('#riftTrack').innerText.includes('Opens in'))
  clearInterval(rotation)
  await page.keyboard.up('1')
  await shot('reward')
  const after = await snapshot()
  console.log('Victory', after)
  assert.equal(after.marks, 1)
  assert.equal(after.attuned, 0)
  await press('Space')
  await page.waitForSelector('.skill.primed')
  await shot('combo')
  await page.keyboard.down('2')
  await page.waitForSelector('.skill.primed', { state: 'detached', timeout: 3500 })
  await page.keyboard.up('2')
  await page.reload()
  await page.click('#panel [data-do=enter]')
  await page.waitForSelector('#heroName')
  assert.equal((await snapshot()).attuned, 0)
  // The solo journal pauses the world, including the combat cooldown.
  await page.waitForFunction(() => {
    window.dispatchEvent(new Event('pagehide'))
    return JSON.parse(localStorage.getItem('dd.solo')).world.players.me.combat <= 0
  })
  await press('n')
  await page.waitForSelector('[data-do="attune:-1"]:enabled')
  await click('attune:-1')
  await click('attune:0')
  assert.equal((await snapshot()).attuned, 0)
  assert.deepEqual(errors, [])
  console.log('Passed portrait, landscape, level 1 route, three waves, reward, combo and reloading the mark.')
} catch (error) {
  if (page && !page.isClosed()) {
    await shot('error')
    console.error(await snapshot().catch(() => null), errors.slice(0, 4))
  }
  throw error
} finally {
  clearInterval(rotation)
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
