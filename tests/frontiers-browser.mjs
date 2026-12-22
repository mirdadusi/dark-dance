// Run from the project directory against a disposable production host.
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { partyStore } from '../src/server/party-store.js'

const port = process.env.TEST_WAR_PORT || '4916'
const base = 'http://127.0.0.1:' + port
const dir = mkdtempSync(join(tmpdir(), 'velthrain-war-'))
const hostKey = 'test-world-creator'
const errors = []
let processRef, browser, a, b
async function start() {
  processRef = spawn(process.execPath, ['server.js'], {
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: port,
      VELTHRAIN_DATA_DIR: dir,
      VELTHRAIN_HOST_KEY: hostKey,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  await once(processRef.stdout, 'data')
}
async function stop() {
  if (processRef?.exitCode === null && !processRef.killed) {
    const ended = once(processRef, 'exit')
    processRef.kill()
    await ended
  }
}
async function visit(url) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(18000)
  page.on('pageerror', (err) => errors.push(String(err)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.goto(url)
  await page.waitForSelector('.skill', { state: 'attached' })
  return page
}
const shot = (p, name) =>
  p.screenshot({ path: 'test-results/realm-' + name + '.jpg', quality: 94, animations: 'disabled' })
const click = (p, id) => p.click(`[data-do="${id}"]:visible`)
const see = (p, selector, pattern) => p.locator(selector).filter({ hasText: pattern }).first().waitFor()
async function clan(p, name, color) {
  await p.keyboard.press('g')
  await p.fill('#clanName', name)
  await p.fill('#clanColor', color)
  await click(p, 'found')
  await p.waitForSelector('[data-do=leaveClan]')
}
try {
  mkdirSync('test-results', { recursive: true })
  await start()
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  a = await visit(base + '/#host=' + hostKey)
  await a.fill('#name', 'Nera')
  await shot(a, 'worlds')
  await a.check('#conduct')
  await click(a, 'create')
  await see(a, '#party', '1/8')
  await click(a, 'party')
  const link = await a.inputValue('#invite')
  const code = new URL(link).searchParams.get('party')
  assert.ok(link.includes('#invite=') && !link.includes(hostKey))
  await a.keyboard.press('Escape')
  b = await visit(link)
  await b.fill('#name', 'Silas')
  assert.ok(!b.url().includes('invite'))
  await b.check('#conduct')
  await click(b, 'join')
  await see(b, '#party', '2/8')
  await click(b, 'party')
  const pending = b.waitForEvent('download')
  await click(b, 'backupKey')
  const backup = await pending
  assert.equal(backup.suggestedFilename(), 'Velthrain-' + code + '.mage.json')
  const path = join(dir, backup.suggestedFilename())
  await backup.saveAs(path)
  assert.equal(JSON.parse(readFileSync(path, 'utf8')).game, 'velthrain')
  await b.keyboard.press('Escape')
  await clan(a, 'House of Dusk', '#75ceff')
  await clan(b, 'The Scarlet Oath', '#ef694a')
  await a.click('[data-do^="war:challenge:0:"]')
  await b.waitForSelector('[data-do^="war:accept:"]')
  await shot(b, 'challenge')
  await b.click('[data-do^="war:accept:"]')
  await see(a, '#warGoal', 'Capture the gate')
  await see(b, '#warGoal', 'Defend the gate')
  await a.keyboard.down('w')
  await see(a, '#warGoal', 'Holding the gate')
  await a.keyboard.up('w')
  await see(a, '#warGoal', '1/4s')
  await shot(a, 'gate')
  await see(a, '#warGoal', 'Capture the throne')
  await b.keyboard.down('d')
  await b.keyboard.press('2')
  await b.waitForTimeout(1000)
  await b.keyboard.up('d')
  await a.keyboard.down('w')
  await see(a, '#warGoal', 'Holding the throne')
  await a.keyboard.up('w')
  await see(a, '#warGoal', '1/5s')
  await shot(a, 'siege')
  await a.waitForSelector('#battle', { state: 'hidden' })
  await a.keyboard.press('g')
  await see(a, '#panel', '1 siege win')
  await shot(a, 'victory')
  const room = partyStore(dir).read(code)
  assert.equal(room.world.crowns[0].name, 'House of Dusk')
  console.log(
    'Passed private invitation, separate mage backup, two-clan battle and capturing both zones in Chrome',
  )
  await b.close()
  await stop()
  await start()
  const c = await visit(link)
  await c.check('#conduct')
  await c.setInputFiles('#mageFile', path)
  await see(c, '#heroName', 'Silas')
  await c.keyboard.press('g')
  await see(c, '.holds', 'House of Dusk')
  await see(c, '#panel', 'The Scarlet Oath')
  const restored = partyStore(dir).read(code)
  assert.equal(restored.accounts.size, 2)
  assert.equal(restored.world.clans[restored.world.crowns[0].clan].wins, 1)
  assert.deepEqual(errors, [])
  console.log(
    'Passed import in a fresh browser after a host restart, same two accounts, saved crown, clan and win count',
  )
} catch (error) {
  console.log(errors)
  for (const [name, page] of [
    ['host', a],
    ['guest', b],
  ])
    if (page && !page.isClosed()) await shot(page, 'failure-' + name).catch(() => {})
  throw error
} finally {
  await browser?.close()
  await stop()
  rmSync(dir, { recursive: true, force: true })
}
