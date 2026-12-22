// Exercise both deletion routes and the native web contract against disposable players only.
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { randomBytes } from 'node:crypto'

const port = '4973'
const root = 'http://127.0.0.1:' + port + '/'
const password = randomBytes(18).toString('base64url')
const dir = mkdtempSync(join(tmpdir(), 'velthrain-safety-'))
const env = {
  ...process.env,
  HOST: '127.0.0.1',
  PORT: port,
  VELTHRAIN_DATA_DIR: dir,
  VELTHRAIN_HOST_KEY: '',
  VELTHRAIN_PUBLIC_URL: '',
  VELTHRAIN_TRUST_PROXY: '0',
}
const server = spawn(process.execPath, ['server.js'], { env, stdio: ['ignore', 'pipe', 'inherit'] })
const errors = []
let browser
const see = (page, selector, hasText) => page.locator(selector).filter({ hasText }).first().waitFor()
const shot = (p, name) =>
  p.screenshot({ path: 'test-results/safety-' + name + '.jpg', quality: 90, animations: 'disabled' })
const noOverflow = async (p) =>
  assert.ok(await p.locator('#panel').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
async function page(mobile = false) {
  const p = await browser.newPage(
    mobile
      ? {
          isMobile: true,
          hasTouch: true,
          viewport: { width: 390, height: 844 },
          deviceScaleFactor: 1,
          userAgent: 'Mobile Safari VelthrainiOS/0.31.0',
        }
      : { viewport: { width: 1200, height: 840 } },
  )
  p.setDefaultTimeout(7500)
  p.on('pageerror', (err) => errors.push(err.message))
  if (mobile)
    await p.addInitScript(() => {
      window.commands = []
      window.VelthrainNative = (command) => {
        commands.push(command)
        if (command === 'sync')
          window.dispatchEvent(
            new CustomEvent('dd-native-settings', { detail: { quality: 1, volume: 0.22, haptics: true } }),
          )
      }
    })
  return p
}
async function account(p, name) {
  await p.goto(root)
  await p.waitForSelector('.census.ready')
  await noOverflow(p)
  await p.fill('#accountName', name)
  await p.fill('#pass', password)
  await p.fill('#passAgain', password)
  assert.equal(await p.locator('#accountForm').evaluate((f) => f.checkValidity()), false)
  await p.check('#conduct')
  await p.click('#accountForm button')
  await see(p, '#heroName', name)
}
try {
  mkdirSync('test-results', { recursive: true })
  await once(server.stdout, 'data')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const a = await page(true),
    b = await page()
  await a.goto(root)
  await a.waitForSelector('.census.ready')
  await shot(a, 'mobile-gateway')
  await account(a, 'Eryn')
  await account(b, 'Nero')
  await a.click('[data-do=pause]')
  await a.click('#panel [data-do=settings]')
  assert.equal(await a.inputValue('#volume'), '0.22')
  await a.selectOption('#quality', '1.25')
  await a.uncheck('#adaptive')
  assert.match(await a.locator('#clientBuild').innerText(), /Game \d+\.\d+\.\d+ · Client iOS 0\.31\.0/)
  await a.click('[data-do=nativeSettings]')
  assert.deepEqual(await a.evaluate(() => commands.slice(0, 3)), ['sync', 'prefs:1.25:0.22', 'settings'])
  await a.evaluate(() =>
    dispatchEvent(
      new CustomEvent('dd-native-settings', { detail: { quality: 0.75, volume: 0.35, haptics: true } }),
    ),
  )
  assert.equal(await a.inputValue('#quality'), '0.75')
  await noOverflow(a)
  await shot(a, 'settings')
  await a.setViewportSize({ width: 844, height: 390 })
  await noOverflow(a)
  await a.click('#panel [data-do=done]')
  await a.click('#panel .close')
  await a.waitForFunction(() => document.querySelector('#realm').width === 633)
  await a.keyboard.down('1')
  await a.waitForFunction(() => commands.includes('cast'))
  await a.keyboard.up('1')
  await a.setViewportSize({ width: 390, height: 844 })
  console.log('Mobile preferences, rotation, resolution and casting feedback passed.')
  await b.keyboard.press('Enter')
  await b.fill('#chatInput', 'A message for Eryn')
  await b.press('#chatInput', 'Enter')
  await a.tap('#chatPin')
  await see(a, '#chatLog', 'A message for Eryn')
  await a.click('[data-report]')
  await see(a, 'blockquote', 'A message for Eryn')
  await a.selectOption('#reason', 'spam')
  await noOverflow(a)
  await shot(a, 'report')
  await a.click('#reportForm [type=submit]')
  await see(a, '#toast', 'private review')
  await a.click('[data-do=friends]')
  await a.click('[data-channel=realm]')
  await a.click('[data-social=report]')
  await a.selectOption('#reason', 'cheating')
  await a.click('#reportForm [type=submit]')
  await a.waitForSelector('#companyTabs')
  await a.click('#panel [data-do=privacy]')
  await a.selectOption('#chatPrivacy', 'off')
  await a.selectOption('#invitePrivacy', 'friends')
  await a.click('#privacyForm button')
  await see(a, '#safetyStatus', 'saved')
  await noOverflow(a)
  await shot(a, 'privacy')
  await a.click('#panel .close')
  await a.click('#panel [data-do=privacy]')
  assert.equal(await a.inputValue('#chatPrivacy'), 'off')
  assert.equal(await a.inputValue('#invitePrivacy'), 'friends')
  assert.doesNotMatch(await a.innerText('#chatLog'), /message for Eryn/)
  console.log('Chat and player reports, privacy and chat clearing passed.')
  await a.click('#panel [data-do=deleteAccount]')
  await noOverflow(a)
  assert.equal(await a.inputValue('#deleteName'), 'Eryn')
  await a.fill('#deletePass', 'invalid password')
  await a.check('#eraseConfirm')
  await a.click('#deletion [type=submit]')
  await a.waitForSelector('#deletion [type=submit]:enabled')
  assert.equal(await a.inputValue('#deletePass'), '')
  await a.fill('#deletePass', password)
  await a.click('#deletion [type=submit]')
  await see(a, '#heading', 'Account deleted')
  assert.equal(await a.evaluate(() => localStorage.getItem('dd.accountName')), null)
  await a.goto(root + '?privacy=1')
  await see(a, '#heading', 'Privacy')
  assert.equal(await a.getAttribute('#privacyPolicy', 'href'), './privacy.html')
  assert.equal(await a.getAttribute('#privacyPolicy', 'target'), '_self')
  assert.equal(await a.textContent('.safety a[href^="mailto:"]'), 'mirda.dusi@gmail.com')
  const c = await page()
  let webgl = false
  c.on('request', (req) => {
    if (/\/(three|view|faces|armory|motion|districts)-[^/]+\.js/.test(req.url())) webgl = true
  })
  await c.goto(root + '?delete=1')
  await c.fill('#deleteName', 'Nero')
  await c.fill('#deletePass', password)
  assert.equal(await c.locator('#deletion').evaluate((f) => f.checkValidity()), false)
  await c.check('#eraseConfirm')
  await c.click('#deletion [type=submit]')
  await see(c, '#heading', 'Account deleted')
  await see(b, '#heading', 'Account deleted')
  assert.equal(webgl, false)
  assert.deepEqual(errors, [])
  console.log('Password verification, in-game and WebGL-free deletion and cross-device sign-out passed.')
} finally {
  await browser?.close()
  if (server.exitCode === null) {
    const exited = once(server, 'exit')
    server.kill()
    await exited
  }
  rmSync(dir, { recursive: true, force: true })
}
