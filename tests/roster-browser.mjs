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

const dataDir = mkdtempSync(join(tmpdir(), 'dark-dance-roster-web-'))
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
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  })
  page.on('pageerror', (err) => errors.push(err.message))
  const see = (selector, hasText) => page.locator(selector).filter({ hasText }).first().waitFor()
  const fits = async () =>
    assert.ok(await page.locator('#panel').evaluate((panel) => panel.scrollWidth <= panel.clientWidth + 1))
  async function switchMage() {
    await page.tap('[data-do=pause]')
    await page.tap('[data-do=switchMage]')
    await page.waitForSelector('.census.ready')
    assert.equal(await page.inputValue('#accountName'), 'Juniper')
    await page.fill('#pass', password)
    await page.tap('#chooseCharacters')
    await page.waitForSelector('[data-mage-slot="0"]')
    await fits()
    assert.equal(http.realmStatus().online, 0)
  }
  await page.goto('http://127.0.0.1:' + http.address().port + '/')
  await page.waitForSelector('.census.ready')
  await page.fill('#accountName', 'Juniper')
  await page.fill('#pass', password)
  await page.fill('#passAgain', password)
  await page.check('#conduct')
  await page.tap('#accountForm .primary')
  await see('#heroName', 'Juniper')
  await switchMage()
  await page.tap('#addCharacter')
  await page.tap('[data-lineage=elf]')
  await page.tap('[data-appearance=woman]')
  await fits()
  await page.fill('#characterName', 'juniper')
  await page.tap('#newCharacter .primary')
  await see('.notice', 'taken')
  assert.equal(await page.inputValue('#characterName'), 'juniper')
  await page.fill('#characterName', 'SilverAsh')
  await page.tap('#newCharacter .primary')
  await see('#heroName', 'SilverAsh')
  await page.waitForSelector('#hero .portrait [data-appearance="elf-woman"]')
  await switchMage()
  await see('[data-mage-slot="1"][aria-current=true]', 'SilverAsh')
  await page.setViewportSize({ width: 844, height: 390 })
  await fits()
  await page.tap('.gateway [data-do=login]')
  await page.waitForSelector('.census.ready')
  assert.equal(await page.inputValue('#accountName'), 'Juniper')
  assert.equal(await page.inputValue('#pass'), '')
  await page.fill('#pass', password)
  await page.tap('#chooseCharacters')
  await page.tap('[data-mage-slot="0"]')
  await see('#heroName', 'Juniper')
  assert.deepEqual(errors, [])
  console.log(
    'Passed portrait and landscape roster, name retry, alternate appearance, sign-out and original character restore.',
  )
} finally {
  await browser?.close()
  stop()
  http.close()
  rmSync(dataDir, { recursive: true, force: true })
}
