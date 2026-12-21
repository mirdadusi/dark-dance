import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createWorld, join as mage, saveWorld } from '../src/core/sim.js'
import { atScar } from '../src/expeditions/orsava/orsava.js'
import { orsavaZone, stops } from '../src/expeditions/orsava/orsava-plan.js'

const data = mkdtempSync(join(tmpdir(), 'dark-dance-orsava-'))
const port = '4981'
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
  page.setDefaultTimeout(22000)
  page.on('console', (msg) => {
    if (msg.type() === 'error' && /shader|webgl/i.test(msg.text())) errors.push(msg.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  const go = (sel) => (touch ? page.tap(sel) : page.click(sel))
  const click = (action) => go('[data-do="' + action + '"]')
  const name = touch ? 'phone' : 'desktop'
  const shot = async (label) => {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(380)
    await page.screenshot({ path: 'test-results/dd018-orsava-' + label + '-' + name + '.jpg', quality: 92 })
  }
  const fits = async () =>
    assert.ok(await page.locator('#panel').evaluate((p) => p.scrollWidth <= p.clientWidth + 1))
  const snap = async () =>
    page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      const w = JSON.parse(localStorage.getItem('dd.solo')).world
      return { p: w.players.me, boss: w.enemies.find((e) => e.sunBoss), s: w.orsava }
    })
  const enter = async (w) => {
    await page.goto('http://127.0.0.1:' + port + '/')
    if (w) {
      await page.evaluate((s) => localStorage.setItem('dd.solo', JSON.stringify(s)), saveWorld(w))
      await page.reload()
    }
    await page.waitForSelector('.census.ready')
    await go('.gateway [data-do=enter]')
    if (!touch) await page.mouse.move(30, 320)
    await page.waitForSelector('#heroName')
  }
  const prompt = (text) => page.waitForSelector('#interact:has-text("' + text + '")')
  const reach = async (id, text) => {
    await go('#radar')
    await click('guide:sun' + id)
    await prompt(text)
  }
  await page.goto('http://127.0.0.1:' + port + '/')
  await go('.mageChoice [data-lineage="elf"]')
  await go('.mageChoice [data-appearance="woman"]')
  await fits()
  await shot('gate')
  await go('.gateway [data-do=enter]')
  if (!touch) await page.mouse.move(30, 320)
  await page.waitForSelector('#heroName')
  assert.equal((await snap()).p.darkElf, true)
  assert.equal((await snap()).p.appearance, 'woman')
  await go('#hero')
  await click('appearance')
  await shot('elf')
  await go('.mirror [data-appearance="man"]')
  await go('.mirror [data-light="dawn"]')
  await fits()
  await shot('mirror')
  await go('#keepAppearance')
  await go('#panel .close')
  assert.equal((await snap()).p.appearance, 'man')
  assert.equal((await snap()).p.darkElf, true)
  await go('#radar')
  await go('.sunCross')
  await prompt('barge to Orsava')
  assert.ok(atScar((await snap()).p))
  await go('#interact')
  await prompt('Return to the Red Scar')
  assert.equal(orsavaZone((await snap()).p.x), 0)
  await shot('landing')
  await go('#radar')
  await page.waitForSelector('.sunLog')
  await fits()
  await shot('map')
  await click('guide:sun1')
  await prompt('Talk to Glassmaker')
  await go('#interact')
  await page.waitForSelector('.sunPortrait canvas')
  await fits()
  await shot('iven')
  await click('sun:1')
  assert.equal((await snap()).p.sunQuest, 1)
  await page.reload()
  await go('.gateway [data-do=enter]')
  if (!touch) await page.mouse.move(30, 320)
  await prompt('Talk to Glassmaker')
  assert.equal((await snap()).p.darkElf, true)
  assert.equal((await snap()).p.sunQuest, 1)
  await reach(0, 'Return to the Red Scar')
  await go('#interact')
  await prompt('barge to Orsava')
  assert.ok(atScar((await snap()).p))
  console.log('Passed lineage choice, mirror, barge, quest, walking and reload', name)
  if (touch) await page.setViewportSize({ width: 844, height: 390 })
  // Restored checkpoints isolate each interaction from walking and combat time.
  // Normal movement and both full fights are covered by orsava.test.js.
  const checkpoint = async (i, q) => {
    const w = createWorld()
    const p = mage(w, 'me', 'Isolde', {
      level: 23,
      appearance: 'woman',
      darkElf: true,
      sunQuest: q,
      version: 2,
      armors: [7],
      weapons: [7],
    })
    Object.assign(p, { x: stops[i].x, z: stops[i].z })
    w.orsava.renew = [900, 900, 900]
    if (i === 6) w.orsava.mirrors = [0, 2]
    if (i >= 8) w.orsava.mirrors = [2, 2]
    await enter(w)
  }
  await checkpoint(3, 2)
  await prompt('Talk to Lenskeeper')
  await go('#interact')
  await page.waitForSelector('.sunPortrait canvas')
  await fits()
  await shot('sada')
  await click('sun:3')
  assert.equal((await snap()).p.sunQuest, 3)
  for (const [i, q] of [
    [4, 3],
    [9, 4],
  ]) {
    await checkpoint(i, q)
    await prompt('Enter the')
    await go('#interact')
    await prompt('Return to Veyra')
    assert.equal(orsavaZone((await snap()).p.x), stops[i + 1].zone)
    await go('#interact')
    await prompt('Enter the')
    assert.equal(orsavaZone((await snap()).p.x), 0)
  }
  await checkpoint(6, 3)
  await prompt('Turn west mirror')
  await go('#interact')
  assert.deepEqual((await snap()).s.mirrors, [1, 2])
  await go('#interact')
  assert.deepEqual((await snap()).s.mirrors, [2, 2])
  for (const [i, q, text] of [
    [8, 3, 'Many-Faced'],
    [11, 4, 'Azra'],
  ]) {
    await checkpoint(i, q)
    await prompt('Awaken')
    await go('#interact')
    await page.waitForSelector('#zone:has-text("' + text + '")')
    assert.equal((await snap()).boss.sunBoss, stops[i].zone)
    await shot('boss-' + i)
    await go('#radar')
    await fits()
    await shot('chart-' + i)
    await go('#panel .close')
  }
  await checkpoint(1, 5)
  await go('#interact')
  await click('sun:1')
  assert.equal((await snap()).p.sunQuest, 6)
  assert.ok((await snap()).p.sunMantle)
  await page.close()
  console.log('Passed Veyra, both dungeon gates, mirrors, both summons, charts and mantle', name)
}

try {
  mkdirSync('test-results', { recursive: true })
  await once(server.stdout, 'data')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  await tour(false)
  await tour(true)
  assert.deepEqual(errors, [])
  console.log('Passed Orsava desktop and touch checks.')
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: 'test-results/dd018-orsava-failure.jpg' })
  console.error(errors)
  throw error
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
