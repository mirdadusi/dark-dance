// Run on a private host with two isolated solo saves. The first uses three
// weakened enemies so that one actual Nova can complete Ink of the Fallen.
// The second starts with both of Tovan's rewards waiting for collection.
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createWorld, join, saveWorld } from '../src/core/sim.js'
import { WAYPOINTS } from '../src/world/places.js'
import { quests, villagers } from '../src/core/quests.js'

const cwd = fileURLToPath(new URL('../', import.meta.url))
const output = pathJoin(cwd, 'test-results')
mkdirSync(output, { recursive: true })
const data = mkdtempSync(pathJoin(tmpdir(), 'dark-dance-oaths-'))
const port = process.env.OATHS_TEST_PORT || '4935'
const root = 'http://127.0.0.1:' + port
const server = spawn(process.execPath, ['server.js', '--dev'], {
  cwd,
  env: { ...process.env, HOST: '127.0.0.1', PORT: port, DARK_DANCE_DATA_DIR: data },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const stopped = once(server, 'exit')
const errors = []
let browser, page
const action = (id) => page.locator(`[data-do="${id}"]:visible`).first()
const key = (k) => page.keyboard.press(k)
const see = (s, text) => page.locator(s).filter({ hasText: text }).first().waitFor({ state: 'attached' })
const current = () => page.evaluate(() => JSON.parse(localStorage.getItem('dd.solo')).world.players.me)
const name = (i, verb) => page.getByRole('button', { name: verb + ' ' + quests[i].name, exact: true })
async function shot(id, delay = 320) {
  // Time the still after the panel fade, or mid-spell.
  await page.waitForTimeout(delay)
  await page.screenshot({ path: pathJoin(output, 'oath-' + id + '.jpg'), quality: 96 })
}
async function resume() {
  await page.reload()
  await see('#enter', 'Continue')
  await action('enter').click()
  await see('#heroName', 'Vael')
  await page.locator('#realm').waitFor()
}
async function start(world, touch = false) {
  if (page) await page.close()
  page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: touch,
  })
  page.setDefaultTimeout(18000)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID|WebGL: INVALID|Shader Error/.test(m.text()))
      errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  await page.goto(root + '/?menu=1')
  await see('#enter', 'Begin')
  await page.evaluate(
    (snapshot) => localStorage.setItem('dd.solo', JSON.stringify(snapshot)),
    saveWorld(world),
  )
  await resume()
}
async function talk() {
  await see('#zone', 'Rookhaven')
  await page.keyboard.down('a')
  try {
    await see('#interact', 'Talk to Ysra')
  } finally {
    await page.keyboard.up('a')
  }
  await key('t')
  await see('#heading', 'Village Oaths')
}
async function checkJournal() {
  const panel = page.locator('#panel')
  await page.evaluate(() => document.fonts.ready)
  const metrics = await panel.evaluate((el) => ({
    overflow: el.scrollWidth - el.clientWidth,
    images: [...el.querySelectorAll('.oathArt')].filter((s) =>
      getComputedStyle(s).backgroundImage.includes('oaths.webp'),
    ).length,
  }))
  assert.ok(metrics.overflow < 2)
  assert.equal(metrics.images, 6)
}

async function ysra() {
  const w = createWorld()
  const p = join(w, 'me', 'Vael', { level: 5, kills: 2 })
  p.x = WAYPOINTS[1].x
  p.z = WAYPOINTS[1].z
  w.enemies = ['wraith', 'archer', 'knight'].map((kind, i) => {
    const x = (i - 1) * 1.5,
      z = -3
    return {
      ...w.enemies.find((e) => e.kind === kind),
      x,
      z,
      home: { x, z },
      site: -1,
      frozen: 120,
      hp: 1,
    }
  })
  w.lootSeed = 1794
  await start(w)
  await see('#zone', 'Rookhaven')
  await shot('rookhaven')
  await talk()
  await checkJournal()
  await shot('journal')
  for (const i of [0, 1]) await name(i, 'Accept').click()
  assert.deepEqual((await current()).quests, [1, 1, 0, 0])
  await page.locator('.oathFoot button').click()
  await action('travel:0').click()
  await see('#zone', 'Sanctuary')
  await key('q')
  await see('#goal', 'Return to Ysra')
  await key('j')
  await see('.oathEntry', 'Return')
  assert.equal(await name(1, 'Claim').count(), 0)
  assert.equal(await page.locator('.etched').count(), 3)
  await shot('progress')
  await key('Escape')
  // Solo menus pause the clock, so let the combat timer expire before travel.
  await page.waitForFunction(
    () => {
      const p = JSON.parse(localStorage.getItem('dd.solo')).world.players.me
      return p.combat === 0 && p.quests[1] === 8
    },
    undefined,
    { timeout: 45000, polling: 150 },
  )
  await key('m')
  await action('travel:1').click()
  await talk()
  const before = await current()
  await name(1, 'Claim').click()
  const after = await current()
  assert.equal(after.gold, before.gold + quests[1].gold)
  assert.equal(after.armor, 6)
  assert.equal(after.quests[1], -1)
  await see('.oathEntry', 'Fulfilled')
  assert.equal(await name(1, 'Claim').count(), 0)
  await resume()
  await key('i')
  await see('[data-do="armor:6"]', 'Equipped')
  await see('[data-do="armor:6"]', 'Blink heals')
  await page.locator('[data-do="armor:7"]').scrollIntoViewIfNeeded()
  await shot('equipment')
  console.log(
    'Passed villager dialogue, quest acceptance, kill objectives, proximity checks, reward collection and reload',
  )
}

async function tovan() {
  const w = createWorld()
  const p = join(w, 'me', 'Vael', { level: 7, kills: 24, quests: [-1, -1, 4, 4] })
  p.x = villagers[1].x + 2.2
  p.z = villagers[1].z + 1
  await start(w, true)
  await see('#interact', 'Talk to Tovan')
  await page.locator('#interact').tap()
  await see('#heading', 'Village Oaths')
  await checkJournal()
  await shot('mobile')
  for (const i of [2, 3]) await name(i, 'Claim').tap()
  const now = await current()
  assert.deepEqual(now.quests, [-1, -1, -1, -1])
  assert.equal(now.weapon, 7)
  assert.equal(now.armor, 7)
  await page.getByRole('button', { name: 'Close', exact: true }).tap()
  await page.setViewportSize({ width: 1440, height: 900 })
  await resume()
  await see('#zone', 'Alderwick')
  await shot('alderwick')
  await key('m')
  await action('travel:0').click()
  await see('#zone', 'Sanctuary')
  const mana = await page.locator('#mp').innerText()
  await key('5')
  await page.waitForFunction((total) => document.querySelector('#mp').innerText !== total, mana)
  await shot('dawnspike', 120)
  assert.ok((await current()).weapons.includes(7))
  console.log(
    'Passed touch journal, second villager, legendary staff and armor, and Dawnspike animation',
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
  await ysra()
  await tovan()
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
