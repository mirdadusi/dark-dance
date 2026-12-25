// Run on a local production build. Chromium supplies real page zoom. The
// WebKit run replays viewport and visibility changes and uses real touch taps.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync, mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { chromium, webkit } from 'playwright'
import { staticSite } from '../src/server/static-site.js'

const assets = staticSite(resolve(process.argv[2] || 'dist'))
const http = createServer((req, res) => {
  if (req.url === '/realm-status') return res.end(JSON.stringify({ available: true, online: 0, capacity: 200 }))
  return assets(req, res)
})
const safari = process.env.WEBKIT_BIN
let browser
try {
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  browser = safari ? await webkit.launch({ executablePath: safari }) :
    await chromium.launch({
      channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
      ignoreDefaultArgs: ['--disable-back-forward-cache'],
    })
  const context = await browser.newContext({
    locale: safari ? 'cs-CZ' : 'en-US',
    viewport: { width: 1366, height: 1024 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(25000)
  await page.addInitScript(mock => {
    if (location.protocol === 'about:') return
    localStorage.setItem('dd.settings', JSON.stringify({ quality: 1, adaptive: false }))
    if (mock) {
      // Desktop WebKit automation lacks a page-scale command.
      const viewport = window.visualViewport
      window.replayZoom = (scale, x, y, notify = true) => {
        for (const [k, value] of Object.entries({
          scale, width: innerWidth / scale, height: innerHeight / scale,
          pageLeft: x, pageTop: y, offsetLeft: x, offsetTop: y,
        })) Object.defineProperty(viewport, k, { value, configurable: true })
        if (notify) {
          viewport.dispatchEvent(new Event('resize'))
          viewport.dispatchEvent(new Event('scroll'))
        }
      }
    }
  }, !!safari)
  await page.goto('http://127.0.0.1:' + http.address().port + '/')
  await page.waitForSelector('.census.ready')
  await page.click('.gateway [data-do=enter]')
  await page.waitForSelector('#heroName')
  await page.waitForSelector('#loading', { state: 'hidden' })
  const cdp = !safari && await page.context().newCDPSession(page)
  const scalePage = async scale => {
    if (cdp) await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: scale })
    else await page.evaluate(n => window.replayZoom(n, n > 1 ? 270 : 0, n > 1 ? 186 : 0), scale)
    await page.waitForFunction(n => Math.abs(visualViewport.scale - n) < .02, scale)
  }
  async function check(phase) {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const data = await page.evaluate(() => {
      const v = visualViewport
      const clipped = []
      for (const node of document.querySelectorAll('#walk,#leap,#hud [data-do=pause],#openVista,.skill')) {
        const r = node.getBoundingClientRect()
        if (!r.width || !r.height || r.left < v.offsetLeft - 1 || r.right > v.offsetLeft + v.width + 1 ||
            r.top < v.offsetTop - 1 || r.bottom > v.offsetTop + v.height + 1)
          clipped.push(node.id || node.className)
      }
      const canvas = document.querySelector('#realm')
      return { clipped, scale: v.scale, buffer: [canvas.width, canvas.height], stick: document.querySelector('#walk span').style.transform }
    })
    console.log(phase, JSON.stringify(data))
    assert.deepEqual(data.clipped, [], phase)
    return data
  }
  const position = () => page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    const { x, z } = JSON.parse(localStorage.getItem('dd.solo')).world.players.me
    return [x, z]
  })
  async function dragStick() {
    const box = await page.locator('#walk').boundingBox()
    const x = box.x + box.width * .86, y = box.y + box.height * .5
    if (cdp) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    } else {
      await page.mouse.move(x, y)
      await page.mouse.down()
    }
    await page.waitForFunction(() => !!document.querySelector('#walk span').style.transform, null, { timeout: 3000 })
    return { x, y, id: 1 }
  }
  const lift = () => cdp ? cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) : page.mouse.up()
  const first = await check('landscape')
  if (cdp) {
    // One finger steering while two camera contacts spread apart.
    const stick = await dragStick()
    for (const [type, span] of [['touchStart', 48], ['touchMove', 95], ['touchMove', 144]]) {
      const touchPoints = [stick, { id: 2, x: 690 - span, y: 460 }, { id: 3, x: 690 + span, y: 460 }]
      await cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    }
    const pinched = await check('camera pinch while steering')
    assert.ok(pinched.stick && pinched.scale === 1)
    await lift()
  }
  await dragStick()
  await scalePage(2)
  const zoomed = await check('2x during movement')
  assert.deepEqual(zoomed.buffer, first.buffer, 'browser zoom resized the drawing buffer')
  assert.equal(zoomed.stick, '', 'old movement should stop when the surface shifts')
  await lift()
  assert.equal(await page.evaluate(() => document.querySelector('#realm').dispatchEvent(
    new Event('gesturestart', { cancelable: true, bubbles: true }))), false)
  assert.equal(await page.evaluate(() => document.querySelector('#panel').dispatchEvent(
    new Event('gesturestart', { cancelable: true, bubbles: true }))), true)
  const before = await position()
  await dragStick()
  await page.waitForTimeout(380)
  await lift()
  const after = await position()
  assert.ok(Math.hypot(after[0] - before[0], after[1] - before[1]) > .3, 'movement did not resume')
  await page.tap('#hud [data-do=pause]')
  const restore = page.locator('#panel [data-do=restoreView]')
  assert.equal(await restore.textContent(), safari ? 'Obnovit kameru a ovládání' : 'Restore camera and controls')
  await restore.tap()
  await page.waitForSelector('#veil', { state: 'hidden' })
  await check('menu recovery')
  if (cdp) {
    mkdirSync('test-results', { recursive: true })
    await page.screenshot({ path: 'test-results/tablet-zoom-recovered.png', scale: 'css' })
  }
  // A page put into the back/forward cache need not deliver a pointerup.
  await dragStick()
  await page.evaluate(() => {
    for (const type of ['pagehide', 'pageshow'])
      window.dispatchEvent(new PageTransitionEvent(type, { persisted: true }))
  })
  assert.equal((await check('page restoration replay')).stick, '')
  await lift()
  if (cdp) {
    // Headless Chromium changes focus across tabs but can keep both visible.
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false })
    await dragStick()
    const other = await context.newPage()
    await other.bringToFront()
    assert.equal(await page.evaluate(() => document.hasFocus()), false)
    await page.bringToFront()
    await other.close()
    assert.equal((await check('tab focus returned')).stick, '')
    await lift()
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true })
  }
  // Check a separate suspension with the same page restored from history.
  // Verify the pause before lifting the contact, then move with a fresh press.
  await dragStick()
  if (cdp) {
    await page.evaluate(() => {
      window.lifecycle = []
      for (const event of ['freeze', 'resume', 'visibilitychange'])
        document.addEventListener(event, e => lifecycle.push(e.type === 'visibilitychange' ? document.visibilityState : e.type))
    })
    await page.goto('about:blank')
    await page.goBack({ waitUntil: 'commit' })
    const events = await page.evaluate(() => window.lifecycle)
    console.log('Chromium history restoration', events)
    assert.deepEqual(events, ['hidden', 'freeze', 'resume', 'visible'])
  } else {
    // Desktop WebKit has no CDP lifecycle command. Move the visible area
    // silently while hidden so only visibilitychange can recover the layout.
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      document.dispatchEvent(new Event('visibilitychange'))
      window.replayZoom(2, 410, 304, false)
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    })
    console.log('WebKit tab visibility and pan replay')
  }
  await page.waitForSelector('#panel [data-do=restoreView]')
  assert.equal((await check('paused on tab return')).stick, '')
  await lift()
  await check('released after tab return')
  assert.ok(await restore.isVisible(), 'lifting the old contact dismissed the pause menu')
  await page.tap('#panel [data-do=done]')
  await page.waitForSelector('#veil', { state: 'hidden' })
  assert.deepEqual((await check('tab resumed')).buffer, first.buffer)
  const resumed = await position()
  await dragStick()
  await page.waitForTimeout(380)
  await lift()
  const walked = await position()
  assert.ok(Math.hypot(walked[0] - resumed[0], walked[1] - resumed[1]) > .3, 'movement did not resume after tab return')
  await page.setViewportSize({ width: 1024, height: 1366 })
  await scalePage(1.6)
  await check('portrait')
  await page.setViewportSize({ width: 1366, height: 1024 })
  await scalePage(1)
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
  const restored = await check('normal again')
  assert.deepEqual(restored.buffer, first.buffer)
  await page.tap('#actions .skill:nth-child(2)')
  await page.waitForFunction(() => !document.querySelector('#mp').textContent.startsWith('100/'))
  assert.deepEqual(errors, [])
  console.log('Passed movement, cancellation, page zoom, reset, tab return, rotation and casting in', safari ? 'WebKit' : 'Chromium')
} finally {
  await browser?.close()
  http.close()
}
