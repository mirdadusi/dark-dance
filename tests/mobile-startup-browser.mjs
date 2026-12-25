// Compare 0.32.0 readiness polling with the installed 0.31.0 one-shot probe at window.load.
// Never wait for the account screen before sampling it. No WebGL, accounts or real host.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { chromium, webkit } from 'playwright'
import { staticSite } from '../src/server/static-site.js'

for (const name of readdirSync('dist/assets').filter(file => file.endsWith('.js'))) {
  const code = readFileSync(resolve('dist/assets', name), 'utf8')
  assert.ok(!code.includes('node tests/render-profile.mjs'), name + ' includes development scripts')
}
const serve = staticSite(resolve('dist'))
const android = readFileSync('mobile/android/GameActivity.java', 'utf8')
const probe = android.split('String STARTUP_STATE =')[1].split('\n    private')[0]
  .trim().replace(/;$/, '').split(/\s*\+\s*\n\s*/).map(s => JSON.parse(s)).join('')
const swift = readFileSync('mobile/ios/Velthrain.swift', 'utf8')
const iosProbe = swift.split('static let startupState = """')[1].split('"""')[0].trim()
assert.equal(iosProbe, probe, 'both launchers must implement the same startup protocol')
const prefix = '/velthrain/'
const server = createServer((req, res) => {
  if (!req.url.startsWith(prefix)) return res.writeHead(404).end()
  req.url = req.url.slice(prefix.length - 1)
  if (req.url === '/realm-status') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    return res.end(JSON.stringify({ available: true, online: 0, capacity: 200 }))
  }
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; form-action 'none'")
  serve(req, res)
})

let browser
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port + prefix
  const ios = !!process.env.WEBKIT_BIN
  browser = ios ? await webkit.launch({ executablePath: process.env.WEBKIT_BIN })
    : await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const errors = []
  async function visit(locale) {
    const page = await browser.newPage({
      locale, isMobile: true, hasTouch: true, viewport: { width: 360, height: 740 },
      userAgent: ios ? 'Mobile Safari VelthrainiOS/0.32.0' : 'Android wv Mobile VelthrainAndroid/0.32.0',
    })
    page.setDefaultTimeout(7500)
    page.on('pageerror', e => errors.push(e.message))
    await page.addInitScript(() => {
      window.addEventListener('load', () => {
        window.launchProbe = !!document.querySelector('#panel button, #play:not([hidden])')
        // Old clients may install the bridge before the localised game registers its listener.
        window.deviceCommands = []
        window.VelthrainNative = cmd => window.deviceCommands.push(cmd)
      }, { once: true })
    })
    return page
  }
  const cs = await visit('cs-CZ')
  let release
  const pending = new Promise(resolve => { release = resolve })
  await cs.route('**/assets/cs-*.js', async route => {
    await pending
    await route.continue()
  })
  try {
    // WebKit waits for this import before load. Chromium fires load while it is still pending.
    await Promise.all([
      cs.waitForRequest('**/assets/cs-*.js'),
      cs.goto(url, { waitUntil: ios ? 'commit' : 'load' }),
    ])
    if (!ios) assert.equal(await cs.evaluate(() => window.launchProbe), true, 'installed client failed at load')
    assert.equal(await cs.evaluate(probe), 'loading')
    assert.equal(await cs.locator('#accountForm').count(), 0)
    assert.ok(await cs.locator('#panel').isVisible())
    assert.equal(await cs.innerText('#launch button'), 'Načíst znovu')
  } finally {
    release()
  }
  await cs.waitForSelector('html[data-startup=ready][lang=cs] .census.ready')
  await cs.waitForLoadState('load')
  assert.equal(await cs.evaluate(() => window.launchProbe), true)
  assert.equal(await cs.evaluate(probe), 'ready')
  assert.equal(await cs.inputValue('#language'), 'cs')
  if (!ios) assert.deepEqual(await cs.evaluate(() => window.deviceCommands), ['sync'])
  await cs.click('[data-do=login]')
  await cs.waitForSelector('#accountForm:not([hidden]) #chooseCharacters')
  await cs.close()

  const en = await visit('en-US')
  let czechRequests = 0
  en.on('request', req => { if (req.url().includes('/assets/cs-')) czechRequests++ })
  await en.goto(url)
  assert.equal(await en.evaluate(() => window.launchProbe), true)
  await en.waitForSelector('html[data-startup=ready][lang=en] .census.ready')
  assert.equal(czechRequests, 0)
  await en.goto(url + '?menu=1')
  await en.waitForSelector('html[data-startup=ready] #enter')
  assert.equal(await en.locator('#veil').isVisible(), false)
  assert.equal(await en.locator('#panel button').count(), 0)
  await en.close()
  assert.deepEqual(errors, [])

  const retry = await visit('cs-CZ')
  await retry.route('**/assets/index-*.js', route => route.abort(), { times: 1 })
  await retry.goto(url)
  await retry.waitForSelector('html[data-startup=error] #launch button')
  assert.equal(await retry.evaluate(probe), 'error')
  await retry.click('#launch button')
  await retry.waitForSelector('html[data-startup=ready][lang=cs] .census.ready')
  assert.equal(await retry.evaluate(probe), 'ready')
  // A pre-protocol site must continue to launch when it has a usable menu.
  await retry.evaluate(() => { delete document.documentElement.dataset.startup })
  assert.equal(await retry.evaluate(probe), 'ready')
  await retry.close()
  console.log('Mobile launch passed with delayed Czech, English, title menu and recovery after a failed download.')
} finally {
  await browser?.close()
  server.close()
}
