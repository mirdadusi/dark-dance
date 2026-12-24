// Run against the current web build and a disposable loopback realm.
import { strict as assert } from 'node:assert'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { attachRooms } from '../src/rooms.js'
import { staticSite } from '../src/server/static-site.js'

const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-roster-web-'))
const serve = staticSite(resolve('dist'))
const http = createServer((req, res) => {
  if (req.url === '/realm-status') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    return res.end(JSON.stringify(http.realmStatus()))
  }
  return serve(req, res)
})
const stop = attachRooms(http, { dataDir })
const password = randomUUID()
const errors = []
let browser
try {
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  async function enter(name, phone) {
    const page = await browser.newPage(
      phone
        ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }
        : { viewport: { width: 1440, height: 900 } },
    )
    page.setDefaultTimeout(18000)
    page.on('pageerror', (err) => {
      errors.push(err.message)
      console.error(err.message)
    })
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error(msg.text().slice(-300))
    })
    await page.goto('http://127.0.0.1:' + http.address().port + '/')
    await page.waitForSelector('.census.ready')
    await page.fill('#accountName', name)
    await page.fill('#pass', password)
    await page.fill('#passAgain', password)
    await page.check('#conduct')
    await page.click('#accountForm .primary')
    await page.waitForSelector('#heroName:has-text("' + name + '")')
    return page
  }
  const a = await enter('Shadowfen', false)
  const click = (page, cmd) => page.click('[data-do="' + cmd + '"]:visible')
  const quest = (page, name) => page.waitForSelector('#quest:has-text("' + name + '")')
  const shot = async (name) => {
    if (process.env.DD_CAPTURES)
      await a.screenshot({ path: 'test-results/dd029-' + name + '.jpg', quality: 92 })
  }
  await quest(a, 'New to the Vale')
  await a.click('#quest')
  await click(a, 'beginSteps')
  await quest(a, 'Move')
  await a.keyboard.down('d')
  await quest(a, 'Jump')
  await a.keyboard.up('d')
  await a.keyboard.press('z')
  await quest(a, 'Arc Bolt')
  await shot('jump')
  await a.keyboard.press('1')
  await quest(a, 'Open map')
  await a.keyboard.press('m')
  await a.waitForSelector('#chart')
  await a.keyboard.press('Escape')
  await a.waitForSelector('#quest:not([data-do=tutorial])')
  await click(a, 'pause')
  await click(a, 'settings')
  await a.selectOption('#shadow', '1536')
  await a.selectOption('#resolution', '75')
  await a.waitForFunction(() => document.querySelector('#realm').width < innerWidth)
  await a.selectOption('#resolution', '100')
  await a.keyboard.press('Escape')
  await a.keyboard.press('Escape')
  console.log('Passed guide, jump, cast, map and adjustable resolution.')
  await a.waitForSelector('#leap[data-cool="1"]', { state: 'hidden' })
  await a.keyboard.press('F2')
  await click(a, 'duel:enter')
  if (process.env.DD_CAPTURES) {
    await a.waitForTimeout(1000)
    await shot('entry')
  }
  await a.waitForSelector('#zone:has-text("Cinder Ring")')
  await a.waitForTimeout(2800)
  await shot('ring')
  const b = await enter('Silverbar', true)
  await b.tap('[data-do=pause]')
  await b.tap('#panel [data-do=tutorial]')
  await b.tap('[data-do=skipSteps]')
  await b.tap('[data-do=pause]')
  await b.tap('#panel [data-do=arena]')
  await b.tap('[data-do="duel:enter"]')
  await b.waitForSelector('#zone:has-text("Cinder Ring")')
  await b.tap('#leap')
  await b.waitForSelector('#leap[data-cool="1"]')
  await b.waitForTimeout(850)
  await a.keyboard.press('F2')
  await a.click('[data-do^="duel:ask:"]')
  await b.waitForSelector('#interact:has-text("Review challenge")')
  await b.tap('#interact')
  await b.tap('[data-do^="duel:accept:"]')
  await a.waitForSelector('#boss:visible')
  await a.waitForTimeout(3200)
  await shot('duel')
  await a.keyboard.down('1')
  await b.waitForFunction(
    () =>
      document
        .querySelector('#hp')
        .textContent.split('/')
        .map(Number)
        .reduce((a, b) => a - b) < 0,
  )
  await a.keyboard.up('1')
  await b.tap('#interact')
  await b.tap('[data-do^="duel:yield:"]')
  await a.waitForSelector('#boss', { state: 'hidden' })
  await click(a, 'interact')
  await click(a, 'duel:leave')
  await a.waitForSelector('#zone:not(:has-text("Cinder Ring"))')
  assert.deepEqual(errors, [])
  console.log('Passed two-player public practice, mobile acceptance, damage, yield and return.')
} finally {
  await browser?.close()
  stop()
  http.close()
  rmSync(dataDir, { recursive: true, force: true })
}
