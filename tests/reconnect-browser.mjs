// Cut real loopback TCP connections, then check the next socket's first
// request, baseline and active controls. No real accounts or public host.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { chromium } from 'playwright'
import { attachRooms } from '../src/rooms.js'
import { staticSite } from '../src/server/static-site.js'

const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-return-'))
const assets = staticSite(resolve('dist'))
const http = createServer((req, res) => {
  if (req.url === '/realm-status') return res.end(JSON.stringify(http.realmStatus()))
  return assets(req, res)
})
const stop = attachRooms(http, { dataDir })
let browser, connection
http.on('upgrade', (_req, tcp) => { connection = tcp })
try {
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  for (const citizen of [true, false]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, hasTouch: true })
    const errors = [], requests = [], welcomes = []
    let casts = 0, deltas = 0
    page.on('pageerror', e => errors.push(e.message))
    page.setDefaultTimeout(15000)
    page.on('websocket', ws => {
      let first = true
      ws.on('framesent', ({ payload }) => {
        if (first) requests.push(JSON.parse(payload).type)
        first = false
      })
      ws.on('framereceived', ({ payload }) => {
        const m = JSON.parse(payload)
        if (m.type === 'welcome') welcomes.push(m)
        if (m.patch?.v === 3) deltas++
        if (m.events?.some(e => e[0] === 1 || e.type === 'cast')) casts++
      })
    })
    await page.goto('http://127.0.0.1:' + http.address().port + (citizen ? '/' : '/?online=1'))
    if (citizen) {
      await page.waitForSelector('.census.ready')
      const password = randomBytes(18).toString('base64url')
      await page.fill('#accountName', 'Salix')
      await page.fill('#pass', password)
      await page.fill('#passAgain', password)
    } else await page.fill('#name', 'Salix')
    await page.check('#conduct')
    await page.click(citizen ? '#accountForm button' : '[data-do=create]')
    const ready = async () => {
      await page.waitForSelector('#heroName:has-text("Salix")')
      await page.waitForSelector('#loading', { state: 'hidden' })
    }
    await ready()
    connection.destroy()
    await page.waitForSelector('#loading:not([hidden])')
    await ready()
    assert.deepEqual(requests, citizen ? ['account','resume'] : ['join','join'])
    assert.equal(welcomes.length, 2)
    assert.equal(welcomes[0].id, welcomes[1].id)
    assert.equal(welcomes[0].code, welcomes[1].code)
    if (citizen) {
      const storage = await page.evaluate(() => JSON.stringify([localStorage,sessionStorage]))
      for (const m of welcomes) assert.ok(m.ticket && !storage.includes(m.ticket))
    }
    await page.locator('#actions .skill').first().tap()
    await page.waitForTimeout(700)
    assert.ok(casts > 0)
    if (!citizen) assert.ok(deltas > 0)
    assert.deepEqual(errors, [])
    await page.close()
  }
  console.log('Passed automatic public and party return after TCP cuts, baseline renewal and casting.')
} finally {
  await browser?.close()
  stop()
  http.close()
  rmSync(dataDir, { recursive: true, force: true })
}
