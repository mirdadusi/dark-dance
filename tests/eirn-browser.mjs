import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createWorld, join as mage, saveWorld } from '../src/core/sim.js'
import { atFen } from '../src/expeditions/eirn/eirn.js'
import { onEirn, ports } from '../src/expeditions/eirn/eirn-plan.js'

const data = mkdtempSync(join(tmpdir(), 'dark-dance-eirn-'))
const port = '4979'
const server = spawn(process.execPath, ['server.js', ...process.argv.slice(2)], {
  env: {
    ...process.env,
    PORT: port,
    HOST: '127.0.0.1',
    DARK_DANCE_DATA_DIR: data,
    DARK_DANCE_PUBLIC_URL: '',
    DARK_DANCE_HOST_KEY: '',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const stopped = once(server, 'exit')
const errors = []
let browser, page
async function tour(touch) {
  page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1400, height: 840 },
    isMobile: touch,
    hasTouch: touch,
  })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => errors.push(String(e)))
  const go = (sel) => (touch ? page.tap(sel) : page.click(sel))
  const click = (action) => go('[data-do="' + action + '"]')
  const name = touch ? 'phone' : 'desktop'
  const shot = async (label) => {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(380)
    await page.screenshot({ path: 'test-results/dd017-eirn-' + label + '-' + name + '.jpg', quality: 92 })
  }
  const fits = async () =>
    assert.ok(await page.locator('#panel').evaluate((p) => p.scrollWidth <= p.clientWidth + 1))
  const snap = async () =>
    page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      const w = JSON.parse(localStorage.getItem('dd.solo')).world
      return { p: w.players.me, boss: w.enemies.find((e) => e.vessa), s: w.eirn }
    })
  const enter = async (w) => {
    await page.goto('http://127.0.0.1:' + port + '/')
    if (w) {
      await page.evaluate((s) => localStorage.setItem('dd.solo', JSON.stringify(s)), saveWorld(w))
      await page.reload()
    }
    await page.waitForSelector('.census.ready')
    await go('.gateway [data-do=enter]')
    if (!touch) await page.mouse.move(30, 320)
    await page.waitForSelector('#heroName')
  }
  const start = async () => {
    const w = createWorld()
    mage(w, 'me', 'Isolde', {
      level: 20,
      version: 2,
      appearance: 'woman',
      talents: [8, 5, 6],
      weapons: [6],
      armors: [7],
    })
    await enter(w)
    await go('#radar')
    await go('.eirnCross')
    await page.waitForSelector('#interact:has-text("ferry to Eirn")')
    assert.ok(atFen((await snap()).p))
    await go('#interact')
    await page.waitForSelector('#interact:has-text("Sail to the Fen")')
    assert.ok(onEirn((await snap()).p.x))
    await shot('landing')
    await go('#radar')
    await page.waitForSelector('#waterLine')
    await fits()
    await shot('chart')
    await click('guide:port1')
    await page.waitForSelector('#interact:has-text("Talk to Ferryman")')
    await go('#interact')
    await page.waitForSelector('.eText')
    await fits()
    await shot('linn')
    await click('coast:1')
    assert.equal((await snap()).p.eirnQuest, 1)
    await go('#radar')
    await click('guide:port2')
    await page.waitForSelector('#interact:has-text("Recover the bell rope")', { timeout: 35000 })
    await go('#interact')
    assert.equal((await snap()).p.eirnQuest, 2)
    await go('#radar')
    await click('guide:port3')
    await page.waitForSelector('#interact:has-text("Talk to Keeper")', { timeout: 40000 })
    await go('#interact')
    await fits()
    await shot('maera')
    await click('coast:3')
    assert.equal((await snap()).p.eirnQuest, 3)
    await page.reload()
    await go('.gateway [data-do=enter]')
    if (!touch) await page.mouse.move(30, 320)
    await page.waitForSelector('#interact:has-text("Talk to Keeper")')
    assert.equal((await snap()).p.eirnQuest, 3)
    await go('#radar')
    await click('guide:port0')
    await page.waitForSelector('#interact:has-text("Sail to the Fen")', { timeout: 45000 })
    await go('#interact')
    assert.ok(atFen((await snap()).p))
    console.log('Passed ferry, walking guides, two villages, rope hand-in and reload', name)
  }
  await start()
  // Use a second checkpoint for the cathedral. No debug hooks in the game client.
  await page.close()
  page = await browser.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1400, height: 840 },
    isMobile: touch,
    hasTouch: touch,
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  const w = createWorld()
  const p = mage(w, 'me', 'Isolde', {
    version: 2,
    level: 20,
    appearance: 'woman',
    eirnQuest: 4,
    armors: [7],
    weapons: [6],
    talents: [8, 5, 6],
  })
  w.eirn.mask = 7
  p.x = ports[8].x
  p.z = ports[8].z
  await enter(w)
  await page.waitForSelector('#interact:has-text("Awaken Vessa")')
  await go('#interact')
  await fits()
  await shot('vessa')
  await click('coast:8')
  await page.waitForSelector('#goal:has-text("West bell")')
  assert.ok((await snap()).s.fighting)
  await shot('duel')
  await go('#radar')
  await fits()
  await shot('bells')
  await go('#panel .close')
  await page.close()
  console.log('Passed Vessa altar, live boss, bell prompt and nave chart', name)
}
try {
  mkdirSync('test-results', { recursive: true })
  await once(server.stdout, 'data')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  await tour(false)
  await tour(true)
  assert.deepEqual(errors, [])
  console.log('Passed Eirn desktop and touch checks.')
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: 'test-results/dd017-eirn-failure.jpg' })
  console.error(errors)
  throw error
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
