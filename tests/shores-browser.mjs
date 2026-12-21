import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright'
import { shores } from '../src/client/atlas/far-shores.js'

const data = mkdtempSync(join(tmpdir(), 'dark-dance-shores-'))
const safari = process.env.WEBKIT_BIN
const port = safari ? '4995' : '4984'
const prefix = safari ? 'test-results/dd020-webkit-' : 'test-results/dd020-shores-'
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
  page.setDefaultTimeout(safari ? 60000 : 25000)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 320))
  })
  const click = (selector) => (touch ? page.tap(selector) : page.click(selector))
  const shot = async (label) => {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(275)
    await page.screenshot({ path: prefix + label + '.jpg', quality: 94 })
  }
  const fits = async () =>
    assert.ok(await page.locator('#panel').evaluate((p) => p.scrollWidth <= p.clientWidth + 1))
  const state = () =>
    page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      return JSON.parse(localStorage.getItem('dd.solo')).world.players.me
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
  await click('[data-future]')
  const device = touch ? 'portrait' : 'desktop'
  const controlsVisible = async (selector) => {
    const box = await page.locator(selector).boundingBox()
    assert.ok(
      box && box.y + box.height <= page.viewportSize().height,
      selector + ' outside ' + device + ' viewport',
    )
  }
  for (const [i, land] of shores.entries()) {
    if (touch && i === 1) await page.setViewportSize({ width: 844, height: 390 })
    await click('[data-shore="' + i + '"]')
    await shot(device + '-atlas-' + i)
    for (const [j, stop] of land.stops.entries()) {
      await click('.farRoute [data-way="' + j + '"]')
      assert.equal(await page.innerText('.farLeaf h3'), stop.name)
      assert.ok((await page.innerText('.farLeaf')).includes(stop.task))
      await fits()
      assert.equal(await page.locator('.farAtlas [data-do]').count(), 0)
      if (!stop.boss) continue
      await controlsVisible('[data-rehearse]')
      await click('[data-rehearse]')
      await page.waitForSelector('.farBoss canvas')
      assert.equal(await page.innerText('.farLeaf h3'), stop.boss)
      await controlsVisible('[data-start]')
      await fits()
      await shot(device + '-boss-' + i + j)
      if (i === 0 && j === 1) {
        await click('[data-start]')
        await click('[data-cue="2"]')
        await page.waitForSelector('[data-phase=missed]')
      }
      if (touch) await click('[data-role=duo]')
      else await page.locator('.farBoss').press('ArrowRight')
      await click('[data-start]')
      for (const [k, c] of stop.cues.entries()) {
        if (touch && k % 2 === 1 && c.slot !== 2) continue
        await click('[data-cue="' + c.slot + '"].lit:enabled')
      }
      await page.waitForSelector('[data-phase=complete]')
      await click('[data-return]')
    }
  }
  await click('[data-live]')
  await page.waitForSelector('.seaLayout')
  assert.deepEqual(await state(), before)
  await click('#panel .close')
  await page.waitForSelector('#chart')
  await click('#panel .close')
  await click('[data-do=pause]')
  await click('[data-do=codex]')
  await click('[data-self-study]')
  await click('[data-slow]')
  for (let i = 0; i < 5; i++) {
    if (touch && i === 3) await page.setViewportSize({ width: 390, height: 844 })
    await click('[data-replay="' + i + '"]')
    await page.waitForSelector('.studyActor canvas')
    await fits()
    assert.equal(await page.getAttribute('[data-slow]', 'aria-pressed'), 'true')
    if (i === 1 || i === 4) {
      await page.waitForTimeout(1000)
      await shot(device + '-casting-' + i)
      await controlsVisible('[data-slow]')
    }
  }
  await click('[data-study="0"]')
  assert.ok(await page.locator('.studySpells').isHidden())
  await page.close()
}
try {
  mkdirSync('test-results', { recursive: true })
  await once(server.stdout, 'data')
  browser = safari
    ? await webkit.launch({ executablePath: safari })
    : await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  await tour(false)
  await tour(true)
  assert.deepEqual(errors, [])
  console.log(
    'Passed 12 plans, six solo and six assisted rehearsals, retries, unchanged player save and five spells.',
  )
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: prefix + 'failure.jpg' })
  console.error(errors)
  throw error
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
