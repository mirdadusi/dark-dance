// Test the real settings flow without a game server, account or report upload.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { validReport } from '../src/net/diagnostics.js'

const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  logLevel: 'error',
})
let browser
try {
  await server.listen()
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  for (const locale of ['en-US', 'cs-CZ']) {
    const page = await browser.newPage({
      locale, viewport: { width: 1097, height: 659 }, isMobile: true, hasTouch: true,
      userAgent: 'Mobile Chrome', serviceWorkers: 'block',
    })
    const errors = []
    let posts = 0
    page.on('pageerror', e => errors.push(e.message))
    await page.route('**/*', route => {
      if (route.request().method() === 'POST') {
        posts++
        return route.abort()
      }
      if (route.request().url().endsWith('/realm-status'))
        return route.fulfill({ json: { diagnostics: true } })
      return route.continue()
    })
    await page.addInitScript(disable => {
      localStorage.setItem('dd.settings', JSON.stringify({ quality: .75, shadow: 0 }))
      const get = WebGL2RenderingContext.prototype.getExtension
      WebGL2RenderingContext.prototype.getExtension = function (name) {
        if (disable && name === 'EXT_disjoint_timer_query_webgl2') return null
        return get.call(this, name)
      }
    }, locale === 'en-US')
    const diagnostics = async () => {
      await page.click('[data-do=pause]')
      await page.click('#panel [data-do=settings]')
      await page.click('#panel [data-do=diagnostics]')
      await page.waitForSelector('#diagnosticActions')
    }
    const report = () => page.textContent('#diagnosticPayload')
    await page.goto(server.resolvedUrls.local[0])
    await page.click('.gateway [data-do=enter]')
    await page.waitForSelector('#heroName')
    await page.waitForSelector('#loading', { state: 'hidden' })
    await diagnostics()
    const menuReport = await report()
    assert.match(await page.textContent('#profileToggle'), locale === 'en-US' ? /Start measuring/ : /Spustit měření/)
    await page.click('#profileToggle')
    assert.equal(await report(), menuReport)
    assert.ok(!await page.isChecked('#diagnosticConsent') && await page.isDisabled('#sendDiagnostics'))
    await page.click('.diagnostic [data-do=back]')
    await page.click('#panel [data-do=done]')
    await page.click('#panel [data-do=done]')
    await page.keyboard.down('w')
    await page.waitForTimeout(1700)
    await page.keyboard.up('w')
    await diagnostics()
    const activeReport = await report()
    assert.ok(validReport(JSON.parse(activeReport)))
    assert.ok(!/jitter|gpu|profile|hitches|sceneMs/i.test(activeReport))
    await page.click('#profileToggle')
    assert.equal(await report(), activeReport)
    assert.ok(await page.isDisabled('#sendDiagnostics'))
    const summary = await page.innerText('#profileResults')
    assert.match(summary, locale === 'en-US' ? /Scene preparation/ : /Příprava scény/)
    for (const label of (locale === 'en-US'
      ? ['Frame p99', 'Camera and world', 'Characters and monsters', 'Effects and labels', 'Scene matrices', 'draw calls', 'textures']
      : ['99. percentil', 'Kamera a svět', 'Postavy a nestvůry', 'Efekty a popisky', 'Matice scény', 'příkazy', 'textury']))
      assert.ok(summary.includes(label), label)
    // The existing rolling report has separate draw and triangle counts.
    assert.ok(!/geometries|textures|transforms|resources|castsObserved/.test(activeReport))
    if (locale === 'en-US') assert.match(summary, /No GPU timings available/)
    assert.ok(await page.locator('#profileResults dd').count() >= 4)
    await page.setViewportSize({ width: 320, height: 568 })
    assert.ok(await page.locator('#panel').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    await page.click('#profileToggle')
    assert.equal(await page.locator('#profileResults dd').count(), 0)
    assert.equal(posts, 0)
    assert.deepEqual(errors, [])
    console.log(locale, summary.replaceAll('\n', ' '))
    await page.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
