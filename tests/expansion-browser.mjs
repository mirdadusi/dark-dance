// Run directly with node tests/expansion-browser.mjs. This exercises the Vite
// client and keeps multiplayer data and saves out of the user's normal profile.
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as joinPath } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createWorld, join, saveWorld, step, STOCK, WEAPONS, ARMORS } from '../src/core/sim.js'
import {
  CASTLES,
  DUNGEONS,
  INTERIORS,
  VILLAGES,
  WAYPOINTS,
  entrance,
  throne,
  bossPoint,
} from '../src/world/places.js'

const cwd = fileURLToPath(new URL('../', import.meta.url))
const output = joinPath(cwd, 'test-results')
mkdirSync(output, { recursive: true })
const data = mkdtempSync(joinPath(tmpdir(), 'dark-dance-expansion-'))
const port = process.env.EXPANSION_TEST_PORT || '4792'
const root = 'http://127.0.0.1:' + port
const server = spawn(process.execPath, ['server.js', '--dev'], {
  cwd,
  env: { ...process.env, PORT: port, HOST: '127.0.0.1', DARK_DANCE_DATA_DIR: data },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const stopped = once(server, 'exit')
const errors = []
let browser, page
const click = (id) =>
  page
    .locator('[data-do="' + id + '"]:visible')
    .first()
    .click()
const press = (key) => page.keyboard.press(key)
const see = (selector, expected) =>
  page.waitForFunction(
    ([s, t]) => document.querySelector(s)?.textContent.includes(t),
    [selector, expected],
  )
const shot = async (name) => {
  await page.waitForTimeout(280)
  await page.screenshot({ path: joinPath(output, 'new-' + name + '.jpg'), quality: 94 })
}
const checkpoint = () => page.evaluate(() => JSON.parse(localStorage.getItem('dd.solo')).world)
async function enter(snapshot) {
  if (page) await page.close()
  page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(18000)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  if (snapshot)
    await page.addInitScript((s) => localStorage.setItem('dd.solo', JSON.stringify(s)), snapshot)
  await page.goto(root + '/?menu=1')
  await see('#enter', snapshot ? 'Continue' : 'Begin')
  await page.waitForSelector('.skill', { state: 'attached' })
  await page.evaluate(() => document.fonts.ready)
  await click('enter')
  await page.waitForSelector('#realm', { state: 'visible' })
  await see('#heroName', 'Vael')
}
async function travel(index) {
  await press('m')
  await page.waitForSelector('#chart')
  assert.equal(await page.locator('.route').count(), WAYPOINTS.length)
  if (index === 1) await shot('atlas')
  await click('travel:' + index)
  await see('#zone', WAYPOINTS[index].name)
  const { x, z } = (await checkpoint()).players.me
  assert.deepEqual({ x, z }, { x: WAYPOINTS[index].x, z: WAYPOINTS[index].z })
}

async function freshJourney() {
  await enter()
  await see('#coins', '25 gold')
  await press('k')
  await click('select:1')
  await click('hue:1:3')
  await click('rune:1:1')
  await see('.ritual', '135% power')
  for (const id of ['hue:1:3', 'rune:1:1']) {
    assert.equal(await page.getAttribute('[data-do="' + id + '"]', 'aria-pressed'), 'true')
  }
  await shot('spellbook')
  await press('Escape')
  const mage = (await checkpoint()).players.me
  assert.equal(mage.hues[1], 3)
  assert.equal(mage.runes[1], 1)
  for (const [i, v] of VILLAGES.entries()) {
    await travel(i + 1)
    await see('#interact', 'Trade with ' + v.trader)
    await shot('village-' + i)
    await press('t')
    await see('#heading', v.trader)
    assert.equal(await page.locator('.market button').count(), STOCK[i].length)
    await click('buy:0')
    await see('#panel', 4 + i + ' / 5 potions')
    const after = (await checkpoint()).players.me
    assert.equal(after.gold, 25 - (i + 1) * STOCK[i][0].price)
    assert.equal(after.potions, 4 + i)
    if (i === 1) assert.ok(await page.locator('[data-do="buy:0"]').isDisabled())
    if (!i) await shot('merchant')
    await press('Escape')
  }
  console.log('Passed spellbook tuning, atlas, both villages, shop purchases and potion cap')
  for (const [i, place] of INTERIORS.entries()) {
    await travel(3 + i)
    await see('#interact', 'Enter ' + place.name)
    await shot('gate-' + i)
    await press('t')
    await see('#interact', 'Return to the Vale')
    const { x, z } = (await checkpoint()).players.me
    assert.deepEqual({ x, z }, entrance(i))
    await see('#goal', i < 2 ? 'guards remain' : place.boss)
    await shot('interior-' + i)
    await press('m')
    await see('#heading', place.name)
    assert.equal(await page.locator('.route').count(), 0)
    if (i === 0 || i === 2) await shot('floorplan-' + i)
    await click('exit')
    await see('#interact', 'Enter ' + place.name)
  }
  await travel(0)
  await press('Escape')
  await click('home')
  await page.reload()
  await see('#enter', 'Continue')
  await click('enter')
  await see('#coins', '1 gold')
  await press('k')
  await click('select:1')
  await see('.ritual', '135% power')
  assert.equal(await page.getAttribute('[data-do="hue:1:3"]', 'aria-pressed'), 'true')
  await press('Escape')
  await press('2')
  await page.waitForFunction(() => parseInt(document.querySelector('#mp').textContent, 10) < 82)
  await shot('violet-fireball')
  await page.waitForFunction(() => parseInt(document.querySelector('#coins').textContent, 10) > 1)
  await press('m')
  await see('#travelNote', 'after combat')
  assert.equal(await page.locator('.route:disabled').count(), WAYPOINTS.length)
  console.log('Passed both castles, both dungeons, physical entry/exit, floor maps and reload')
}

// Public checkpoint fixtures start at the moment of a claim or a boss defeat.
// Full encounters, including every defender, are covered by expansion.test.js.
function fixture(i) {
  const w = createWorld()
  const p = join(w, 'me', 'Vael', {
    version: 2,
    level: 10,
    gold: 520,
    weapon: 4,
    armor: 4,
    weapons: [0, 1, 2, 3, 4],
    armors: [0, 1, 2, 3, 4],
  })
  for (const action of ['travel:' + (3 + i), 'enter:' + i]) step(w, { me: { action } }, 0.05)
  if (i < CASTLES.length) {
    w.enemies = w.enemies.filter((e) => e.castle !== i)
    Object.assign(p, throne(i))
  } else {
    const d = i - CASTLES.length
    w.enemies = w.enemies.filter((e) => e.dungeon !== d || e.kind === 'warden')
    const boss = w.enemies.find((e) => e.dungeon === d)
    boss.hp = p.power * 4
    boss.yaw = 0
    boss.frozen = 10
    Object.assign(p, bossPoint(d))
    p.z += 5
  }
  return saveWorld(w)
}

async function claimAndEquip() {
  await enter(fixture(0))
  await see('#interact', 'Claim the throne')
  await press('t')
  await see('#goal', 'Held by Vael')
  assert.equal((await checkpoint()).crowns[0].name, 'Vael')
  await shot('throne')
  await press('g')
  await see('.holds', 'Vael')
  await shot('dominion')
  await enter(fixture(3))
  await see('#zone', DUNGEONS[1].boss)
  await shot('dungeon-lord')
  await press('5')
  await see('#goal', 'Cleared')
  await press('i')
  await see('[data-do="weapon:5"]', 'Equipped')
  await see('[data-do="armor:5"]', 'Equipped')
  await shot('legendary')
  for (const [slot, items] of [
    ['weapon', WEAPONS],
    ['armor', ARMORS],
  ]) {
    for (const tier of [4, 5]) {
      const selector = '[data-do="' + slot + ':' + tier + '"]'
      await see(selector, items[tier].name)
      await click(slot + ':' + tier)
      await see(selector, 'Equipped')
      assert.equal((await checkpoint()).players.me[slot], tier)
    }
  }
  assert.equal((await checkpoint()).dungeons[1], true)
  console.log(
    'Passed solo throne claim, dominion, dungeon lord defeat and all four legendary items',
  )
}

try {
  await Promise.race([
    once(server.stdout, 'data'),
    stopped.then(([code]) => {
      throw new Error('Dev server exited ' + code)
    }),
  ])
  browser = await chromium.launch(
    existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' },
  )
  await freshJourney()
  await claimAndEquip()
  assert.deepEqual(errors, [])
} catch (e) {
  if (page && !page.isClosed()) await shot('last-state').catch(() => {})
  if (errors.length) console.error(errors)
  throw e
} finally {
  if (browser) await browser.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
