import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { entries } from '../src/client/codex/field-codex.js'

const data = mkdtempSync(join(tmpdir(), 'dark-dance-codex-'))
const port = '4956'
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
    await page.screenshot({ path: 'test-results/dd016-codex-' + label + '.jpg', quality: 94 })
  }
  const fits = async () =>
    assert.ok(await page.locator('#panel').evaluate((p) => p.scrollWidth <= p.clientWidth + 1))

  await page.goto('http://127.0.0.1:' + port + '/')
  await page.waitForSelector('.census.ready')
  await click('.mageChoice [data-appearance="woman"]')
  await shot(touch ? 'gate-mobile' : 'gate')
  await click('.gateway [data-do=enter]')
  await page.waitForSelector('#heroName')
  await click('[data-do=pause]')
  await click('[data-do=codex]')
  await page.waitForSelector('.studyPrint')
  await fits()
  await shot(touch ? 'mobile' : 'desktop')
  await click('[data-model]')
  await page.waitForSelector('.studyActor canvas')
  await click('[data-slow]')
  assert.equal(await page.getAttribute('[data-slow]', 'aria-pressed'), 'true')
  for (let i = 0; i < entries.length; i++) {
    await click('[data-study="' + i + '"]')
    if (touch && i === 1) await page.setViewportSize({ width: 844, height: 390 })
    await page.waitForTimeout(420)
    assert.ok(await page.locator('.studyActor canvas').isVisible())
    await fits()
    if (!touch && i === 0) {
      await page.locator('.studyActor').press('ArrowRight')
      await shot('sword')
    }
    if (touch && i === 1) await shot('landscape')
    if (!touch && i === 3) await shot('mage')
    await click('[data-model]')
    assert.ok(await page.locator('.studyPrint').isVisible())
    assert.ok(!(await page.locator('[data-slow]').isVisible()))
    if (!touch && i === 3) await shot('ice')
    if (i !== entries.length - 1) await click('[data-model]')
  }
  await click('#panel .close')
  await page.waitForSelector('[data-do=codex]')
  await click('#panel .close')
  await click('#hero')
  await click('[data-do=appearance]')
  await page.waitForSelector('.mirror canvas')
  await click('[data-zoom=armor]')
  await page.waitForTimeout(350)
  assert.equal(await page.getAttribute('[data-zoom=armor]', 'aria-pressed'), 'true')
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
    'Passed all five portraits, 3D studies, slow motion, rotation and return to appearance on desktop and touch.',
  )
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: 'test-results/dd016-codex-failure.jpg' })
  console.error(errors)
  throw error
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
