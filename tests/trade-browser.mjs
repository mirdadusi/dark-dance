import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { enterParty, partyStore } from '../src/server/party-store.js'
import { WEAPONS, ARMORS } from '../src/core/sim.js'

const port = process.env.TEST_TRADE_PORT || '4843'
const url = 'http://127.0.0.1:' + port
const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-trade-browser-'))
const errors = []
let server, browser
const shot = (page, name) =>
  page.screenshot({
    path: 'test-results/trade-' + name + '.jpg',
    animations: 'disabled',
    quality: 94,
  })

async function login(code, token, phone = false) {
  const page = await browser.newPage(
    phone
      ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1440, height: 900 } },
  )
  page.setDefaultTimeout(16000)
  page.on('pageerror', (err) => errors.push(String(err)))
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.url())
  })
  await page.goto(url + '/?menu=1')
  await page.click('[data-do=coop]')
  await page.check('#conduct')
  await page.setInputFiles('#mageFile', {
    name: 'Trade-test.mage.json',
    mimeType: 'application/json',
    // Verify a v1 backup from before the rename alongside a new export.
    buffer: Buffer.from(JSON.stringify({ game: phone ? 'dark-dance' : 'velthrain', version: 1, code, token })),
  })
  await page.waitForSelector('#tradeTool:visible')
  return page
}

try {
  // Seed the server only, then exercise the production UI as two returning players.
  const store = partyStore(dataDir)
  const room = store.create()
  const first = enterParty(room, { name: 'Irina' }, false)
  const second = enterParty(room, { name: 'Balthazar' }, false)
  const mage = room.world.players[first.id],
    partner = room.world.players[second.id]
  Object.assign(mage, { gold: 98, weapons: [0, 1, 6], weapon: 1 })
  mage.forged.weapon[6] = 3
  Object.assign(partner, { armors: [0, 5], armor: 0 })
  partner.forged.armor[5] = 2
  store.save(room)
  mkdirSync('test-results', { recursive: true })
  server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: port, VELTHRAIN_DATA_DIR: dataDir },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  await once(server.stdout, 'data')
  browser = await chromium.launch({
    ...(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' }),
  })
  const a = await login(room.code, first.token)
  const b = await login(room.code, second.token, true)
  await a.keyboard.press('v')
  await a.click('[data-trade=invite]')
  await b.waitForSelector('body.tradePending')
  await b.tap('#tradeTool')
  await b.waitForSelector('[data-trade=accept]')
  await shot(b, 'invite')
  await b.tap('[data-trade=accept]')

  await a.fill('#offerGold', '99')
  assert.ok(await a.isDisabled('[data-trade=offer]'))
  await a.fill('#offerGold', '12')
  await a.check('#exchange [data-slot=weapon]')
  await a.waitForSelector('.tradeCaution')
  await b.fill('#offerPotions', '1')
  await b.tap('#exchange [data-slot=armor]')
  await a.click('[data-trade=offer]')
  await b.waitForSelector('.tradeReview .tradePiece')
  assert.equal(await b.inputValue('#offerPotions'), '1')
  assert.ok(await b.isDisabled('[data-trade=confirm]'))
  await b.tap('[data-trade=offer]')
  await a.waitForSelector('.tradeSide:nth-child(2) .tradePiece')
  await a.click('[data-trade=confirm]')
  await b.waitForSelector('.sealed')
  // An edit removes the first mage's approval and requires both again.
  await b.fill('#offerScroll0', '1')
  await b.tap('[data-trade=offer]')
  await Promise.all(
    [a, b].map((page) => page.locator('.tradeReview').filter({ hasText: 'Recall' }).waitFor()),
  )
  assert.equal(await a.locator('.sealed').count(), 0)
  assert.equal((await a.textContent('#coins')).trim(), '98 gold')
  assert.ok((await a.textContent('.tradeReview')).includes(WEAPONS[6].name + ' +3'))
  assert.ok((await b.textContent('.tradeReview')).includes(ARMORS[5].name + ' +2'))
  await b.locator('[data-trade=confirm]').scrollIntoViewIfNeeded()
  assert.ok(await b.locator('#panel').evaluate((el) => el.scrollWidth <= el.clientWidth))
  await b.tap('[data-trade=confirm]')
  await a.waitForSelector('.tradeSide.sealed')
  await b.waitForSelector('.tradeSide.sealed')
  await shot(a, 'review')
  await shot(b, 'mobile')
  await a.click('[data-trade=confirm]')
  await Promise.all([a, b].map((page) => page.waitForSelector('.tradeStatus.success')))
  assert.ok((await a.textContent('.tradeReceipt .row:last-child')).includes(ARMORS[5].name + ' +2'))
  assert.ok((await b.textContent('.tradeReceipt .row:last-child')).includes(WEAPONS[6].name + ' +3'))
  await a.locator('#coins').filter({ hasText: '86 gold' }).waitFor()
  await b.locator('#coins').filter({ hasText: '37 gold' }).waitFor()
  await shot(a, 'complete')

  const restored = partyStore(dataDir).read(room.code)
  for (const { token } of [first, second]) enterParty(restored, { token }, false)
  const left = restored.world.players[first.id],
    right = restored.world.players[second.id]
  assert.deepEqual([left.potions, right.potions, left.scrolls[0], right.scrolls[0]], [4, 2, 3, 1])
  assert.deepEqual([left.forged.armor[5], right.forged.weapon[6]], [2, 3])
  assert.deepEqual([left.weapons, right.armors], [[0, 1], [0]])
  assert.deepEqual(
    [left.armors, right.weapons],
    [
      [0, 5],
      [0, 6],
    ],
  )

  await b.tap('[data-trade=invite]')
  await a.waitForSelector('[data-trade=accept]')
  await a.keyboard.press('Escape')
  await b.locator('.tradeStatus').filter({ hasText: 'cancelled' }).waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'Passed desktop and touch trading, revised offers, gear rank transfer, durable settlement and cancellation',
  )
} catch (error) {
  for (const [i, ctx] of (browser?.contexts() || []).entries()) {
    await shot(ctx.pages()[0], 'failure-' + i).catch(() => {})
  }
  if (errors.length) console.error(errors)
  throw error
} finally {
  await browser?.close()
  if (server?.exitCode === null && server.signalCode === null) {
    const done = once(server, 'exit')
    server.kill()
    await done
  }
  rmSync(dataDir, { recursive: true, force: true })
}
