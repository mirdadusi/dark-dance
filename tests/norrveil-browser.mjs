import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createWorld, join as mage, saveWorld } from '../src/core/sim.js'
import { atRidge } from '../src/expeditions/norrveil/norrveil.js'
import { northZone, beacons } from '../src/expeditions/norrveil/norrveil-plan.js'

const data = mkdtempSync(join(tmpdir(), 'dark-dance-norrveil-'))
const port = process.env.NORRVEIL_TEST_PORT || '4983'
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
    await page.screenshot({ path: 'test-results/dd019-norrveil-' + label + '-' + name + '.jpg', quality: 92 })
  }
  const fits = async () =>
    assert.ok(await page.locator('#panel').evaluate((p) => p.scrollWidth <= p.clientWidth + 1))
  const snap = async () =>
    page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      const w = JSON.parse(localStorage.getItem('dd.solo')).world
      return { p: w.players.me, boss: w.enemies.find((e) => e.northBoss), s: w.norrveil }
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
    await click('guide:ice' + id)
    await prompt(text)
  }
  await page.goto('http://127.0.0.1:' + port + '/')
  await go('.mageChoice [data-lineage="dwarf"]')
  await go('.mageChoice [data-appearance="woman"]')
  await fits()
  await shot('gate')
  await go('.gateway [data-do=enter]')
  if (!touch) await page.mouse.move(30, 320)
  await page.waitForSelector('#heroName')
  assert.equal((await snap()).p.dwarf, true)
  assert.equal((await snap()).p.appearance, 'woman')
  await go('#hero')
  await click('appearance')
  await shot('dwarf')
  await go('.mirror [data-appearance="man"]')
  await go('.mirror [data-light="dawn"]')
  await fits()
  await shot('mirror')
  await go('#keepAppearance')
  await go('#panel .close')
  assert.equal((await snap()).p.appearance, 'man')
  assert.equal((await snap()).p.dwarf, true)
  await go('#radar')
  await go('.northCross')
  await prompt('icebreaker to Norrveil')
  assert.ok(atRidge((await snap()).p))
  await go('#interact')
  await prompt('Return to Stormglass Ridge')
  assert.equal(northZone((await snap()).p.x), 0)
  await shot('landing')
  await go('#radar')
  await page.waitForSelector('.northLog')
  await fits()
  await shot('map')
  await click('guide:ice1')
  await prompt('Talk to Navigator')
  await go('#interact')
  await page.waitForSelector('.northStory canvas')
  await fits()
  await shot('yrsa')
  await click('north:1')
  assert.equal((await snap()).p.northQuest, 1)
  await page.reload()
  await go('.gateway [data-do=enter]')
  if (!touch) await page.mouse.move(30, 320)
  await prompt('Talk to Navigator')
  assert.equal((await snap()).p.dwarf, true)
  assert.equal((await snap()).p.northQuest, 1)
  await reach(0, 'Return to Stormglass Ridge')
  await go('#interact')
  await prompt('icebreaker to Norrveil')
  assert.ok(atRidge((await snap()).p))
  console.log('Passed lineage choice, mirror, icebreaker, quest, walking and reload', name)
  if (touch) await page.setViewportSize({ width: 844, height: 390 })
  // Restored checkpoints isolate each interaction from walking and combat time.
  // Normal movement and both full fights are covered by norrveil.test.js.
  const checkpoint = async (i, q) => {
    const w = createWorld()
    const p = mage(w, 'me', 'Isolde', {
      level: 25,
      appearance: 'woman',
      dwarf: true,
      northQuest: q,
      version: 2,
      armors: [7],
      weapons: [7],
    })
    Object.assign(p, { x: beacons[i].x, z: beacons[i].z })
    w.norrveil.renew = [900, 900, 900]
    if (i === 9) w.norrveil.organ = 3
    if (i === 15) w.norrveil.lantern.stand = w.norrveil.lantern.nearest = 2
    await enter(w)
  }
  await checkpoint(3, 2)
  await prompt('Talk to Organist')
  await go('#interact')
  await page.waitForSelector('.northStory canvas')
  await fits()
  await shot('torven')
  await click('north:3')
  assert.equal((await snap()).p.northQuest, 3)
  for (const [i, q] of [
    [4, 3],
    [10, 4],
  ]) {
    await checkpoint(i, q)
    await prompt('Enter the')
    await go('#interact')
    await prompt('Return to Skallvik')
    assert.equal(northZone((await snap()).p.x), beacons[i + 1].zone)
    await go('#interact')
    await prompt('Enter the')
    assert.equal(northZone((await snap()).p.x), 0)
  }
  await checkpoint(6, 3)
  await prompt('Play Moon')
  await go('#interact')
  await reach(8, 'Play Sun')
  await go('#interact')
  await reach(7, 'Play Star')
  await go('#interact')
  assert.equal((await snap()).s.organ, 3)
  await checkpoint(12, 4)
  await prompt('Lift the star lantern')
  await go('#interact')
  assert.equal((await snap()).s.lantern.carrier, 'me')
  await reach(13, 'Set the star lantern')
  await go('#interact')
  assert.equal((await snap()).s.lantern.stand, 1)
  for (const [i, q, text] of [
    [9, 3, 'Cantor'],
    [15, 4, 'Hadrun'],
  ]) {
    await checkpoint(i, q)
    await prompt('Awaken')
    await go('#interact')
    await page.waitForSelector('#zone:has-text("' + text + '")')
    assert.equal((await snap()).boss.northBoss, beacons[i].zone)
    await shot('boss-' + i)
    await go('#radar')
    await fits()
    await shot('chart-' + i)
    await go('#panel .close')
  }
  await checkpoint(3, 5)
  await go('#interact')
  await click('north:3')
  assert.equal((await snap()).p.northQuest, 6)
  assert.ok((await snap()).p.starMantle)
  await page.close()
  console.log('Passed Skallvik, both dungeon gates, organ and relay, both summons, charts and mantle', name)
}

try {
  mkdirSync('test-results', { recursive: true })
  await Promise.race([
    once(server.stdout, 'data'),
    stopped.then(([code]) => {
      throw new Error('Test server exited during startup with code ' + code)
    }),
  ])
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  await tour(false)
  await tour(true)
  assert.deepEqual(errors, [])
  console.log('Passed Norrveil desktop and touch checks.')
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: 'test-results/dd019-norrveil-failure.jpg' })
  console.error(errors)
  throw error
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
