// Test the real settings flow without a game server, account or report upload.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer, preview } from 'vite'
import { validReport } from '../src/net/diagnostics.js'

// TABLET_MINUTE=1 runs the full local stopwatch on the production bundle.
const minute = process.env.TABLET_MINUTE === '1'
const server = minute ? await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' }) : await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  logLevel: 'error',
})
let browser
try {
  if (!minute) await server.listen()
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  for (const locale of minute ? ['en-US'] : ['en-US', 'cs-CZ']) {
    const page = await browser.newPage({
      locale, viewport: { width: 1097, height: 659 }, isMobile: true, hasTouch: true, deviceScaleFactor: minute ? 1.75 : 1,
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
    await page.addInitScript(({ disable, minute }) => {
      localStorage.setItem('dd.settings', JSON.stringify({ quality: .75, shadow: 0, adaptive: minute ? false : undefined }))
      const get = WebGL2RenderingContext.prototype.getExtension
      WebGL2RenderingContext.prototype.getExtension = function (name) {
        if (disable && name === 'EXT_disjoint_timer_query_webgl2') return null
        return get.call(this, name)
      }
    }, { disable: !minute && locale === 'en-US', minute })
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
    if (minute) await tabletRoute(page)
    else {
      await page.keyboard.down('w')
      await page.waitForTimeout(1700)
      await page.keyboard.up('w')
    }
    await diagnostics()
    const activeReport = await report()
    assert.ok(validReport(JSON.parse(activeReport)))
    assert.ok(!/jitter|gpu|profile|hitches|sceneMs/i.test(activeReport))
    if (minute) assert.match(await page.textContent('#profileToggle'), /Measure again/)
    else await page.click('#profileToggle')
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
    if (minute) assert.match(summary, /^60(?:\.\d)? s/)
    else if (locale === 'en-US') assert.match(summary, /No GPU timings available/)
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

async function tabletRoute(page) {
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ id: 1, x, y }],
  })
  const start = performance.now()
  const until = time => page.waitForTimeout(Math.max(0, start + time - performance.now()))
  await until(10000)
  await touch('touchStart', 540, 340)
  // Return to the original heading before steering west towards Rookhaven.
  for (let i = 1; i <= 300; i++) {
    await until(10000 + i * 50)
    await touch('touchMove', 540 + Math.sin(i * Math.PI / 75) * 295, 340)
  }
  await touch('touchEnd')
  const stick = await page.locator('#walk').boundingBox()
  // Keep the new solo mage near Sanctuary instead of walking unprotected
  // into Thornwood before the casting part of the test.
  const steer = (type, sign) => touch(type, stick.x + (.5 - .11 * sign) * stick.width,
    stick.y + (.5 + .03 * sign) * stick.height)
  await steer('touchStart', 1)
  await page.waitForFunction(() => !!document.querySelector('#walk span').style.transform)
  for (let i = 1; i < 10; i++) {
    await until(25000 + i * 2000)
    await steer('touchMove', i % 2 ? -1 : 1)
  }
  await until(45000)
  await touch('touchEnd')
  console.log('After steering', await page.innerText('#zone'))
  for (let i = 0; i < 6; i++) {
    await until(45000 + i * 2500)
    assert.ok(await page.locator('#veil').isHidden(), 'A panel interrupted the spell check')
    await page.locator('#actions .skill').nth(i % 3).tap({ timeout: 3000 })
    await touch('touchStart', 540, 340)
    for (let j = 1; j <= 20; j++) {
      await until(45000 + i * 2500 + 300 + j * 70)
      await touch('touchMove', 540 + j * 6, 340)
    }
    await touch('touchEnd')
  }
  await until(61000)
  assert.deepEqual(await page.locator('#realm').evaluate(c => [c.width, c.height]), [822, 494])
}
