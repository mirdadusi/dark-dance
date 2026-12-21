import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright'
import { createWorld, join as mage, saveWorld } from '../src/core/sim.js'
import { reeds, selkaZone } from '../src/expeditions/selka/selka-plan.js'
const safari = process.env.WEBKIT_BIN
const prefix = safari ? 'dd021-safari' : 'dd021-selka'
const data = mkdtempSync(join(tmpdir(), 'dark-dance-selka-'))
const port = safari ? '4996' : '4985'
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
  page.setDefaultTimeout(safari ? 60000 : 40000)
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
      return { p: w.players.me, s: w.selka }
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
    await click('guide:reed' + id)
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
  // A rehearsal creates the reusable WebGL canvas without a speaker ID.
  // The next journal must still inherit its own sizing and accessibility.
  await go('.farRoute [data-way="1"]')
  await go('[data-rehearse]')
  await page.waitForSelector('.farBoss canvas')
  await go('[data-return]')
  await go('.farRoute [data-way="0"]')
  await go('[data-via-eirn]')
  await go('.seaOrigin')
  await go('.eirnCross')
  await prompt('ferry to Eirn')
  await go('#interact')
  await prompt('Sail to the Fen')
  await go('#radar')
  await fits()
  await go('.riverCross')
  await prompt('cutter to Selka')
  await go('#interact')
  await prompt('Return to Gullwatch')
  assert.equal(selkaZone((await snap()).p.x), 0)
  await shot('landing')
  await go('#radar')
  await page.waitForSelector('.reedLog')
  await fits()
  await shot('map')
  await click('guide:reed1')
  await prompt('Read Linn')
  await go('#interact')
  await page.waitForSelector('.reedStory canvas')
  await fits()
  await shot('journal')
  if (touch) await page.setViewportSize({ width: 844, height: 390 })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(
    () => {
      const panel = document.querySelector('#panel')
      const portrait = panel.querySelector('.reedStory .sunPortrait')
      const canvas = portrait?.querySelector('#speaker')
      const action = panel.querySelector('.reedStory button')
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
  await click('reed:1')
  assert.equal((await snap()).p.selkaQuest, 1)
  await enter()
  assert.equal((await snap()).p.selkaQuest, 1)
  await reach(2, 'flood key')
  await go('#interact')
  assert.equal((await snap()).p.selkaQuest, 2)
  await reach(0, 'Return to Gullwatch')
  await go('#interact')
  await prompt('cutter to Selka')
  console.log('Passed both ferries, quest, walking and reload', name)
  if (touch) await page.setViewportSize({ width: 844, height: 390 })
  const checkpoint = async (i, q) => {
    const w = createWorld()
    const p = mage(w, 'me', 'Isolde', {
      version: 2,
      level: 31,
      appearance: 'woman',
      darkElf: true,
      selkaQuest: q,
      armors: [7],
      weapons: [7],
    })
    Object.assign(p, { x: reeds[i].x, z: reeds[i].z })
    w.selka.renew = [900, 900, 900]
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
    assert.equal(selkaZone((await snap()).p.x), reeds[i + 1].zone)
    await go('#interact')
    await prompt('Enter')
    assert.equal(selkaZone((await snap()).p.x), 0)
  }
  for (const [i, q, title] of [
    [8, 3, 'Fit the wheel'],
    [9, 4, 'Align Yrsa'],
  ]) {
    await checkpoint(i, q)
    await prompt(title)
    await go('#interact')
    await page.waitForSelector('.reedStory canvas')
    await fits()
    await click('reed:' + i)
    assert.equal((await snap()).p.selkaQuest, q + 1)
  }
  await checkpoint(16, 6)
  await prompt('Lift to Reedcross')
  await go('#interact')
  await prompt('Lift to Highweir')
  await go('#interact')
  await prompt('Lift to Reedcross')
  for (const [i, q, title, key, promptText] of [
    [5, 2, 'Vessa', 'mill', 'Open the inlet'],
    [12, 5, 'Hadrun', 'vault', 'Cross the ford'],
  ]) {
    await checkpoint(i, q)
    await prompt('Awaken ' + title)
    await go('#interact')
    await page.waitForSelector('#boss')
    await reach(i + 1, promptText)
    await go('#interact')
    await prompt('solo lever')
    await go('#interact')
    if (i === 12) {
      await prompt('Cross back')
      await go('#interact')
    }
    await page.waitForSelector('#goal:has-text("Strike")')
    assert.equal((await snap()).s[key].phase, 'strike')
    assert.ok(await page.locator('#toast:has-text("has risen")').isHidden())
    await shot(key)
  }
  console.log('Passed both dungeons, Highweir, lift and both timed wards', name)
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
  console.log('Passed Selka desktop and touch checks.')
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
