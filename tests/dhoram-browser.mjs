import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright'
import { createWorld, join as mage, saveWorld } from '../src/core/sim.js'
import { bells, dhoramZone } from '../src/expeditions/dhoram/dhoram-plan.js'
const safari = process.env.WEBKIT_BIN
const prefix = safari ? 'dd022-safari' : 'dd022-dhoram'
const data = mkdtempSync(join(tmpdir(), 'dark-dance-dhoram-'))
const port = safari ? '4997' : '4986'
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
  page.setDefaultTimeout(safari ? 76000 : 65000)
  page.on('console', (msg) => {
    if (msg.type() === 'error' && /shader|webgl/i.test(msg.text())) errors.push(msg.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  const go = (sel) => (touch ? page.tap(sel) : page.click(sel))
  const click = (action) => go('[data-do="' + action + '"]')
  const name = touch ? 'phone' : 'desktop'
  const shot = async (label) => {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(380)
    await page.screenshot({ path: 'test-results/' + prefix + '-' + label + '-' + name + '.jpg', quality: 92 })
  }
  const fits = async () =>
    assert.ok(await page.locator('#panel').evaluate((p) => p.scrollWidth <= p.clientWidth + 1))
  const snap = async () =>
    page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      const w = JSON.parse(localStorage.getItem('dd.solo')).world
      return { p: w.players.me, s: w.dhoram }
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
  const prompt = (text) => page.waitForSelector('#interact:not(.walking):has-text("' + text + '")')
  const reach = async (id, text) => {
    await go('#radar')
    await click('guide:bell' + id)
    await prompt(text)
  }
  await page.goto('http://127.0.0.1:' + port + '/')
  await page.waitForSelector('.census.ready')
  await go('.mageChoice [data-lineage="elf"]')
  await go('.mageChoice [data-appearance="woman"]')
  await go('.gateway [data-do=enter]')
  if (!touch) await page.mouse.move(30, 320)
  await page.waitForSelector('#heroName')
  assert.ok((await snap()).p.darkElf)
  await go('#radar')
  await click('horizon')
  await go('[data-future]')
  await go('[data-shore="1"]')
  // A rehearsal creates the reusable WebGL canvas without a speaker ID.
  // The next journal must still inherit its own sizing and accessibility.
  await go('.farRoute [data-way="1"]')
  await go('[data-rehearse]')
  await page.waitForSelector('.farBoss canvas')
  await go('[data-return]')
  await go('.farRoute [data-way="0"]')
  await go('[data-via-orsava]')
  await go('.seaOrigin')
  await go('.sunCross')
  await prompt('barge to Orsava')
  await go('#interact')
  await prompt('Return to the Red Scar')
  await go('#radar')
  await fits()
  await go('.cageCross')
  await prompt('freight cage to Dhoram')
  await go('#interact')
  await prompt('Return to Veyra')
  assert.equal(dhoramZone((await snap()).p.x), 0)
  await shot('landing')
  await go('#radar')
  await page.waitForSelector('.ironLog')
  await fits()
  await shot('map')
  await click('guide:bell1')
  await prompt('Insert Sada')
  await go('#interact')
  await page.waitForSelector('.ironStory canvas')
  await fits()
  await shot('journal')
  if (touch) await page.setViewportSize({ width: 844, height: 390 })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(
    () => {
      const panel = document.querySelector('#panel')
      const portrait = panel.querySelector('.ironStory .sunPortrait')
      const canvas = portrait?.querySelector('#speaker')
      const action = panel.querySelector('.ironStory button')
      return (
        canvas &&
        canvas.clientWidth <= portrait.clientWidth + 1 &&
        action.getBoundingClientRect().bottom <= panel.getBoundingClientRect().bottom + 1
      )
    },
    null,
    { timeout: 3000 },
  )
  if (touch) {
    await shot('journal-wide')
    await page.setViewportSize({ width: 390, height: 844 })
  }
  await click('bell:1')
  assert.equal((await snap()).p.dhoramQuest, 1)
  await enter()
  assert.equal((await snap()).p.dhoramQuest, 1)
  await reach(2, 'Release the bright cable')
  await go('#interact')
  assert.equal((await snap()).p.dhoramQuest, 2)
  await reach(0, 'Return to Veyra')
  await go('#interact')
  await prompt('freight cage to Dhoram')
  console.log('Passed barge and cage, quest, walking and reload', name)
  if (touch) await page.setViewportSize({ width: 844, height: 390 })
  const checkpoint = async (i, q) => {
    const w = createWorld()
    const p = mage(w, 'me', 'Isolde', {
      version: 2,
      level: 37,
      appearance: 'woman',
      darkElf: true,
      dhoramQuest: q,
      armors: [7],
      weapons: [7],
    })
    Object.assign(p, { x: bells[i].x, z: bells[i].z })
    w.dhoram.renew = [900, 900, 900]
    w.time = 96
    await enter(w)
  }
  for (const [i, q] of [
    [3, 2],
    [10, 5],
  ]) {
    await checkpoint(i, q)
    await prompt('Enter')
    await go('#interact')
    await prompt('Return to')
    assert.equal(dhoramZone((await snap()).p.x), bells[i + 1].zone)
    await go('#interact')
    await prompt('Enter')
    assert.equal(dhoramZone((await snap()).p.x), 0)
  }
  await checkpoint(9, 4)
  await prompt('Match Torven')
  await go('#interact')
  await page.waitForSelector('.ironStory .fork')
  await fits()
  for (const [i, k] of [
    [17, 1],
    [17, 0],
    [17, 1],
    [18, 2],
    [17, 0],
  ]) {
    await click('bell:' + i)
    await page.waitForTimeout(125)
    assert.equal((await snap()).p.tuning, k)
  }
  assert.equal((await snap()).p.dhoramQuest, 5)
  await checkpoint(16, 6)
  await prompt('Lift to Karstwatch')
  await go('#interact')
  await prompt('Lift to Garn Hold')
  for (const [i, q, title, key, lever, label, again] of [
    [5, 2, 'the Hollow Cantor', 'choir', 6, 'Ring the low bell', 'Echo the low bell'],
    [12, 5, 'Inara', 'crucible', 14, 'Vent the bed', 'Vent the steam'],
  ]) {
    await checkpoint(i, q)
    await prompt('Awaken ' + title)
    await go('#interact')
    await page.waitForSelector('#boss')
    await reach(lever, label)
    await go('#interact')
    await prompt('solo lever')
    await go('#interact')
    await prompt(again)
    await go('#interact')
    await page.waitForSelector('#goal:has-text("Strike")')
    assert.equal((await snap()).s[key].phase, 'strike')
    await shot(key)
  }
  console.log('Passed both dungeons, tuning, lifts and both timed wards', name)
  await page.close()
}
try {
  mkdirSync('test-results', { recursive: true })
  await Promise.race([
    once(server.stdout, 'data'),
    stopped.then(([code]) => {
      throw new Error('Test server exited during startup with code ' + code)
    }),
  ])
  browser = safari
    ? await webkit.launch({ executablePath: safari })
    : await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  await tour(false)
  await tour(true)
  assert.deepEqual(errors, [])
  console.log('Passed Dhoram desktop and touch checks.')
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: 'test-results/' + prefix + '-failure.jpg' })
  console.error(errors)
  throw error
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
