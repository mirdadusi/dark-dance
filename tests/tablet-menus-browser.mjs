// Exercise touch input and authoritative school enrolment against a disposable
// online realm. Count frames instead of asserting wall-clock latency on CI.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium, webkit } from 'playwright'
import { attachRooms } from '../src/rooms.js'
import { staticSite } from '../src/server/static-site.js'
import { admitCitizens, indexCitizens } from '../src/server/citizens.js'
import { depart, partyStore } from '../src/server/party-store.js'

const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-tablet-'))
const serve = staticSite(resolve('dist'))
const http = createServer((req, res) => {
  if (req.url === '/realm-status') return res.end(JSON.stringify(http.realmStatus()))
  return serve(req, res)
})
let browser, stop
try {
  const name = 'Tamarack', password = randomUUID()
  const store = partyStore(dataDir)
  const room = store.realm()
  room.members = new Set()
  indexCitizens(room)
  const { id, hash } = await admitCitizens()(room, { ip: '::1', ws: { readyState: 1 } },
    { action: 'register', name, password, conduct: true }, () => true)
  Object.assign(room.world.players[id], { level: 10, gold: 0 })
  depart(room, id, hash)
  store.save(room)
  stop = attachRooms(http, { dataDir })
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  browser = process.env.WEBKIT_BIN ? await webkit.launch({ executablePath: process.env.WEBKIT_BIN }) :
    await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const errors = []
  const page = await browser.newPage({
    locale: 'cs-CZ', isMobile: true, hasTouch: true, deviceScaleFactor: 1.75,
    viewport: { width: 1097, height: 659 }, userAgent: 'Mobile Chrome VelthrainAndroid/0.31.0',
  })
  page.on('pageerror', err => errors.push(err.message))
  page.setDefaultTimeout(16000)
  await page.addInitScript(player => {
    localStorage.setItem('dd.settings', JSON.stringify({ quality: 0.75, shadow: 0, adaptive: false }))
    localStorage.setItem('dd.accountName', JSON.stringify(player))
    const draws = { speaker: 0, realm: 0 }
    const gl = WebGL2RenderingContext.prototype
    const clear = gl.clear
    gl.clear = function (...args) {
      if (this.canvas.id in draws) draws[this.canvas.id]++
      return clear.apply(this, args)
    }
    const times = [], longTasks = []
    if (PerformanceObserver.supportedEntryTypes?.includes('longtask'))
      new PerformanceObserver(list => {
        for (const task of list.getEntries()) if (task.startTime >= opened) longTasks.push(Math.round(task.duration))
      }).observe({ type: 'longtask' })
    let opened = Infinity
    const Context = window.AudioContext
    if (Context) window.AudioContext = class extends Context {
      constructor(...args) {
        super(...args)
        window.audioStarted = true
      }
    }
    document.addEventListener('click', event => {
      const key = event.target.closest('button')?.dataset.do
      if (key !== 'schools' && !key?.startsWith('see:')) return
      const start = performance.now()
      if (key === 'schools') opened = start
      requestAnimationFrame(() => times.push(Math.round(performance.now() - start)))
    }, true)
    window.metrics = () => ({ ...draws, times, longTasks, at: performance.now() })
  }, name)
  await page.goto('http://127.0.0.1:' + http.address().port + '/')
  await page.waitForSelector('.census.ready')
  await page.fill('#pass', password)
  if (await page.locator('#conduct').isVisible()) await page.check('#conduct')
  await page.tap('#accountForm .primary')
  await page.waitForSelector('#heroName')
  await page.waitForSelector('#loading', { state: 'hidden' })
  await page.waitForFunction(() => document.querySelector('#level').textContent === '10')
  const tap = key => page.tap('#panel [data-do="' + key + '"]')
  assert.ok(await page.evaluate(() => !window.AudioContext || window.audioStarted))
  await page.tap('#hero')
  await tap('schools')
  await page.waitForFunction(() => metrics().speaker > 0)
  await page.evaluate(() => {
    window.tabs = document.querySelector('.orderTabs')
    window.portrait = document.querySelector('#speaker')
  })
  const stats = () => page.evaluate(() => metrics())
  const start = await stats()
  await page.waitForTimeout(1100)
  const end = await stats()
  const rate = key => Math.round((end[key] - start[key]) * 1000 / (end.at - start.at))
  for (const i of [1, 4, 0, 5, 2, 1, 3]) {
    const selector = '[data-do="see:' + i + '"]'
    const box = await page.locator(selector).boundingBox()
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    await page.waitForSelector(selector + '[aria-pressed=true]')
  }
  const screen = await page.evaluate(() => {
    const canvas = document.querySelector('#speaker')
    return { width: canvas.width, height: canvas.height, stable: canvas === portrait && tabs.isConnected }
  })
  await page.waitForFunction(() => metrics().times.length === 8)
  console.log({ ...screen, worldClearsPerSec: rate('realm'), portraitClearsPerSec: rate('speaker'),
    clickToNextFrameMs: (await stats()).times, longTasksMs: (await stats()).longTasks })
  const choose = page.locator('[data-do="school:3"]')
  assert.ok(await choose.isEnabled())
  for (const [width, height] of [[658, 395], [860, 510], [1097, 659]]) {
    await page.setViewportSize({ width, height })
    const box = await choose.boundingBox()
    assert.ok(box.y > 0 && box.y + box.height <= height, 'Activation visible without scrolling at ' + width)
    assert.ok(await page.locator('#panel').evaluate(p => p.scrollWidth <= p.clientWidth + 1))
  }
  await choose.tap()
  await choose.waitFor({ state: 'detached' })
  assert.equal(await page.locator('.lesson button:enabled').count(), 0)
  await tap('back')
  await tap('back')
  await page.waitForSelector('#ultimate:not([hidden])')
  await page.waitForFunction(n => metrics().realm > n + 4, (await stats()).realm)
  await page.tap('[data-do=book]')
  await page.evaluate(() => { window.spellTabs = document.querySelector('.spells') })
  for (const spell of [1, 4, 0]) {
    await tap('select:' + spell)
    await page.waitForSelector('[data-do="select:' + spell + '"][aria-pressed=true]')
  }
  assert.ok(await page.evaluate(() => spellTabs.isConnected))
  await page.close()
  for (let i=0; http.realmStatus().online && i<100; i++) await new Promise(resolve => setTimeout(resolve, 20))
  const hero = store.realm().accounts.get(hash).hero
  assert.equal(hero.school, 'storm')
  assert.equal(hero.gold, 0)
  assert.deepEqual(errors, [])
  assert.ok(screen.stable, 'Switching schools must retain the tabs and portrait')
  assert.ok(screen.width <= 456 && screen.height <= 512)
  assert.ok(rate('realm') <= 10 && rate('speaker') <= 16)
} finally {
  await browser?.close()
  stop?.()
  http.close()
  rmSync(dataDir, { recursive: true, force: true })
}
