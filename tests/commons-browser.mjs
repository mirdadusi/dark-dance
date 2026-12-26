// Real browser accounts are created only on a temporary loopback world.
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { randomBytes } from 'node:crypto'

const port = '4931'
const root = 'http://127.0.0.1:' + port + '/'
const password = randomBytes(18).toString('base64url')
const dir = mkdtempSync(join(tmpdir(), 'velthrain-citizens-'))
const env = {
  ...process.env,
  HOST: '127.0.0.1',
  PORT: port,
  VELTHRAIN_DATA_DIR: dir,
  VELTHRAIN_HOST_KEY: '',
  VELTHRAIN_PUBLIC_URL: '',
  VELTHRAIN_TRUST_PROXY: '0',
}
let processRef, browser
const errors = []
async function start() {
  processRef = spawn(process.execPath, ['server.js'], { env, stdio: ['ignore', 'pipe', 'inherit'] })
  await once(processRef.stdout, 'data')
}
async function stop() {
  if (processRef?.exitCode === null && !processRef.killed) {
    const ended = once(processRef, 'exit')
    processRef.kill()
    await ended
  }
}
async function visit(mobile = false) {
  const page = await browser.newPage(
    mobile
      ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1440, height: 900 } },
  )
  page.setDefaultTimeout(15000)
  page.on('pageerror', (err) => {
    errors.push(err.message)
    console.error(err.message)
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.goto(root)
  await page.locator('.census.ready').waitFor()
  await page.evaluate(() => document.fonts.ready)
  return page
}
const shot = async (p, id) =>
  p.screenshot({ path: 'test-results/shared-' + id + '.jpg', quality: 92, animations: 'disabled' })
const see = async (p, selector, hasText) => p.locator(selector).filter({ hasText }).first().waitFor()
async function enter(p, name, register = true) {
  if (!register) await p.click('[data-do=login]')
  await p.fill('#accountName', name)
  await p.fill('#pass', password)
  if (register) await p.fill('#passAgain', password)
  await p.check('#conduct')
  await p.click('#accountForm button')
  await see(p, '#heroName', name)
}
try {
  mkdirSync('test-results', { recursive: true })
  await start()
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const a = await visit()
  await shot(a, 'gateway')
  await a.click('.mageChoice [data-lineage=dwarf]')
  await a.click('.mageChoice [data-appearance=woman]')
  await enter(a, 'Mirel')
  await a.waitForSelector('#hero .portrait [data-appearance="dwarf-woman"]')
  await a.waitForSelector('.scenic')
  await a.waitForTimeout(1700)
  await shot(a, 'eclipse')
  await a.keyboard.press('p')
  await a.waitForSelector('.scenic', { state: 'detached' })
  await a.keyboard.press('p')
  await a.waitForSelector('.scenic #bar')
  const b = await visit(true)
  await shot(b, 'mobile-gate')
  await b.tap('.mageChoice [data-lineage=elf]')
  await b.tap('.mageChoice [data-appearance=man]')
  await enter(b, 'Vesper')
  await b.waitForSelector('#hero .portrait [data-appearance="elf-man"]')
  await see(a, '#party', '2 online')
  await a.keyboard.press('Enter')
  await a.fill('#chatInput', 'Vesper, meet me at the Ashen Crypt.')
  await a.press('#chatInput', 'Enter')
  await b.tap('#chatPin')
  await see(b, '#chatLog', 'Ashen Crypt')
  await b.fill('#chatInput', 'On my way. I’ll take the west wing.')
  await b.tap('#chatForm button')
  await see(a, '#chatLog', 'west wing')
  await shot(b, 'mobile-chat')
  await b.tap('[data-talk=hide]')
  await a.keyboard.press('o')
  await a.fill('#seekFriend input', 'Vesper')
  await a.click('#seekFriend button')
  await see(a, '#companyRows', 'Vesper')
  await b.tap('[data-do=friends]')
  await b.tap('[data-social=accept]')
  await a.waitForSelector('[data-social=remove]')
  await shot(a, 'friends')
  await b.tap('.close')
  await a.keyboard.press('Escape')
  await a.keyboard.press('g')
  await a.fill('#clanName', 'Embers of Dawn')
  await a.click('[data-do=found]')
  await a.waitForSelector('[data-do=leaveClan]')
  await a.keyboard.press('Escape')
  await b.tap('[data-do=clans]')
  await b.tap('[data-do^="joinClan:"]')
  await b.waitForSelector('[data-do=leaveClan]')
  await b.tap('.close')
  await a.click('[data-talk=clan]')
  await a.fill('#chatInput', 'Keep the gate open.')
  await a.press('#chatInput', 'Enter')
  await b.tap('#chatPin')
  await b.tap('[data-talk=clan]')
  await see(b, '#chatLog', 'Keep the gate open.')
  await a.click('[data-talk=world]')
  await a.keyboard.press('Escape')
  await shot(a, 'sanctuary')
  await a.keyboard.press('m')
  await a.click('[data-do="travel:5"]')
  await see(a, '#interact', 'Enter')
  await a.keyboard.press('t')
  await see(a, '#interact', 'Return to the Vale')
  await a.keyboard.press('o')
  await see(a, '#companyRows .person', 'Online')
  await see(a, '[data-channel=realm]', 'Nearby · 0')
  await a.keyboard.press('Escape')
  await a.keyboard.press('m')
  await shot(a, 'depths-map')
  await a.keyboard.press('Escape')
  await b.tap('[data-talk=hide]')
  await b.tap('#radar')
  await b.tap('[data-do="travel:5"]')
  await see(b, '#interact', 'Enter')
  await b.tap('#interact')
  await see(b, '#interact', 'Return to the Vale')
  await a.waitForTimeout(900)
  await shot(a, 'crypt')
  await a.keyboard.down('w')
  await a.waitForTimeout(800)
  await a.keyboard.up('w')
  await a.keyboard.down('1')
  await a.waitForTimeout(750)
  await shot(a, 'spell')
  assert.ok(await a.isVisible('.scenic #bar'))
  assert.ok(await b.isVisible('.scenic #bar'))
  await a.keyboard.up('1')
  await a.close()
  await b.close()
  await stop()
  await start()
  const c = await visit()
  await enter(c, 'Mirel', false)
  await c.waitForSelector('#hero .portrait [data-appearance="dwarf-woman"]')
  await c.keyboard.press('o')
  await see(c, '#companyRows', 'Vesper')
  await see(c, '#companyRows', 'Offline')
  await see(c, '.companyArt', 'Embers of Dawn')
  await c.click('[data-do=home]:visible')
  await c.waitForSelector('#home:visible')
  assert.deepEqual(errors, [])
  console.log(
    'Passed two public accounts, landscape view, world and clan chat, friends, co-op crypt, restart and fresh login on desktop and touch.',
  )
} finally {
  await browser?.close()
  await stop()
  rmSync(dir, { recursive: true, force: true })
}
