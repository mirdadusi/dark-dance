import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { createWorld, join, saveWorld } from '../src/core/sim.js'

const port = process.env.TEST_PORT || '4789'
const root = 'http://127.0.0.1:' + port
const dataDir = mkdtempSync(pathJoin(tmpdir(), 'velthrain-browser-'))
let server
async function startServer() {
  server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, VELTHRAIN_DATA_DIR: dataDir, PORT: port, HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  await once(server.stdout, 'data')
}
async function stopServer() {
  if (server?.exitCode === null && server?.signalCode === null) {
    const exit = once(server, 'exit')
    server.kill()
    await exit
  }
}
const errors = []
let offlinePage, refused = 0
let browser
mkdirSync('test-results', { recursive: true })
const shot = (p, name) =>
  p.screenshot({ animations: 'disabled', path: 'test-results/' + name + '.jpg', quality: 94 })
const click = (p, id) => p.click('[data-do="' + id + '"]:visible')
const ready = (page) => page.waitForSelector('#realm', { state: 'visible' })
async function visit(options = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options })
  page.setDefaultTimeout(16000)
  page.on('pageerror', (err) => errors.push(String(err)))
  page.on('console', (msg) => {
    if (page === offlinePage && msg.text().includes("WebSocket connection to 'ws://127.0.0.1:" + port + "/party'") &&
        msg.text().includes('ERR_CONNECTION_REFUSED')) {
      refused++
      return
    }
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('response', (resp) => {
    if (resp.status() >= 400) errors.push(resp.url())
  })
  await page.goto(root + '/?menu=1')
  await page.waitForSelector('.skill', { state: 'attached' })
  await page.evaluate(() => document.fonts.ready)
  return page
}
const expectText = (p, s, pattern) =>
  p.waitForFunction(
    ([s, pattern]) => document.querySelector(s)?.textContent.includes(pattern),
    [s, pattern],
  )
async function testSolo() {
  const p = await visit()
  await shot(p, 'title')
  assert.equal(await p.getAttribute('link[rel=canonical]', 'href'), 'https://relax.inspaired.tech/velthrain/')
  assert.equal(await p.getAttribute('h1', 'aria-label'), 'Velthrain')
  assert.match(await p.locator('.cover').evaluate(el => getComputedStyle(el).backgroundImage), /velthrain\.webp/)
  const viewport = p.viewportSize()
  for (const [width, height] of [[320, 568], [568, 320], [390, 844], [844, 390], [768, 1024], [1440, 900]]) {
    await p.setViewportSize({ width, height })
    const legible = await p.locator('h1').evaluate(mark => {
      const bounds = mark.getBoundingClientRect()
      const ai = mark.querySelector('b')
      return bounds.left >= 0 && bounds.right <= innerWidth && bounds.top >= 0 &&
        bounds.bottom < document.querySelector('nav').getBoundingClientRect().top &&
        ai.textContent === 'AI' && Number(getComputedStyle(ai).fontWeight) > Number(getComputedStyle(mark).fontWeight)
    })
    assert.ok(legible, 'title fits at ' + width + '×' + height)
  }
  await p.setViewportSize(viewport)
  await click(p, 'help')
  await p.click('#licenses > summary')
  assert.equal(await p.getAttribute('#licenses a', 'href'), 'https://github.com/mirdadusi/velthrain')
  for (const [index, file] of ['LICENSE', 'PHILOSOPHY.md', 'THIRD_PARTY_NOTICES.md'].entries()) {
    const section = p.locator('#licenses details').nth(index)
    await section.locator('summary').click()
    const text = section.locator('pre')
    await text.waitFor({ state: 'visible' })
    assert.equal(await text.textContent(), readFileSync(file, 'utf8'))
    await section.locator('summary').click()
  }
  await click(p, 'done')
  console.log('Verified the MIT license, M.I.R.D.A. and all third-party notices in the game')
  await click(p, 'settings')
  await p.fill('#name', 'Aster')
  await click(p, 'done')
  await click(p, 'enter')
  await ready(p)
  await expectText(p, '#heroName', 'Aster')
  await p.waitForTimeout(600)
  await shot(p, 'sanctuary')
  await p.mouse.click(960, 188, { button: 'right' })
  await p.waitForFunction(() => !document.querySelector('#mp').textContent.startsWith('100/'))
  await p.keyboard.down('1')
  await expectText(p, '#level', '2')
  await p.keyboard.up('1')
  await p.keyboard.press('c')
  await click(p, 'talent:0')
  await expectText(p, '#panel', '0 points available')
  await shot(p, 'character')
  await p.keyboard.press('Escape')
  await p.keyboard.press('m')
  await p.waitForSelector('#chart')
  await shot(p, 'world-map')
  await p.keyboard.press('Escape')
  await p.keyboard.press('k')
  assert.equal(await p.locator('.spells .item').count(), 5)
  await p.keyboard.press('Escape')
  await p.keyboard.down('w')
  await p.keyboard.down('d')
  await p.waitForTimeout(410)
  await p.keyboard.press('Space')
  await p.waitForTimeout(160)
  await p.keyboard.up('w')
  await p.keyboard.up('d')
  await p.keyboard.press('q')
  await p.waitForTimeout(200)
  await shot(p, 'frost')
  await p.keyboard.press('Escape')
  await click(p, 'home')
  await expectText(p, '#enter', 'Continue')
  const s = await p.evaluate(() => JSON.parse(localStorage.getItem('dd.solo')).world.players.me)
  assert.equal(s.talents[0], 1)
  assert.ok(Math.hypot(s.x, s.z) > 5)
  await p.reload()
  await expectText(p, '#enter', 'Continue')
  await click(p, 'enter')
  await ready(p)
  await expectText(p, '#level', '2')
  await p.keyboard.press('i')
  await p.waitForSelector('#panel .locker')
  await shot(p, 'equipment')
  await p.keyboard.press('Escape')
  await p.keyboard.press('Escape')
  await click(p, 'home')
  console.log(
    'Passed solo combat, talent allocation, map, spellbook, movement, save, reload and inventory',
  )
  // Regression check for the two terminal states using the public checkpoint format.
  const w = createWorld()
  join(w, 'me', 'Aster')
  w.players.me.hp = 0
  for (const [button, won] of [
    ['revive', false],
    ['restart', true],
  ]) {
    w.won = won
    w.seals.fill(won)
    if (won) w.players.me.hp = 120
    await p.evaluate((s) => localStorage.setItem('dd.solo', JSON.stringify(s)), saveWorld(w))
    await p.reload()
    await expectText(p, '#enter', 'Continue')
    await click(p, 'enter')
    await ready(p)
    await click(p, button)
    await p.waitForSelector('#veil', { state: 'hidden' })
    await expectText(p, '#hp', '120/120')
    await p.keyboard.press('Escape')
    await click(p, 'home')
    const after = await p.evaluate(() => JSON.parse(localStorage.getItem('dd.solo')).world)
    assert.equal(after.won, false)
    assert.equal(after.cycle, won ? 1 : 0)
  }
  await p.close()
  console.log('Passed revival and victory into a harder journey')
}
async function testParty() {
  const a = await visit({ viewport: { width: 1280, height: 800 } })
  const b = await visit({ viewport: { width: 1280, height: 800 } })
  await click(a, 'coop')
  await a.fill('#name', 'Nova')
  await a.check('#conduct')
  await click(a, 'create')
  await ready(a)
  await expectText(a, '#party', '1/8')
  const code = (await a.textContent('#party')).slice(0, 5)
  assert.match(code, /^[A-Z]{5}$/)
  await click(b, 'coop')
  await b.fill('#name', 'Wisp')
  await b.fill('#code', 'IIIII')
  await b.check('#conduct')
  await click(b, 'join')
  await expectText(b, '.notice', 'not found')
  await click(a, 'party')
  const link = await a.inputValue('#invite')
  assert.equal(link, root + '/?party=' + code)
  await a.keyboard.press('Escape')
  await b.goto(link)
  await b.waitForSelector('#code')
  assert.equal(await b.inputValue('#code'), code)
  await b.check('#conduct')
  await click(b, 'join')
  await ready(b)
  await expectText(a, '#party', '2/8')
  await expectText(b, '#party', '2/8')
  await shot(b, 'party')
  await b.keyboard.down('1')
  await expectText(a, '#level', '2')
  await b.keyboard.up('1')
  await expectText(b, '#level', '2')
  await click(a, 'party')
  await expectText(a, '#roster', 'Nova')
  await expectText(a, '#roster', 'Wisp')
  await shot(a, 'roster')
  await a.keyboard.press('Escape')
  await a.keyboard.press('g')
  await a.fill('#clanName', 'Ivory Guard')
  await click(a, 'found')
  await a.waitForSelector('[data-do=leaveClan]')
  await b.keyboard.press('g')
  await b.click('button[data-do^="joinClan:"]')
  await expectText(a, '#panel', '2 online')
  await expectText(b, '#panel', '2 online')
  await shot(a, 'clans')
  await a.keyboard.press('Escape')
  await a.keyboard.press('k')
  await click(a, 'rune:0:1')
  await a.waitForSelector('[data-do="rune:0:1"][aria-pressed=true]')
  await click(a, 'hue:0:3')
  await a.waitForSelector('[data-do="hue:0:3"][aria-pressed=true]')
  await click(a, 'style:0:2')
  await a.waitForSelector('[data-do="style:0:2"][aria-pressed=true]')
  await a.keyboard.press('Escape')
  await a.keyboard.press('h')
  await expectText(a, '#worldTime', 'Day 1')
  assert.equal(await a.locator('[data-do^="rest:"]').count(), 0)
  await a.keyboard.press('Escape')
  await a.keyboard.press('m')
  await click(a, 'travel:1')
  await expectText(a, '#interact', 'Trade with Mara')
  await a.keyboard.press('t')
  await click(a, 'forge')
  const before = Number.parseInt(await a.textContent('#coins'))
  await click(a, 'upgrade:weapon:0')
  await expectText(a, '[data-do="upgrade:weapon:0"] b', '+1')
  await expectText(a, '#coins', String(before - 24) + ' gold')
  await a.keyboard.press('Escape')
  await click(a, 'party')
  await click(a, 'home')
  await expectText(b, '#party', '1/8')
  const level = await a.evaluate(
    (code) => JSON.parse(localStorage.getItem('dd.realms'))[code].level,
    code,
  )
  assert.ok(level >= 2)
  assert.equal(await a.evaluate(() => localStorage.getItem('dd.solo')), null)
  // Keep the host down through the automatic retry window (36 seconds).
  // A short outage and an automatic return are covered in reconnect-browser.
  offlinePage = b
  await stopServer()
  await b.waitForSelector('#loading:not([hidden])')
  await b.waitForSelector('.notice:has-text("disconnected")', { timeout: 42000 })
  offlinePage = undefined
  assert.ok(refused > 0 && refused <= 7, 'Expected bounded retries during the deliberate outage')
  await startServer()
  await a.reload()
  await click(a, 'coop')
  await click(a, 'resume:' + code)
  await ready(a)
  await expectText(a, '#level', String(level))
  await expectText(a, '#heroName', 'Nova')
  await click(b, 'resume:' + code)
  await ready(b)
  await expectText(a, '#party', '2/8')
  await expectText(b, '#heroName', 'Wisp')
  await a.keyboard.press('g')
  await expectText(a, '#panel', 'Ivory Guard')
  await expectText(a, '#panel', '2 online')
  await a.keyboard.press('Escape')
  await a.keyboard.press('k')
  await a.waitForSelector('[data-do="hue:0:3"][aria-pressed=true]')
  await a.waitForSelector('[data-do="rune:0:1"][aria-pressed=true]')
  await a.waitForSelector('[data-do="style:0:2"][aria-pressed=true]')
  await a.keyboard.press('Escape')
  await expectText(a, '#interact', 'Trade with Mara')
  await a.keyboard.press('t')
  await click(a, 'forge')
  await expectText(a, '[data-do="upgrade:weapon:0"] b', '+1')
  await expectText(a, '#coins', String(before - 24) + ' gold')
  await a.close()
  await b.close()
  console.log(
    'Passed invalid-code recovery, two independent browsers, shared XP, clans, saved spells, restart and reconnect',
  )
}
async function testTouch() {
  const p = await visit({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await shot(p, 'portrait')
  await p.tap('#enter')
  await ready(p)
  await p.waitForTimeout(550)
  await shot(p, 'touch')
  await p.tap('.skill:nth-child(2)')
  await p.waitForFunction(() => !document.querySelector('#mp').textContent.startsWith('100/'))
  await p.tap('#radar')
  await p.waitForSelector('#chart')
  await p.tap('.close')
  await p.setViewportSize({ width: 844, height: 390 })
  await p.waitForTimeout(550)
  await shot(p, 'landscape')
  await p.tap('[aria-label="Game menu"]')
  await p.tap('[data-do=home]')
  await p.close()
  console.log('Passed phone orientation, touch casting, world map and pause menu')
}
try {
  await startServer()
  browser = await chromium.launch({
    ...(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' }),
    headless: true,
  })
  await testSolo()
  await testParty()
  await testTouch()
  assert.deepEqual(errors, [])
} finally {
  if (browser) {
    for (const ctx of browser.contexts())
      for (const p of ctx.pages()) await shot(p, 'last-state').catch(() => {})
    await browser.close()
  }
  await stopServer()
  rmSync(dataDir, { recursive: true, force: true })
  if (errors.length) console.error(errors)
}
