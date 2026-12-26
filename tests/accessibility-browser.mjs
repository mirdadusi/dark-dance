// Exercise the built UI on loopback. No sign-in, diagnostic upload or remote realm.
import { strict as assert } from 'node:assert'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { chromium, webkit } from 'playwright'
import { staticSite } from '../src/server/static-site.js'

const serve = staticSite(resolve('dist'))
const http = createServer((req, res) => {
  if (req.url === '/realm-status') {
    res.setHeader('content-type', 'application/json')
    return res.end(JSON.stringify({ available: true, online: 0, capacity: 1 }))
  }
  return serve(req, res)
})
const labels = {
  en: {
    menu: 'Game menu', paused: 'Paused', settings: 'Settings', close: 'Close',
    language: 'Language', graphics: 'Graphics', diagnostics: 'Game diagnostics',
    mage: 'Mage name', solo: 'Play solo', sound: 'Toggle sound',
  },
  cs: {
    menu: 'Herní nabídka', paused: 'Pozastaveno', settings: 'Nastavení', close: 'Zavřít',
    language: 'Jazyk', graphics: 'Grafika', diagnostics: 'Diagnostika hry',
    mage: 'Jméno postavy', solo: 'Hrát sólo', sound: 'Zapnout nebo vypnout zvuk',
  },
}
const errors = []
let browser
try {
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  browser = process.env.WEBKIT_BIN
    ? await webkit.launch({ executablePath: process.env.WEBKIT_BIN })
    : await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  for (const [language, words] of Object.entries(labels)) {
    const touch = language === 'cs'
    const page = await browser.newPage({
      locale: touch ? 'cs-CZ' : 'en-US', hasTouch: touch, isMobile: touch,
      viewport: touch ? { width: 1024, height: 768 } : { width: 1280, height: 800 },
    })
    page.setDefaultTimeout(15000)
    page.on('pageerror', error => errors.push(error.message))
    const dialog = page.getByRole('dialog')
    const key = value => page.keyboard.press(value)
    const focused = async selector =>
      assert.equal(await page.evaluate(s => document.activeElement.matches(s), selector), true, selector)
    const closeTarget = async () => {
      if (!touch) return
      const { width, height } = await dialog.locator('.close').evaluate(el => ({
        width: el.offsetWidth, height: el.offsetHeight,
      }))
      assert.ok(width >= 44 && height >= 44, `touch close target ${width} × ${height}`)
    }
    const named = async name => {
      await page.getByRole('dialog', { name, exact: true }).waitFor()
      assert.equal(await dialog.evaluate(el => el.contains(document.activeElement)), true, name + ' owns focus')
      assert.equal(await dialog.getByRole('button', { name: words.close }).first().isVisible(), true)
      await closeTarget()
    }

    await page.goto('http://127.0.0.1:' + http.address().port + '/')
    await page.waitForSelector('.census.ready')
    assert.equal(await page.getAttribute('html', 'lang'), language)
    assert.equal(await dialog.getByRole('textbox', { name: words.mage }).isVisible(), true)
    await closeTarget()
    if (touch) await focused('#panel')
    else await focused('#accountName')
    await key('Escape')
    const sound = page.getByRole('button', { name: words.sound, exact: true })
    assert.equal(await sound.getAttribute('aria-pressed'), 'true')
    if (touch) await sound.tap()
    else await sound.press('Space')
    assert.equal(await sound.getAttribute('aria-pressed'), 'false')
    if (touch) {
      await page.tap('#home [data-do=realmGate]')
      await page.waitForSelector('.census.ready')
      await focused('#panel')
      await dialog.getByRole('button', { name: words.solo, exact: true }).tap()
    } else {
      const settings = page.getByRole('button', { name: words.settings, exact: true })
      await settings.focus()
      await key('Enter')
      await named(words.settings)
      await key('Escape')
      await focused('#home [data-do=settings]')
      await page.click('#enter')
    }
    await page.waitForSelector('#heroName')
    await page.waitForSelector('#loading', { state: 'hidden' })
    const menu = page.getByRole('button', { name: words.menu, exact: true })
    if (touch) await menu.tap()
    else {
      await page.focus('#play [data-do=book]')
      await key('Space')
      await dialog.waitFor()
      await key('Escape')
      await focused('#play [data-do=book]')
      await key('w')
      await key('Space')
      assert.equal(await dialog.isVisible(), false, 'movement returns Space to gameplay')
      await menu.focus()
      await key('Enter')
    }
    await named(words.paused)
    await page.evaluate(() => document.getElementById('hero').focus())
    await focused('#panel')
    assert.ok(await page.locator('#play').evaluate(el => el.inert), 'the HUD behind the modal is inert')
    await key('Shift+Tab')
    await focused('#panel [data-do=home]')
    await key('Tab')
    await focused('#panel .close')
    await key('Shift+Tab')
    await key('Shift+Tab')
    await focused('#panel [data-do=settings]')
    if (touch) await dialog.getByRole('button', { name: words.settings, exact: true }).tap()
    else await key('Enter')
    await named(words.settings)
    for (const name of [words.language, words.graphics])
      assert.equal(await dialog.getByRole('combobox', { name, exact: true }).isVisible(), true, name)
    const diagnostics = dialog.getByRole('button', { name: words.diagnostics, exact: true })
    await diagnostics.focus()
    await key('Enter')
    await named(words.diagnostics)
    await dialog.locator('summary').focus()
    await key('Tab')
    await focused('.diagnostic a')
    await key('Shift+Tab')
    await focused('.diagnostic summary')
    await key('Enter')
    await key('Tab')
    await focused('#diagnosticPayload')
    await key('Escape')
    await named(words.settings)
    await focused('[data-do=diagnostics]')
    if (touch) await dialog.locator('.close').tap()
    else await key('Escape')
    await named(words.paused)
    if (touch) await dialog.locator('.close').tap()
    else {
      await focused('#panel [data-do=settings]')
      await key('Escape')
      await focused('#play [data-do=pause]')
    }
    await menu.waitFor()
    assert.equal(await page.locator('#play').evaluate(el => el.inert), false)
    await page.close()
    console.log(language, 'gateway, play controls, pause, settings and diagnostics passed')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  http.close()
}
