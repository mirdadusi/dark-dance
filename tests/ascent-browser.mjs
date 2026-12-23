import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createWorld, join as joinWorld, saveWorld } from '../src/core/sim.js'
import { rifts } from '../src/expeditions/rifts/rifts.js'

const data = mkdtempSync(join(tmpdir(), 'velthrain-ascent-'))
const port = '4964'
const server = spawn(process.execPath, ['server.js', ...process.argv.slice(2)], {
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
let browser

async function inspect(level, touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1400, height: 850 },
    isMobile: touch,
    hasTouch: touch,
  })
  page.on('pageerror', (error) => errors.push(String(error)))
  const click = (selector) => (touch ? page.tap(selector) : page.click(selector))
  const check = async (label) => {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(320)
    assert.ok(await page.locator('#panel').evaluate((p) => p.scrollWidth <= p.clientWidth + 1))
    await page.screenshot({ path: 'test-results/dd017-ascent-' + label + '.jpg', quality: 92 })
  }
  const read = () =>
    page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      return JSON.parse(localStorage.getItem('dd.solo')).world
    })
  const world = createWorld()
  const hero = joinWorld(world, 'me', 'Mara', {
    appearance: 'woman',
    level,
    xp: 45_375_406_284,
    riftMarks: 4,
    talents: [35, 29, 21],
    mastery: Array(12).fill(1),
  })
  Object.assign(hero, { x: rifts[2].x, z: rifts[2].z })
  await page.addInitScript((save) => {
    if (!localStorage.getItem('dd.solo')) localStorage.setItem('dd.solo', JSON.stringify(save))
  }, saveWorld(world))
  await page.goto('http://127.0.0.1:' + port + '/')
  await click('.gateway [data-do=enter]')
  await page.waitForSelector('#heroName')
  assert.equal(await page.textContent('#level'), String(level))
  if (level === 99) assert.equal(await page.textContent('#xpText'), '99.99% XP')
  await click('#hero')
  await click('[data-do="talent:0"]')
  await click('[data-do="ascent"]')
  await page.waitForSelector('.rankIntro')
  assert.ok(
    (await page.textContent('.rankIntro')).includes(level === 100 ? 'Maximum level' : 'XP to level 100'),
  )
  assert.equal(await page.locator('.rankStep').count(), 14)
  await check(touch ? 'phone' : 'rank')
  const last = '[data-do="mastery:13:2"]'
  assert.equal(await page.isDisabled(last), level < 100)
  if (level === 100) {
    await click(last)
    assert.equal((await read()).players.me.mastery.at(-1), 2)
    assert.ok(await page.isDisabled('[data-do="mastery:13:1"]'))
    await check('eternal')
  }
  assert.equal((await read()).players.me.talents[0], 36)
  await click('.crownPath')
  await page.waitForSelector('.raiseCrown')
  assert.ok(await page.isVisible('[data-do="rift:2"]'))
  assert.equal(await page.innerText('.riftBanner h3'), 'Crown of Winter')
  if (touch) await page.setViewportSize({ width: 844, height: 390 })
  await page.locator('.raiseCrown').scrollIntoViewIfNeeded()
  await check(touch ? 'landscape' : 'crown')
  await click('.raiseCrown')
  assert.equal((await read()).rifts[2].ascended, level)
  await page.close()
}

try {
  mkdirSync('test-results', { recursive: true })
  await once(server.stdout, 'data')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  await inspect(99, false)
  await inspect(99, true)
  await inspect(100, true)
  assert.deepEqual(errors, [])
  console.log('Passed talent growth, level 100 mastery, Ascended Crown and mobile rotation.')
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
