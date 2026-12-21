import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as path } from 'node:path'
import { chromium } from 'playwright'
import { createWorld, join, saveWorld, advanceTime } from '../src/core/sim.js'

const data = mkdtempSync(path(tmpdir(), 'dark-dance-underking-'))
const port = 5087
const server = spawn(process.execPath, ['server.js', ...process.argv.slice(2)], {
  env: {
    ...process.env,
    PORT: String(port),
    HOST: '127.0.0.1',
    DARK_DANCE_DATA_DIR: data,
    DARK_DANCE_PUBLIC_URL: '',
    DARK_DANCE_HOST_KEY: '',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const stopped = once(server, 'exit')
let browser, page
const errors = []
const wait = (t) => page.waitForTimeout(t)
const press = (key) => page.keyboard.press(key)
const click = (id) =>
  page
    .locator('#panel [data-do="' + id + '"]')
    .first()
    .click()
const see = (s, t) => page.locator(s).filter({ hasText: t }).first().waitFor()
const shot = async (id) => {
  await wait(320)
  return page.screenshot({ path: 'test-results/underking-' + id + '.jpg', quality: 91 })
}
const snap = () =>
  page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    const w = JSON.parse(localStorage.getItem('dd.solo')).world,
      p = w.players.me
    const boss = w.enemies.find((e) => e.abyss === 0 && e.kind === 'warden')
    return {
      x: p.x,
      z: p.z,
      hp: p.hp,
      combat: p.combat,
      depths: p.depths,
      done: w.abyss[0]?.done,
      mask: w.abyss[0]?.mask,
      boss: boss?.hp,
      act: boss?.act,
      walking: document.querySelector('#interact').classList.contains('walking'),
      prompt: document.querySelector('#interact').innerText,
    }
  })
async function setup() {
  const w = createWorld()
  join(w, 'me', 'Vael', {
    level: 20,
    version: 2,
    appearance: 'woman',
    talents: [8, 5, 6],
    armor: 6,
    armors: [6],
    weapons: [7],
    weapon: 7,
  })
  advanceTime(w, 107)
  await page.goto('http://127.0.0.1:' + port + '/')
  await page.evaluate((s) => localStorage.setItem('dd.solo', JSON.stringify(s)), saveWorld(w))
  await page.reload()
  await click('enter')
  await see('#heroName', 'Vael')
  if (!(await page.locator('.scenic #bar').count())) await page.click('#openVista')
}
async function guide(i, text) {
  const limit = Date.now() + 85000
  while (Date.now() < limit) {
    const p = await snap()
    assert.ok(p.hp > 0)
    if (!p.walking && !p.prompt.includes('Stop walking') && p.prompt.includes(text)) return
    if (p.combat > 0) {
      await page.keyboard.down('1')
      await press('2')
      await wait(1200)
      await page.keyboard.up('1')
    } else if (!p.walking) {
      await press('m')
      await click('guide:abyss' + i)
      await wait(500)
    }
    await wait(360)
  }
  throw Error('Could not reach ' + text)
}
try {
  mkdirSync('test-results', { recursive: true })
  await once(server.stdout, 'data')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(String(e))
  })
  page.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text())
      console.error(e.text().slice(0, 800))
    }
  })
  page.setDefaultTimeout(18000)
  await setup()
  await press('m')
  await click('travel:5')
  await wait(650)
  await press('m')
  await click('abyss:0')
  await wait(1100)
  assert.ok((await snap()).x > 1750)
  await shot('crypt')
  await press('m')
  await see('#panel', 'Pearl Ossuary')
  await shot('map')
  await press('m')
  for (const [i, name] of ['Break the Salt', 'Break the Ivory', 'Awaken Vesper'].entries()) {
    await guide(i, name)
    console.log('Reached', name, await snap())
    await press('t')
    await wait(380)
    if (i < 2) assert.equal((await snap()).mask, i ? 3 : 1)
  }
  await wait(750)
  await shot('entrance')
  await wait(2350)
  await page.keyboard.down('1')
  let act = -1
  for (let i = 0; i < 60; i++) {
    const current = await snap()
    if (current.done) break
    if (current.act !== act) {
      act = current.act
      await shot('act' + act)
    }
    await press('2')
    await wait(450)
  }
  await page.keyboard.up('1')
  const victory = await snap()
  console.log('After fight', victory)
  assert.equal(victory.depths, 1)
  await guide(3, 'Mirror Reservoir')
  await press('t')
  await wait(1200)
  assert.ok((await snap()).x > 1870)
  await shot('mirror')
  await page.reload()
  await click('enter')
  await see('#heroName', 'Vael')
  assert.equal((await snap()).depths, 1)
  assert.ok((await snap()).x > 1870)
  assert.deepEqual(errors, [])
  console.log('Lower floors, combat, cinematic, rewards, stairs and reload passed.')
} catch (error) {
  console.error(await snap().catch(() => null))
  if (page && !page.isClosed()) await shot('error')
  throw error
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
