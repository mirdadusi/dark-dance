// Two independent browsers on a temporary local realm with its own save directory.
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { partyStore } from '../src/server/party-store.js'

const port = process.env.TEST_MARKET_PORT || '4922'
const base = 'http://127.0.0.1:' + port
const dir = mkdtempSync(join(tmpdir(), 'velthrain-market-'))
const errors = []
let host, browser
const auto = existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' }
const shot = (page, id) =>
  page.screenshot({ path: 'test-results/market-' + id + '.jpg', quality: 94, animations: 'disabled' })
const action = (page, act) => page.click('[data-market=' + act + ']:visible')
const see = (page, match) => page.locator('.marketStatus').filter({ hasText: match }).waitFor()
const shape = async (page, context) => {
  const result = await page
    .locator('#panel')
    .evaluate((el) => ({ offset: el.clientWidth, scroll: el.scrollWidth }))
  assert.ok(result.scroll <= result.offset + 1, context + ' overflows')
}
async function account(name, mobile = false) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 375, height: 760 } : { width: 1400, height: 840 },
    hasTouch: mobile,
  })
  page.setDefaultTimeout(14000)
  page.on('pageerror', (err) => {
    console.error(err.message)
    errors.push(err.message)
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.goto(base + '/?realm=1')
  await page.fill('#accountName', name)
  const pw = randomUUID()
  await page.fill('#pass', pw)
  await page.fill('#passAgain', pw)
  await page.check('#conduct')
  await page.click('#accountForm button[type=submit]')
  await page.waitForSelector('#play.citizen')
  // The account is attached before the world finishes loading. Keyboard
  // shortcuts deliberately ignore input until arrival has completed.
  await page.waitForSelector('#loading', { state: 'hidden' })
  await page.locator('#heroName').filter({ hasText: name }).waitFor()
  if (mobile) await page.click('#communityTools [data-do=market]')
  else await page.keyboard.press('l')
  await page.waitForSelector('.marketNav button[data-market=browse]:enabled')
  return page
}
try {
  mkdirSync('test-results', { recursive: true })
  host = spawn(process.execPath, ['server.js'], {
    env: {
      ...process.env,
      VELTHRAIN_HOST_KEY: '',
      VELTHRAIN_PUBLIC_URL: '',
      VELTHRAIN_TRUST_PROXY: '0',
      PORT: port,
      HOST: '127.0.0.1',
      VELTHRAIN_DATA_DIR: join(dir, 'worlds'),
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  await once(host.stdout, 'data')
  browser = await chromium.launch(auto)
  const a = await account('Silas')
  await shot(a, 'empty')
  await action(a, 'sell')
  await a.click('[data-key="potion-0-0"]')
  await a.fill('#marketPrice', '0')
  await action(a, 'list')
  await see(a, /total price/)
  assert.equal(await a.locator('[data-market=confirm]').count(), 0)
  await a.fill('#marketPrice', '8')
  await action(a, 'list')
  await action(a, 'edit')
  assert.equal(await a.inputValue('#marketPrice'), '8')
  await shot(a, 'listing')
  await action(a, 'list')
  await action(a, 'confirm')
  await see(a, /listed/)
  await action(a, 'sell')
  await a.click('[data-key="scroll-0-0"]')
  await a.fill('#marketCount', '2')
  await a.fill('#marketPrice', '15')
  await action(a, 'list')
  await action(a, 'confirm')
  await see(a, /Scroll of Recall listed/)
  const b = await account('Nera', true)
  await shape(b, 'browse')
  await shot(b, 'touch')
  await b.selectOption('#marketKind', 'potion')
  await b.click('.marketItem')
  await action(b, 'buy')
  await shape(b, 'purchase')
  await b.waitForSelector('[data-market=confirm]:enabled')
  await shot(b, 'touch-check')
  await action(b, 'confirm')
  await see(b, /Purchased/)
  await see(a, /sold for/)
  await a.locator('.marketPurse').filter({ hasText: '33 gold' }).waitFor()
  await b.locator('.marketPurse').filter({ hasText: '17 gold' }).waitFor()
  await shot(a, 'sale')
  await action(a, 'cancel')
  await action(a, 'confirm')
  await see(a, /returned/)
  const data = partyStore(join(dir, 'worlds')).realm()
  assert.equal(data.market.lots.length, 0)
  const [[goldA, potionsA, sA], [goldB, potionsB]] = Array.from(
    data.accounts.values(),
    ({ hero: h }) => [h.gold, h.potions, h.scrolls[0]],
  )
  assert.deepEqual([goldA, potionsA, sA, goldB, potionsB], [33, 2, 2, 17, 4])
  assert.deepEqual(errors, [])
  console.log('Passed desktop and mobile market lists, sale, cancellation and saved balances')
} finally {
  await browser?.close()
  if (host?.exitCode === null) {
    const stop = once(host, 'exit')
    host.kill()
    await stop
  }
  rmSync(dir, { recursive: true, force: true })
}
