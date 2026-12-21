// Live build on a disposable server. No test accounts on the public realm.
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { WAYPOINTS } from '../src/world/places.js'

const data = mkdtempSync(join(tmpdir(), 'dark-dance-camera-'))
const port = '4938'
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
const shot = (id) => page.screenshot({ path: 'test-results/roads-' + id + '.jpg', quality: 94 })
const press = (key) => page.keyboard.press(key)
const wait = (t) => page.waitForTimeout(t)
const snapshot = () =>
  page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    return JSON.parse(localStorage.getItem('dd.solo')).world
  })
async function camera(dx, dy = 0, button = 'right', hold = 0) {
  await page.mouse.move(282, 421)
  await page.mouse.down({ button })
  if (hold) await wait(hold)
  await page.mouse.move(282 + dx, 421 + dy, { steps: 6 })
  await page.mouse.up({ button })
}
async function start(mobile = false) {
  page = await browser.newPage(
    mobile
      ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 1440, height: 900 } },
  )
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.goto(root)
  await see('#heading', 'The Ashen Vale')
  await page.waitForSelector('.census.ready')
  if (!mobile) assert.equal(await page.evaluate(() => document.activeElement.id), 'accountName')
  await page.click('.gateway [data-do=enter]')
  await see('#heroName', 'Vael')
  await page.click('#openVista')
  await page.waitForSelector('#play.scenic #bar')
  await wait(1400)
  assert.equal(await page.evaluate(() =>
    performance.getEntriesByType('resource').some((r) => r.name.endsWith('meridian.webp')),
  ), false, 'Landscape sky must render without a panorama download')
}
async function travel(n) {
  await press('m')
  await page.waitForSelector('#chart')
  assert.equal(await page.locator('.route').count(), WAYPOINTS.length)
  assert.doesNotMatch(await page.innerText('.routes'), /undefined/)
  if (n === 7) {
    await wait(300)
    await shot('atlas')
  }
  await page.click('[data-do="travel:' + n + '"]')
  await see('#zone', WAYPOINTS[n].name)
  assert.ok(await page.isVisible('.scenic #bar'))
  await wait(430)
}
try {
  mkdirSync('test-results', { recursive: true })
  await once(server.stdout, 'data')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  await start()
  await camera(390)
  await see('#bearing', '090°')
  assert.equal((await snapshot()).players.me.mp, 100)
  await camera(390)
  await see('#bearing', '180°')
  await shot('southern-sky')
  await camera(390, 66, 'middle')
  await see('#bearing', '270°')
  await press('Home')
  await see('#bearing', '000°')
  await press('u')
  await page.waitForSelector('#hud', { state: 'hidden' })
  await shot('sanctuary')
  await press('Escape')
  await page.waitForSelector('#hud')
  for (const n of [7, 8, 9, 1, 2, 0]) {
    await travel(n)
    if (n === 7 || n === 8) {
      await press('u')
      await shot('pass-' + n)
      await press('u')
    }
    await shot('waystone-' + n)
  }
  await wait(1150)
  // Target the torso of the closest wraith above the far rim of the circle.
  // The above-ground click would fly past the monster without body picking.
  await page.mouse.click(923, 494)
  await wait(890)
  const after = await snapshot()
  assert.ok(after.enemies.find((e) => e.id === 'enemy1').hp < 54)
  await page.mouse.click(920, 505, { button: 'right' })
  await page.waitForFunction(() => !document.querySelector('#mp').textContent.startsWith('100/'))
  await wait(210)
  await shot('fire')
  await page.keyboard.down('1')
  await see('#level', '2')
  await page.keyboard.up('1')
  await press('q')
  await wait(170)
  await shot('nova')
  assert.ok(await page.isVisible('.scenic #bar'))
  assert.ok((await snapshot()).players.me.kills > 0)
  await press('p')
  await page.waitForSelector('.scenic', { state: 'detached' })
  await press('p')
  await page.waitForSelector('.scenic #bar')
  await camera(390, 0, 'middle')
  await see('#bearing', '090°')
  const before = (await snapshot()).players.me
  await page.keyboard.down('w')
  await wait(390)
  await page.keyboard.up('w')
  const east = (await snapshot()).players.me
  assert.ok(east.x > before.x + 0.25 && Math.abs(east.z - before.z) < 0.05)
  // A delayed right-drag must still orbit after the held-cast timer fires.
  await camera(390, 0, 'right', 320)
  await see('#bearing', '180°')
  await press('Escape')
  await page.click('#panel [data-do=home]')
  await page.click('#enter')
  await page.waitForSelector('.scenic #bar')
  await see('#bearing', '000°')
  await page.close()
  console.log(
    'Passed default shared gate, full rotation, 12 routes, free travel, aimed hits, combat, camera-relative movement and remembered view.',
  )
  await start(true)
  const session = await page.context().newCDPSession(page)
  for (const [type, x] of [
    ['touchStart', 317],
    ['touchMove', 390],
    ['touchMove', 560],
    ['touchEnd', 0],
  ]) {
    await session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 180 }] : [] })
  }
  await see('#bearing', '089°')
  const swiped = (await snapshot()).players.me
  assert.equal(swiped.mp, 100)
  assert.ok(Math.hypot(swiped.x, swiped.z) < 0.01)
  await page.tap('.skill:nth-child(2)')
  await page.waitForFunction(() => !document.querySelector('#mp').textContent.startsWith('100/'))
  await shot('touch')
  await page.tap('#bearing')
  await see('#bearing', '000°')
  assert.deepEqual(errors, [])
  console.log('Passed emulated touch look, casting and north reset in landscape orientation.')
} catch (error) {
  console.error(errors)
  if (page && !page.isClosed()) await shot('failure')
  throw error
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
