// Live build on a disposable server. No test accounts on the public realm.
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createWorld, join as joinWorld, saveWorld } from '../src/core/sim.js'
import { streetPosition } from '../src/world/streets.js'
import { BUILDINGS } from '../src/world/houses.js'
import { speakers, storyProps } from '../src/world/stories.js'

const data = mkdtempSync(join(tmpdir(), 'dark-dance-doors-'))
const port = '4946'
const root = 'http://127.0.0.1:' + port + '/'
const server = spawn(process.execPath, ['server.js'], {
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
const see = (s, t) => page.locator(s).filter({ hasText: t }).first().waitFor()
const shot = (id) => page.screenshot({ path: 'test-results/city-' + id + '.jpg', quality: 94 })
const press = (key) => page.keyboard.press(key)
const wait = (t) => page.waitForTimeout(t)
const snapshot = () =>
  page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    return JSON.parse(localStorage.getItem('dd.solo')).world
  })
const click = (id) =>
  page
    .locator('#panel [data-do="' + id + '"]')
    .first()
    .click()
const ready = (name) => see('#interact:not(.walking)', name)
async function openMap() {
  await press('m')
  await page.waitForSelector('#chart')
}
async function follow(id, text) {
  console.log('Walking to', text)
  await click('guide:' + id)
  await ready(text)
  await wait(350)
}
async function visit(i) {
  const b = BUILDINGS[i]
  await openMap()
  await click('atlas:' + b.town)
  await wait(250)
  await shot('atlas' + i)
  await follow(i, 'Enter ' + b.name)
  await shot('door' + i)
  await press('t')
  await see('#zone', b.name)
  await wait(1200)
  await shot('inside' + i)
  await press('u')
  await wait(300)
  await shot('vista' + i)
  await press('u')
}
async function talk(i, claim = false) {
  await openMap()
  if (!claim) {
    await wait(300)
    await shot('floor' + i)
  }
  await follow(i, 'Talk to ' + speakers[i].name)
  await press('t')
  await page.waitForSelector('#speaker')
  await wait(460)
  await shot((claim ? 'reward' : 'talk') + i)
  await page.click('.cityTopic summary')
  assert.ok(await page.isVisible('.cityTopic q'))
  const offer = '#panel [data-do="story:' + i + '"]'
  await see(offer, claim ? 'Claim reward' : 'Accept quest')
  await click('story:' + i)
  await page.waitForSelector(offer, { state: 'detached' })
  await click('done')
  await page.waitForSelector('#veil', { state: 'hidden' })
}
async function tour(i) {
  await visit(i)
  await talk(i)
  await press('j')
  await click('stories')
  assert.equal(await page.locator('.cityPage').count(), 6)
  await wait(300)
  await shot('journal' + i)
  await press('Escape')
  for (const prop of storyProps.filter((o) => o.building === i)) {
    await openMap()
    await follow('prop' + prop.index, prop.verb + ' the ' + prop.name.toLowerCase())
    await press('t')
    await page.locator('#interact').filter({ hasText: prop.verb }).waitFor({ state: 'hidden' })
    await wait(470)
    await shot('study' + i + '-' + prop.index)
  }
  await talk(i, true)
}
async function start(shared, mobile = false) {
  page = await browser.newPage(
    mobile
      ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1440, height: 900 } },
  )
  page.setDefaultTimeout(30000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(String(e))
  })
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.goto(root)
  await page.waitForSelector('.census.ready')
  if (shared) {
    await page.fill('#accountName', 'Neri')
    await page.fill('#pass', 'Prism and key 39')
    await page.fill('#passAgain', 'Prism and key 39')
    await page.check('#conduct')
    await page.click('#accountForm button')
    await see('#heroName', 'Neri')
  } else {
    await page.click('.gateway [data-do=enter]')
    await see('#heroName', 'Vael')
    await page.click('#openVista')
  }
  await page.waitForSelector('.scenic #bar')
  await wait(400)
}
// Hold the clock and starting position constant just for the brief interval
// when Perrin passes the mage. His conversation itself runs normally.
async function street() {
  await start(false)
  const world = createWorld()
  const mage = joinWorld(world, 'me', 'Vael')
  const { x, z } = streetPosition(0, 7)
  Object.assign(mage, { x, z })
  world.time = 6
  await page.goto(root)
  await page.evaluate(
    (snapshot) => localStorage.setItem('dd.solo', JSON.stringify(snapshot)),
    saveWorld(world),
  )
  await page.reload()
  await page.click('.gateway [data-do=enter]')
  await ready('Talk to Perrin')
  await press('t')
  await see('#heading', 'Perrin')
  await click('ask')
  await see('.streetTalk', 'Elian')
  await wait(450)
  await shot('perrin')
  await follow(0, 'Enter ' + BUILDINGS[0].name)
  await page.close()
  console.log('Street dialogue, local directions and guide to the cathedral passed.')
}
async function touch() {
  await start(false, true)
  const tap = (selector) => page.locator(selector).first().tap()
  const tapButton = (id) => tap('#panel [data-do="' + id + '"]')
  const go = async (i) => {
    const b = BUILDINGS[i]
    await tap('#radar')
    await tapButton('atlas:' + b.town)
    await wait(330)
    await shot('phone-map' + i)
    await tapButton('guide:' + i)
    await ready('Enter ' + b.name)
    await tap('#interact')
    await ready('Leave ' + b.name)
    await wait(500)
    await shot('phone-inside' + i)
    await tap('#radar')
    await tapButton('guide:' + i)
    await ready('Talk to ' + speakers[i].name)
    await tap('#interact')
    await page.waitForSelector('#speaker')
    await wait(500)
    await shot('phone-talk' + i)
  }
  await go(2)
  await tapButton('story:2')
  await tapButton('done')
  await tap('#radar')
  await tapButton('guide:exit')
  await ready('Leave ' + BUILDINGS[2].name)
  await tap('#interact')
  await ready('Enter ' + BUILDINGS[2].name)
  await page.setViewportSize({ width: 844, height: 390 })
  await go(4)
  await tapButton('deliver:2')
  await page.waitForSelector('[data-do="deliver:2"]', { state: 'detached' })
  assert.equal((await snapshot()).players.me.stories[2], 2)
  console.log('Mobile maps, indoor tours and intercity handover passed.')
}
try {
  mkdirSync('test-results', { recursive: true })
  await once(server.stdout, 'data')
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  if (!process.env.TOUCH_ONLY) {
    await street()
    await start(false)
    await tour(0)
    assert.equal((await snapshot()).players.me.stories[0], -1)
    await page.reload()
    await page.click('.gateway [data-do=enter]')
    await see('#zone', BUILDINGS[0].name)
    await openMap()
    await follow('exit', 'Leave ' + BUILDINGS[0].name)
    await press('t')
    await ready('Enter ' + BUILDINGS[0].name)
    await page.close()
    await start(true)
    await tour(1)
    await page.reload()
    await page.waitForSelector('.census.ready')
    await page.fill('#pass', 'Prism and key 39')
    await page.check('#conduct')
    await page.click('#accountForm button')
    await see('#heroName', 'Neri')
    await see('#zone', BUILDINGS[1].name)
    await openMap()
    await see('.routes', 'Fulfilled')
    await follow('exit', 'Leave ' + BUILDINGS[1].name)
    await press('t')
    await ready('Enter ' + BUILDINGS[1].name)
    await page.close()
  }
  await touch()
  assert.deepEqual(errors, [])
  console.log('City routes, conversations, indoor quests, solo and shared saves passed.')
} catch (e) {
  if (page && !page.isClosed()) {
    await shot('failure')
    console.error((await page.locator('body').innerText()).slice(-470), errors)
  }
  throw e
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
