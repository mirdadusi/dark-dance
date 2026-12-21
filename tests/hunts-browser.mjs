// Run with node tests/hunts-browser.mjs. Only the starting hero and loot seed
// are prepared. Every action after loading the initial checkpoint uses the UI.
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createWorld, join, saveWorld } from '../src/core/sim.js'
import { clock, huntLanding, hunts } from '../src/core/almanac.js'
import { entrance, WAYPOINTS } from '../src/world/places.js'
import { improvement, rates, scrolls } from '../src/core/rewards.js'

const cwd = fileURLToPath(new URL('../', import.meta.url))
const output = pathJoin(cwd, 'test-results')
mkdirSync(output, { recursive: true })
const data = mkdtempSync(pathJoin(tmpdir(), 'dark-dance-hunts-'))
const port = process.env.HUNTS_TEST_PORT || '4928'
const root = 'http://127.0.0.1:' + port
const server = spawn(process.execPath, ['server.js', '--dev'], {
  cwd,
  env: { ...process.env, HOST: '127.0.0.1', PORT: port, DARK_DANCE_DATA_DIR: data },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const stopped = once(server, 'exit')
let browser, page
const errors = []
const action = (id) => page.locator('[data-do="' + id + '"]:visible').first()
const click = (id) => action(id).click()
const key = (k) => page.keyboard.press(k)
const see = (s, text) =>
  page.waitForFunction(
    ([selector, expected]) => document.querySelector(selector)?.textContent.includes(expected),
    [s, text],
  )
const snapshot = () => page.evaluate(() => JSON.parse(localStorage.getItem('dd.solo')).world)
const hero = async () => (await snapshot()).players.me
const location = async (target) => {
  const { x, z } = await hero()
  assert.deepEqual({ x, z }, { x: target.x, z: target.z })
}
async function shot(name, delay = 350) {
  // Let the menu fade in, or time the frame within a combat animation.
  await page.waitForTimeout(delay)
  await page.screenshot({ path: pathJoin(output, 'hunt-' + name + '.jpg'), quality: 96 })
}
async function closeMenus() {
  for (let i = 0; i < 4 && (await page.isVisible('#veil')); i++) await key('Escape')
  await page.locator('#veil').waitFor({ state: 'hidden' })
}
async function travel(index) {
  await key('m')
  await click('travel:' + index)
  await see('#zone', WAYPOINTS[index].name)
  await location(WAYPOINTS[index])
}
async function resume() {
  await page.reload()
  await see('#enter', 'Continue')
  await page.evaluate(() => document.fonts.ready)
  await click('enter')
  await page.locator('#realm').waitFor()
  await see('#heroName', 'Vael')
}

async function openPage(options = {}) {
  if (page) await page.close()
  page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID|WebGL: INVALID|Shader Error/.test(m.text()))
      errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  await page.goto(root + '/?menu=1')
  await see('#enter', 'Begin')
}

async function begin() {
  await openPage()
  const w = createWorld()
  join(w, 'me', 'Vael', { level: 5, gold: 500, kills: 2 })
  w.lootSeed = 1794
  // Seed once, so reloads later in this test exercise the game's actual save.
  await page.evaluate((save) => localStorage.setItem('dd.solo', JSON.stringify(save)), saveWorld(w))
  await resume()
  await see('#coins', '500 gold')
}

async function restAndHunt() {
  await key('h')
  await page.locator('#worldTime').waitFor()
  for (const boss of hunts) await see('#panel', boss.name)
  await action('rest:0').waitFor()
  assert.ok(await action('scroll:2:0').isDisabled())
  await shot('journal')
  await click('rest:0')
  await page.locator('[data-do="scroll:2:0"]:enabled').waitFor()
  const active = await snapshot()
  assert.equal(clock(active).hour, hunts[0].hour)
  assert.equal(active.enemies.filter((e) => e.hunt === 0).length, 1)
  await see('#worldTime', clock(active).label)
  await shot('active')
  await page.click('.odds summary')
  const rows = page.locator('.odds tbody tr')
  assert.equal(await rows.count(), rates.length)
  for (const [i, chances] of rates.entries()) {
    assert.deepEqual(
      await rows.nth(i).locator('td').allTextContents(),
      ['potion', 'gear', 'scroll'].map((type) => Math.round(chances[type] * 100) + '%'),
    )
  }
  await shot('odds')
  await page.click('.odds summary')
  await click('scroll:2:0')
  await see('#zone', hunts[0].name)
  await location(huntLanding(0))
  assert.deepEqual((await hero()).scrolls, [2, 1, 0])
  await shot('ashwing', 580)
  await key('b')
  await action('scroll:0').waitFor()
  await shot('scrolls')
  await click('scroll:0')
  await see('#zone', WAYPOINTS[0].name)
  await location(WAYPOINTS[0])
  assert.deepEqual((await hero()).scrolls, [1, 1, 0])
  console.log('Passed solo rest, scheduled boss spawn, Hunt and Recall travel')
}

async function shopAndPassage() {
  await travel(1)
  await key('t')
  await click('forge')
  const before = await hero()
  const train = improvement(before, 'training', 0)
  const weapon = improvement(before, 'weapon', 0)
  await click('upgrade:training:0')
  await click('upgrade:weapon:0')
  const upgraded = await hero()
  assert.equal(upgraded.power, before.power + train.step + weapon.step)
  assert.equal(upgraded.gold, before.gold - train.cost - weapon.cost)
  assert.equal(upgraded.training[0], 1)
  assert.equal(upgraded.forged.weapon[0], 1)
  await see('#panel', upgraded.gold + ' gold')
  await see('#panel', upgraded.power + ' power')
  await shot('forge')
  await click('scrollShop')
  await click('stock:0')
  const funded = await hero()
  assert.equal(funded.gold, upgraded.gold - scrolls[0].price)
  assert.deepEqual(funded.scrolls, [2, 1, 0])
  await see('#panel', scrolls[0].name + ' × 2')
  await shot('merchant')
  await closeMenus()
  await travel(3)
  await key('t')
  await see('#interact', 'Return to the Vale')
  await location(entrance(0))
  await key('b')
  await click('passage')
  await action('scroll:1:1').waitFor()
  await shot('passage')
  await click('scroll:1:1')
  await see('#zone', WAYPOINTS[1].name)
  await location(WAYPOINTS[1])
  assert.deepEqual((await hero()).scrolls, [2, 0, 0])
  console.log('Passed merchant training, weapon upgrade, scroll purchase and Passage from a castle')
}

async function customizeAndCast() {
  await travel(0)
  const choices = ['style:1:1', 'hue:1:1', 'rune:1:1']
  await key('k')
  await click('select:1')
  for (const id of choices) await click(id)
  for (const id of choices) assert.equal(await action(id).getAttribute('aria-pressed'), 'true')
  await shot('spellbook')
  await closeMenus()
  await key('Escape')
  await click('home')
  const before = await hero()
  assert.equal(before.styles[1], 1)
  await resume()
  const after = await hero()
  for (const field of ['training', 'forged', 'scrolls', 'gold', 'styles', 'hues', 'runes', 'power']) {
    assert.deepEqual(after[field], before[field])
  }
  assert.equal((await snapshot()).enemies.filter((e) => e.hunt === 0).length, 1)
  await key('k')
  await click('select:1')
  for (const id of choices) assert.equal(await action(id).getAttribute('aria-pressed'), 'true')
  await closeMenus()
  await key('2')
  await page.waitForFunction(
    (max) => parseInt(document.querySelector('#mp').textContent, 10) < max,
    after.maxMp,
  )
  await shot('fireball', 155)
  await page.waitForFunction(
    (gold) => parseInt(document.querySelector('#coins').textContent, 10) > gold,
    after.gold,
  )
  await shot('loot', 610)
  await key('Escape')
  await click('home')
  const saved = await snapshot()
  assert.ok(saved.players.me.gold > before.gold)
  for (const slot of ['weapon', 'potion', 'scroll'])
    assert.ok(
      saved.drops.some((d) => d.slot === slot),
      'Missing ' + slot,
    )
  console.log(
    'Passed animation, rune, hue, save and reload, Fireball kill and three simultaneous loot types',
  )
}

async function midnightAndTouch() {
  // A second browser profile starts with a fresh world and no prepared save.
  await openPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await action('enter').tap()
  await page.locator('#realm').waitFor()
  await page.tap('#sundial')
  await page.locator('#worldTime').waitFor()
  await shot('portrait')
  for (const [i, hunt] of hunts.entries()) {
    await action('rest:' + i).tap()
    await page.locator('[data-do="scroll:2:' + i + '"]:enabled').waitFor()
    assert.equal(clock(await snapshot()).hour, hunt.hour)
  }
  const night = await snapshot()
  assert.equal(clock(night).day, 2)
  assert.equal(night.enemies.filter((e) => e.hunt != null).length, hunts.length)
  await see('#worldTime', 'Night')
  await action('back').tap()
  await see('#huntCount', String(hunts.length))
  await action('scrolls').tap()
  await action('passage').tap()
  assert.equal(await page.locator('[data-do^="travel:"]').count(), WAYPOINTS.length)
  await action('travel:1').tap()
  await see('#zone', WAYPOINTS[1].name)
  assert.equal((await hero()).scrolls[1], 1)
  await shot('mobile')
  await page.setViewportSize({ width: 1440, height: 900 })
  await shot('night', 650)
  await page.tap('#sundial')
  await page.locator('#worldTime').waitFor()
  await shot('midnight')
  console.log(
    'Passed portrait controls, three scheduled hunts, midnight rollover and free waystone travel',
  )
}

try {
  await Promise.race([
    once(server.stdout, 'data'),
    stopped.then(([code]) => {
      throw new Error('Dev server exited ' + code)
    }),
  ])
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  await begin()
  await restAndHunt()
  await shopAndPassage()
  await customizeAndCast()
  await midnightAndTouch()
  assert.deepEqual(errors, [])
} catch (error) {
  if (page && !page.isClosed()) await shot('last-state').catch(() => {})
  if (errors.length) console.error(errors)
  throw error
} finally {
  if (browser) await browser.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
