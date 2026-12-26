// Browser-engine smoke test on temporary localhost. Never uses the deployed accounts.
import { strict as assert } from 'node:assert'
import pkg from '../../package.json' with { type: 'json' }
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, webkit, devices } from 'playwright'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const port = process.env.TEST_PORT || '4982'
const root = 'http://127.0.0.1:' + port + '/'
const password = randomBytes(18).toString('base64url')
const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const iosVersion = source('ios/Info.plist').match(/CFBundleShortVersionString<\/key>\s*<string>([\d.]+)</)[1]
const androidVersion = source('android/AndroidManifest.xml').match(/android:versionName="([\d.]+)"/)[1]
const iosAgent = source('ios/Velthrain.swift').match(/VelthrainiOS\/[\d.]+/)[0]
const androidAgent = source('android/GameActivity.java').match(/VelthrainAndroid\/[\d.]+/)[0]
const dir = mkdtempSync(join(tmpdir(), 'velthrain-mobile-'))
const env = {
  ...process.env,
  HOST: '127.0.0.1',
  PORT: port,
  VELTHRAIN_DATA_DIR: dir,
  VELTHRAIN_HOST_KEY: '',
  VELTHRAIN_PUBLIC_URL: '',
  VELTHRAIN_TRUST_PROXY: '0',
}
const server = spawn(process.execPath, ['server.js', ...process.argv.slice(2)], {
  cwd: fileURLToPath(new URL('../..', import.meta.url)),
  env,
  stdio: ['ignore', 'pipe', 'inherit'],
})
const browsers = [],
  pages = [],
  errors = []
const see = (p, selector, hasText) =>
  p
    .locator(selector)
    .filter({ hasText })
    .first()
    .waitFor({ state: selector === '#party' ? 'attached' : 'visible' })
async function mage(browser, device, suffix, name, login = false) {
  const options = devices[device]
  const p = await browser.newPage({
    ...options,
    deviceScaleFactor: 1,
    userAgent: options.userAgent + ' ' + suffix,
  })
  pages.push(p)
  p.setDefaultTimeout(25000)
  p.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e.message)
  })
  p.on('console', (e) => {
    if (e.type() === 'error') console.error(e.text().slice(0, 200))
  })
  await p.goto(root)
  await p.waitForSelector('.census.ready')
  const ready = await p.evaluate(() => [
    !!document.querySelector('#panel button, #play:not([hidden])'),
    !!document.createElement('canvas').getContext('webgl2'),
  ])
  console.log(device, 'client ready, WebGL 2', ready)
  assert.deepEqual(ready, [true, true])
  if (login) await p.tap('[data-do=login]')
  await p.fill('#accountName', name)
  await p.fill('#pass', password)
  if (!login) await p.fill('#passAgain', password)
  await p.check('#conduct')
  await p.tap('#accountForm button')
  await see(p, '#heroName', name)
  await p.waitForSelector('.scenic #bar')
  await p.tap('[data-do=pause]')
  await p.tap('#panel [data-do=settings]')
  const shell = browser.browserType() === webkit ? 'iOS ' + iosVersion : 'Android ' + androidVersion
  const build = await p.locator('#clientBuild').innerText()
  assert.ok(build.includes(`Game ${pkg.version} · Client ${shell}`), build)
  console.log(device, build)
  await p.tap('#panel [data-do=done]')
  await p.tap('#panel .close')
  return p
}
try {
  await once(server.stdout, 'data')
  const safari = await webkit.launch(process.env.WEBKIT_BIN ? { executablePath: process.env.WEBKIT_BIN } : {})
  browsers.push(safari)
  const chrome = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  browsers.push(chrome)
  const a = await mage(safari, 'iPhone 13', iosAgent, 'Haven')
  const b = await mage(chrome, 'Pixel 5', androidAgent, 'Stone')
  await see(a, '#party', '2 online')
  console.log('Both players online')
  await a.tap('#chatPin')
  await a.fill('#chatInput', 'Meet by the waterfall.')
  await a.tap('#chatForm button')
  await b.tap('#chatPin')
  await see(b, '#chatLog', 'waterfall')
  await b.fill('#chatInput', 'I will bring the staff.')
  await b.tap('#chatForm button')
  await see(a, '#chatLog', 'staff')
  console.log('Exchanged chat')
  for (const p of [a, b]) {
    await p.tap('[data-talk=hide]')
    await p.setViewportSize({ width: 844, height: 390 })
    await p.tap('#radar')
    await p.tap('[data-do="travel:10"]')
    await see(p, '#interact:not(.walking)', 'Talk to Elder Neris')
    await p.tap('#interact')
    await p.tap('[data-do="pledge:0"]')
    await p.tap('[data-do=done]')
  }
  console.log('Collected quests')
  await a.close()
  await see(b, '#party', '1 online')
  const c = await mage(chrome, 'Pixel 5', androidAgent, 'Haven', true)
  await see(c, '#interact:not(.walking)', 'Talk to Elder Neris')
  await c.tap('#interact')
  await see(c, '.cityTalk', 'Follow the sound')
  await see(b, '#party', '2 online')
  assert.deepEqual(errors, [])
  console.log(
    'WebKit and Chromium shared the realm. Both exchanged chat, rotated and took an elder quest. The WebKit mage signed in on Chromium at the same waterfall.',
  )
} catch (e) {
  for (const p of pages) if (!p.isClosed()) console.error((await p.locator('body').innerText()).slice(-420))
  throw e
} finally {
  for (const b of browsers) await b.close()
  if (server.exitCode === null && !server.signalCode) {
    const stopped = once(server, 'exit')
    server.kill()
    await stopped
  }
  rmSync(dir, { recursive: true, force: true })
}
