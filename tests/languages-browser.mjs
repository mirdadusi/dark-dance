// Run against the current web build and a disposable loopback realm.
import { strict as assert } from 'node:assert'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium, webkit } from 'playwright'
import { attachRooms } from '../src/rooms.js'
import { staticSite } from '../src/server/static-site.js'

const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-languages-web-'))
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
  browser = process.env.WEBKIT_BIN
    ? await webkit.launch({ executablePath: process.env.WEBKIT_BIN })
    : await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })

  const url = 'http://127.0.0.1:' + http.address().port + '/'
  const shot = async (page, name) => {
    if (process.env.DD_CAPTURES) {
      await page.waitForTimeout(420)
      await page.screenshot({ path: 'test-results/dd030-' + name + '.jpg', quality: 92 })
    }
  }
  async function gate(locale, width, height, mobile = false) {
    const page = await browser.newPage({
      locale,
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
    })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (error) => {
      errors.push(error.message)
      console.error(error.message)
    })
    await page.goto(url)
    await page.waitForSelector('.census.ready')
    return page
  }
  async function signup(page, name) {
    await page.fill('#accountName', name)
    await page.fill('#pass', password)
    await page.fill('#passAgain', password)
    await page.check('#conduct')
    await page.click('#accountForm .primary')
    await page.waitForSelector('#heroName:has-text("' + name + '")')
    assert.equal(await page.textContent('#heroName'), name)
  }
  const en = await gate('en-GB', 390, 844, true)
  const cs = await gate('cs-CZ', 1440, 900)
  assert.equal(await en.inputValue('#language'), 'en')
  assert.equal(await cs.inputValue('#language'), 'cs')
  assert.equal(await cs.getAttribute('html', 'lang'), 'cs')
  assert.match(await cs.title(), /^Velthrain/)
  assert.match(await cs.textContent('#heading'), /The Ashen Vale/)
  assert.equal(await cs.textContent('[data-lineage="elf"]'), 'Temný elf')
  await shot(cs, 'cs')
  await en.selectOption('#language', 'cs')
  await en.waitForSelector('html[lang=cs] .census.ready')
  await shot(en, 'cs-phone')
  for (const [width, height] of [
    [390, 844],
    [568, 320],
    [844, 390],
    [834, 1194],
    [1194, 834],
  ]) {
    await en.setViewportSize({ width, height })
    const legible = await en.locator('.gateArt .wordmark').evaluate(mark => {
      const bounds = mark.getBoundingClientRect()
      const heading = document.querySelector('#heading').getBoundingClientRect()
      const ai = mark.querySelector('b')
      return (bounds.right <= heading.left || bounds.bottom <= heading.top) &&
        mark.getAttribute('aria-label') === 'Velthrain' && ai.textContent === 'AI' &&
        Number(getComputedStyle(ai).fontWeight) > Number(getComputedStyle(mark).fontWeight)
    })
    assert.ok(legible, 'gateway wordmark at ' + width + '×' + height)
    const overflow = await en.evaluate(() => {
      const panel = document.querySelector('#panel')
      return panel.scrollWidth - panel.clientWidth
    })
    assert.ok(overflow <= 2, `${width} × ${height} registration overflow ${overflow}px`)
  }
  await en.setViewportSize({ width: 844, height: 390 })
  await en.selectOption('#language', 'en')
  await en.waitForSelector('html[lang=en] .census.ready')
  await signup(cs, 'Friends')
  await cs.waitForSelector('#quest:has-text("Hraješ poprvé")')
  assert.equal(await cs.getAttribute('#leap', 'aria-label'), 'Skok')
  await cs.click('#quest')
  await cs.click('[data-do=beginSteps]')
  await cs.waitForSelector('#quest:has-text("Ujdi 3 m")')
  await cs.keyboard.press('F2')
  await cs.waitForSelector('#panel:has-text("Frost Nova"):has-text("úspěšném krytu")')
  assert.equal(await cs.textContent('#heading'), 'The Cinder Ring')
  await shot(cs, 'cs-ring')
  await cs.keyboard.press('Escape')
  await cs.keyboard.press('m')
  await cs.waitForSelector('#chart')
  await shot(cs, 'cs-map')
  await cs.keyboard.press('Escape')
  for (const [key, label] of [
    ['i', 'Výbava'],
    ['k', 'Kniha kouzel'],
    ['c', 'Síla kouzel'],
    ['h', 'Lov bossů'],
    ['g', 'Klany a hrady'],
    ['j', 'Vesnické'],
    ['l', 'Tržiště'],
  ]) {
    await cs.keyboard.press(key)
    await cs.waitForSelector('#panel:visible')
    const html = await cs.innerText('#panel')
    assert.ok(html.includes(label), key + ' ' + html.slice(0, 120))
    assert.doesNotMatch(
      html,
      /\b(?:quest|game|journey|entry|world|map|labels|notices|status|market|shell)\.\w+|\{\w+\}|undefined/,
    )
    await cs.keyboard.press('Escape')
  }
  await signup(en, 'World')
  assert.equal(await en.getAttribute('#leap', 'aria-label'), 'Jump')
  const note = 'Quest · Victory over World. Přijď do The Cinder Ring!'
  await en.tap('#chatPin')
  await en.fill('#chatInput', note)
  await en.tap('#chatForm button')
  await cs.keyboard.press('Enter')
  await cs.waitForSelector('#chatLog:has-text("Přijď")')
  const received = await cs.textContent('#chatLog')
  assert.ok(received.includes(note) && received.includes('World'), received)
  await cs.click('[data-talk=hide]')
  await en.tap('[data-talk=hide]')
  await cs.keyboard.press('v')
  await cs.click('[data-trade=invite]')
  await en.waitForSelector('body.tradePending')
  await en.tap('#tradeTool')
  await en.tap('[data-trade=accept]')
  await cs.fill('#offerGold', '1')
  await cs.click('[data-trade=offer]')
  await en.waitForSelector('#offerPotions')
  await en.tap('[data-trade=cancel]')
  await cs.keyboard.press('Escape')
  await cs.click('[data-do=pause]')
  await cs.click('#panel [data-do=settings]')
  await cs.selectOption('#language', 'en')
  await cs.click('#applyLanguage')
  await cs.waitForSelector('html[lang=en] .census.ready')
  assert.equal(await cs.inputValue('#accountName'), 'Friends')
  assert.equal(await cs.inputValue('#language'), 'en')
  assert.deepEqual(errors, [])
  console.log(
    'Passed mixed-language realm, unchanged names and chat, guide, map, duel hints, mobile layouts and saved preference.',
  )
} finally {
  await browser?.close()
  stop()
  http.close()
  rmSync(dataDir, { recursive: true, force: true })
}
