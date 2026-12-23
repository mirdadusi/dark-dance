// Run against the same shell and stylesheet as the public client. The
// WebKit run checks sizing and touch taps, Chromium also drives two fingers.
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright'

const safari = process.env.WEBKIT_BIN
const port = safari ? '5035' : '5034'
const data = mkdtempSync(join(tmpdir(), 'velthrain-controls-'))
const server = spawn(process.execPath, ['server.js', ...process.argv.slice(2)], {
  env: {
    ...process.env,
    PORT: port,
    HOST: '127.0.0.1',
    VELTHRAIN_DATA_DIR: data,
    VELTHRAIN_HOST_KEY: '',
    VELTHRAIN_PUBLIC_URL: '',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const stopped = once(server, 'exit')
const errors = []
let browser

// Stress a crowded public HUD in a solo fixture. Show every shortcut only
// during this synchronous layout read, then restore before the next frame.
function checkHud(touch) {
  const hud = document.querySelector('#play')
  const temporary = [
    ...hud.querySelectorAll('#interact,#bearing,#ultimate,#tradeTool,#party,#whispers,#communityTools'),
  ].filter((e) => e.hidden)
  hud.classList.add('citizen')
  temporary.forEach((e) => {
    e.hidden = false
  })
  const prompt = hud.querySelector('#interact span')
  const saved = prompt.textContent
  prompt.textContent = 'Balance the weighing stones'
  const issues = []
  const controls = [...hud.querySelectorAll('#hud button,#walk,.orb,#whispers')]
    .filter((e) => !e.closest('#whispers') || e.id === 'whispers')
    .map((e) => [e, e.getBoundingClientRect()])
    .filter(([, b]) => b.width && b.height)
  const name = (e) => e.id || e.dataset.do || e.className
  if (controls.filter(([el]) => el.matches('.skill')).length !== 6) issues.push('Missing spell buttons')
  if (touch !== controls.some(([el]) => el.id === 'walk')) issues.push('Unexpected stick visibility')
  for (const [i, [el, box]] of controls.entries()) {
    if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight)
      issues.push(name(el) + ' clipped')
    if (touch && el.matches('.skill,#interact,#openVista,#ultimate,#leap') && Math.min(box.width, box.height) < 44)
      issues.push(name(el) + ' too small')
    if (
      touch &&
      el.matches('.skill,#walk,#openVista,#interact,#ultimate,#leap') &&
      !el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
    )
      issues.push(name(el) + ' unreachable')
    for (const [other, b] of controls.slice(i + 1)) {
      if (
        Math.min(box.right, b.right) - Math.max(box.left, b.left) > 0.5 &&
        Math.min(box.bottom, b.bottom) - Math.max(box.top, b.top) > 0.5
      )
        issues.push(name(el) + ' overlaps ' + name(other))
    }
  }
  prompt.textContent = saved
  temporary.forEach((e) => {
    e.hidden = true
  })
  hud.classList.remove('citizen')
  return issues
}

async function tabletControls(page) {
  const tap = selector => page.tap('#touchLayout ' + selector)
  const order = () => page.locator('#actions .skill').evaluateAll(buttons =>
    buttons.map((el, i) => ({ i, slot: +el.style.order })).sort((a, b) => a.slot - b.slot).map(b => b.i))
  const defaults = [5, 4, 2, 3, 1, 0]
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.waitForSelector('#touchLayout[data-preview=compact]')
  assert.deepEqual(await order(), defaults)
  assert.match(await page.innerText('#frameReport'), /This session .*250 ms/)
  await tap('[data-layout=classic]')
  assert.deepEqual(await order(), [0, 1, 2, 3, 4, 5])
  await tap('[data-layout=tall]')
  assert.deepEqual(await order(), defaults)
  await tap('[data-slot="4"]')
  await tap('[data-slot="0"]')
  const customized = [1, 4, 2, 3, 5, 0]
  assert.deepEqual(await order(), customized)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForSelector('#touchLayout[data-preview=classic]')
  assert.deepEqual(await order(), customized)
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.waitForSelector('#touchLayout[data-preview=tall]')
  await page.tap('#panel [data-do=done]')
  await page.tap('#panel [data-do=done]')
  assert.deepEqual(await page.evaluate(checkHud, true), [])
  const jump = await page.locator('#leap').boundingBox()
  const bolt = await page.locator('#actions .skill').first().boundingBox()
  assert.ok(Math.abs(jump.y - bolt.y) < 3 && jump.x - bolt.x < 85 && jump.x > bolt.x)
  const bounds = await page.locator('#actions').boundingBox()
  assert.ok(bounds.width < 160 && bounds.height > 180)
  await page.tap('#leap')
  await page.waitForSelector('#leap[data-cool="1"]')
  await page.waitForFunction(() => !document.querySelector('.skill:nth-child(2) em').style.background)
  const mana = () => page.locator('#mp').evaluate(el => parseInt(el.textContent))
  const initial = await mana()
  // The slot that previously held the potion should cast Fireball now.
  await page.touchscreen.tap(bounds.x + 30, bounds.y + 30)
  await page.waitForFunction(mp => parseInt(document.querySelector('#mp').textContent) < mp, initial)
  await page.reload()
  await page.waitForSelector('.census.ready')
  assert.deepEqual(await order(), customized)
  await page.tap('.gateway [data-do=enter]')
  await page.waitForSelector('#heroName')
  await page.tap('[data-do=pause]')
  await page.tap('#panel [data-do=settings]')
  await page.tap('#visualDetail summary')
  assert.equal(await page.inputValue('#detail-weather'), 'minimal')
  assert.equal(await page.inputValue('#detail-priority'), 'sharp')
  assert.equal(await page.isDisabled('#detail-priority'), true)
  await tap('[data-reset-layout]')
  assert.deepEqual(await order(), defaults)
  assert.equal(await page.locator('#actions').getAttribute('data-layout'), 'compact')
}

async function tour(touch) {
  const sizes = touch
    ? [
        [320, 568],
        [375, 667],
        [390, 844],
        [430, 932],
        [540, 720],
        [568, 320],
        [667, 375],
        [812, 375],
        [932, 430],
        [768, 1024],
        [820, 1180],
        [720, 480],
        [960, 600],
        [1024, 600],
        [1280, 800],
        [1536, 960],
        [1024, 768],
        [1180, 820],
        [1366, 1024],
        [844, 390],
      ]
    : [
        [1280, 720],
        [1440, 900],
        [1024, 768],
        [1366, 768],
      ]
  const page = await browser.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
    isMobile: touch,
    hasTouch: touch,
    deviceScaleFactor: touch ? 3 : 2,
  })
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(60000)
  await page.goto('http://127.0.0.1:' + port + '/')
  await page.waitForSelector('.census.ready')
  await page.click('.gateway [data-do=enter]')
  await page.waitForSelector('#heroName')
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [width, height])
    if (touch) await page.waitForFunction(
      () => document.querySelector('#hud').classList.contains('touchCluster') === (innerWidth >= 720 && innerHeight >= 480),
    )
    const issues = await page.evaluate(checkHud, touch)
    assert.deepEqual(issues, [], width + '×' + height + ' ' + issues.join(', '))
  }
  console.log('Passed', sizes.length, touch ? 'phone and tablet sizes' : 'desktop sizes')
  if (touch) {
    if (!safari) {
      const session = await page.context().newCDPSession(page)
      const mage = () =>
        page.evaluate(() => {
          window.dispatchEvent(new Event('pagehide'))
          const { x, z, mp } = JSON.parse(localStorage.getItem('dd.solo')).world.players.me
          return { x, z, mp }
        })
      const before = await mage()
      for (const [type, span] of [
        ['touchStart', 40],
        ['touchMove', 70],
        ['touchMove', 115],
        ['touchEnd', 0],
      ]) {
        const touchPoints = span
          ? [
              { x: 420 - span, y: 145, id: 1 },
              { x: 420 + span, y: 145, id: 2 },
            ]
          : []
        await session.send('Input.dispatchTouchEvent', { type, touchPoints })
      }
      await page.waitForTimeout(300)
      assert.deepEqual(await mage(), before)
      assert.equal(await page.isVisible('#bearing'), false, 'Pinching must not rotate the camera')
    }
    await page.tap('.skill:nth-child(2)')
  } else {
    await page.mouse.wheel(0, -50)
    await page.keyboard.press('NumpadAdd')
    await page.keyboard.press('2')
  }
  await page.waitForFunction(() => !document.querySelector('#mp').textContent.startsWith('100/'))
  await page.waitForTimeout(700)
  await page.keyboard.press('Escape')
  await page.click('#panel [data-do="settings"]')
  await page.waitForSelector('#frameReport')
  assert.match(await page.innerText('#frameReport'), /fps .*longest frame .* px/)
  assert.match(await page.innerText('#frameReport'), /Weather effects .*k triangles .*draws .*game loop .* ms/)
  assert.equal(await page.locator('#frameReport').evaluate(el => getComputedStyle(el).display), 'block')
  assert.equal(await page.isChecked('#adaptive'), true)
  await page.click('#visualDetail summary')
  const choices = { weather:'minimal', scenery:'light', characters:'full', priority:'sharp' }
  for (const [key, value] of Object.entries(choices)) {
    const id = '#detail-' + key
    assert.equal(await page.inputValue(id), 'auto')
    await page.selectOption(id, value)
  }
  await page.uncheck('#adaptive')
  assert.equal(await page.isDisabled('#detail-priority'), true)
  for (const [quality, limit] of [
    ['1.25', touch ? 2100000 : 3200000],
    ['0.75', touch ? 810000 : 1180000],
    ['1', touch ? 1350000 : 2000000],
  ]) {
    await page.selectOption('#quality', quality)
    const result = await page.evaluate(() => {
      const { width, height } = document.querySelector('#realm')
      return { width, height, w: innerWidth, h: innerHeight, label: document.querySelector('#labels').width }
    })
    const ratio = Math.min(+quality, Math.sqrt(limit / (result.w * result.h)))
    assert.equal(result.width, Math.floor(result.w * ratio))
    assert.equal(result.height, Math.floor(result.h * ratio))
    const labelScale = Math.min(touch && +quality < 1 ? 1 : 2, Math.sqrt(4000000 / (result.w * result.h)))
    assert.equal(result.label, Math.floor(result.w * labelScale))
  }
  if (touch) await tabletControls(page)
  else assert.equal(await page.locator('#touchLayout').count(), 0)
  await page.reload()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('dd.settings')))
  assert.equal(saved.adaptive, false)
  assert.equal(saved.quality, 1)
  for (const [key, value] of Object.entries(choices)) assert.equal(saved[key], value)
  await page.close()
}
try {
  await Promise.race([
    once(server.stdout, 'data'),
    stopped.then(([code]) => {
      throw new Error('Controls server stopped before startup with code ' + code)
    }),
  ])
  browser = safari
    ? await webkit.launch({ executablePath: safari })
    : await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  await tour(false)
  await tour(true)
  assert.deepEqual(errors, [])
  console.log('Passed controls, rotations, crowded public HUD and spell input.')
} finally {
  await browser?.close()
  server.kill()
  await stopped
  rmSync(data, { recursive: true, force: true })
}
