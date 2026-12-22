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
const data = mkdtempSync(join(tmpdir(), 'dark-dance-controls-'))
const server = spawn(process.execPath, ['server.js', ...process.argv.slice(2)], {
  env: {
    ...process.env,
    PORT: port,
    HOST: '127.0.0.1',
    DARK_DANCE_DATA_DIR: data,
    DARK_DANCE_HOST_KEY: '',
    DARK_DANCE_PUBLIC_URL: '',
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
  assert.equal(await page.locator('#frameReport').evaluate(el => getComputedStyle(el).display), 'block')
  assert.equal(await page.isChecked('#adaptive'), true)
  await page.uncheck('#adaptive')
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
    const labelScale = Math.min(2, Math.sqrt(4000000 / (result.w * result.h)))
    assert.equal(result.label, Math.floor(result.w * labelScale))
  }
  await page.reload()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('dd.settings')))
  assert.equal(saved.adaptive, false)
  assert.equal(saved.quality, 1)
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
