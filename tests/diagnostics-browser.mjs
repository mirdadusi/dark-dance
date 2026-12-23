// Exercise the shipped client and private review tool with a disposable server.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright'
import { validReport } from '../src/net/diagnostics.js'

const safari = process.env.WEBKIT_BIN
const port = safari ? '5136' : '5135'
const origin = 'http://127.0.0.1:' + port
const dir = mkdtempSync(join(tmpdir(), 'velthrain-diagnostics-'))
const env = {
  ...process.env, HOST: '127.0.0.1', PORT: port,
  VELTHRAIN_DATA_DIR: dir, VELTHRAIN_HOST_KEY: '', VELTHRAIN_PUBLIC_URL: '',
  VELTHRAIN_TRUST_PROXY: '0', VELTHRAIN_DIAGNOSTICS: '1',
}
const server = spawn(process.execPath, ['server.js'], { env, stdio: ['ignore', 'pipe', 'inherit'] })
const stopped = once(server, 'exit')
const review = (...args) => execFileSync(process.execPath, ['src/server/diagnostic-review.js', ...args], { env, encoding: 'utf8' })
const posts = [], errors = []
let browser
try {
  await once(server.stdout, 'data')
  browser = safari ? await webkit.launch({ executablePath: safari }) :
    await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const locale = safari ? 'en-US' : 'cs-CZ'
  const page = await browser.newPage({
    locale, viewport: { width: 1097, height: 659 }, hasTouch: true, isMobile: true,
    userAgent: safari ? 'Mobile Safari VelthrainiOS/0.32.0' : 'Mobile Chrome VelthrainAndroid/0.32.0',
  })
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', r => { if (r.method() === 'POST' && r.url().endsWith('/diagnostics')) posts.push(r) })
  await page.context().addCookies([{ name: 'test', value: 'sampleSecret', url: origin }])
  await page.addInitScript(() => {
    // Keep host clipboards untouched and verify that copying is user-initiated.
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async text => { window.copiedReport = text },
    } })
    localStorage.setItem('dd.settings', JSON.stringify({ quality: 0.75, name: 'PrivateMage', unknown: 'sampleSecret' }))
    localStorage.setItem('dd.realms', JSON.stringify({ SECRET: { token: 'sampleSecret' } }))
  })
  const visit = async () => {
    await page.goto(origin + '/?trace=sampleSecret')
    await page.waitForSelector('.census.ready')
  }
  const diagnostics = async () => {
    await page.click('#panel [data-do=diagnostics]')
    await page.waitForSelector('#diagnosticActions')
    assert.ok(await page.isDisabled('#sendDiagnostics'))
    assert.equal(await page.isChecked('#diagnosticConsent'), false)
    assert.match(await page.innerText('#heading'), safari ? /Game diagnostics/ : /Diagnostika hry/)
  }
  const snapshot = () => page.textContent('#diagnosticPayload')
  const noOverflow = async () =>
    assert.ok(await page.locator('#panel').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  const quit = () => page.click('.diagnostic [data-do=back]')
  const report = async () => {
    await page.click('[data-do=pause]')
    await page.click('#panel [data-do=settings]')
    // Let the post-render timing task run before freezing the preview.
    await page.evaluate(() => new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 0)))))
    await diagnostics()
  }
  const submit = async () => {
    await page.check('#diagnosticConsent')
    assert.ok(await page.isEnabled('#sendDiagnostics'))
    await page.click('#sendDiagnostics')
  }

  await visit()
  await page.click('.gateway [data-do=help]')
  await diagnostics()
  const menu = JSON.parse(await snapshot())
  assert.equal(menu.mode, 'menu')
  assert.equal(menu.session, null)
  assert.deepEqual(menu.timeline, [])
  assert.ok(menu.timing.startupMs > 0)
  await page.check('#diagnosticConsent')
  await page.selectOption('#diagnosticIssue', 'loading')
  assert.ok(await page.isDisabled('#sendDiagnostics'))
  await quit()
  assert.equal(posts.length, 0)
  await visit()
  const password = randomBytes(18).toString('base64url')
  await page.fill('#accountName', 'PrivateMage')
  await page.fill('#pass', password)
  await page.fill('#passAgain', password)
  await page.check('#conduct')
  await page.click('#accountForm button')
  await page.waitForSelector('#heroName')
  await page.waitForSelector('#loading', { state: 'hidden' })
  await page.waitForTimeout(2250)
  await report()
  await page.selectOption('#diagnosticIssue', 'graphics')
  await page.click('.diagnostic summary')
  await noOverflow()
  assert.equal(await page.evaluate(() => window.copiedReport), undefined)
  await page.click('#copyDiagnostics')
  assert.equal(await page.evaluate(() => window.copiedReport), await snapshot())
  await page.setViewportSize({ width: 320, height: 568 })
  await noOverflow()
  await page.setViewportSize({ width: 1097, height: 659 })
  await page.click('.diagnostic summary')
  assert.equal(posts.length, 0)
  const raw = await snapshot(), data = JSON.parse(raw)
  assert.ok(validReport(data))
  assert.equal(data.mode, 'online')
  assert.equal(data.issue, 'graphics')
  assert.ok(data.timeline.length >= 2 && data.timeline.at(-1).triangles > 0)
  assert.ok(data.timing.rendererMs > 0 && data.timing.longestGapMs > 0)
  assert.ok(data.session.seconds >= 2)
  assert.ok(data.session.menu.responses >= 1)
  assert.ok(data.session.menu.longestFrameMs > 0)
  assert.match(await page.innerText('#diagnosticSummary'), safari ? /Estimated menu response/ : /Odhad odezvy nabídek/)
  assert.equal(data.graphics.preset, 0.75)
  assert.ok(!raw.includes(password) && !raw.includes('PrivateMage') && !raw.includes('sampleSecret'))
  if (process.env.SHOW_DIAGNOSTICS && !safari) {
    mkdirSync('test-results', { recursive: true })
    await page.setViewportSize({ width: 800, height: 1080 })
    await page.check('#diagnosticConsent')
    await page.locator('#panel').evaluate(el => { el.scrollTop = 0 })
    await page.waitForTimeout(250)
    await page.screenshot({ path: 'test-results/diagnostic-cs.png', scale: 'css' })
    await page.setViewportSize({ width: 1097, height: 659 })
  }
  await submit()
  await page.waitForFunction(() => /[a-f0-9]{16}/.test(document.querySelector('#diagnosticStatus').textContent))
  const id = (await page.innerText('#diagnosticStatus')).match(/[a-f0-9]{16}/)[0]
  assert.equal(posts.length, 1)
  assert.equal(posts[0].postData(), raw)
  const headers = await posts[0].allHeaders()
  assert.equal(headers.cookie, undefined)
  assert.ok(!headers.referer?.includes('sampleSecret'))
  assert.deepEqual(JSON.parse(review('json', id)).report, data)
  assert.ok(review('show', id).includes('triangles'))
  assert.equal(await page.isVisible('#diagnosticActions'), false)
  review('delete', id)
  assert.deepEqual(readdirSync(join(dir, 'diagnostics')), [])
  await quit()
  await page.click('#panel [data-do=done]')
  assert.equal(await page.isVisible('#panel [data-do=settings]'), true)
  await page.close()

  const solo = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  solo.on('pageerror', e => errors.push(e.message))
  await solo.goto(origin)
  await solo.click('.gateway [data-do=enter]')
  await solo.waitForSelector('#heroName')
  await solo.waitForTimeout(800)
  await solo.click('[data-do=pause]')
  await solo.click('#panel [data-do=settings]')
  await solo.click('#panel [data-do=diagnostics]')
  assert.equal(JSON.parse(await solo.textContent('#diagnosticPayload')).mode, 'solo')
  let attempts = 0
  await solo.route('**/diagnostics', route => {
    attempts++
    return route.fulfill({ status: 429, body: '{}' })
  })
  await solo.check('#diagnosticConsent')
  await solo.click('#sendDiagnostics')
  await solo.getByText('Too many reports', { exact: false }).waitFor()
  assert.ok(await solo.isDisabled('#sendDiagnostics'))
  await solo.waitForTimeout(450)
  assert.equal(attempts, 1)
  await solo.click('.diagnostic [data-do=back]')
  await solo.route('**/realm-status', route => route.fulfill({ json: { available: true } }))
  await solo.click('#panel [data-do=diagnostics]')
  await solo.waitForTimeout(300)
  assert.ok(await solo.isHidden('#diagnosticActions'))
  assert.equal(attempts, 1)
  assert.deepEqual(errors, [])
  console.log('Passed preview, consent, authenticated play without credentials in the report, private receipt, deletion, solo, failure and disabled intake.')
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(dir, { recursive: true, force: true })
}
