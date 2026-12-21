import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright'
import { saveWorld } from '../src/core/sim.js'

// Each expedition runs in its own server, save directory and browser contexts.
export async function testExpedition({ key, release, guide, ports, atlas = '[data-future]' }, journey) {
  const safari = process.env.WEBKIT_BIN
  const prefix = release + '-' + key + (safari ? '-safari' : '')
  const data = mkdtempSync(join(tmpdir(), 'dark-dance-' + key + '-'))
  const port = safari ? ports[1] : ports[0]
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
      await page.screenshot({
        path: 'test-results/' + prefix + '-' + label + '-' + name + '.jpg',
        quality: 92,
      })
    }
    const fits = async () =>
      assert.ok(await page.locator('#panel').evaluate((p) => p.scrollWidth <= p.clientWidth + 1))
    const snap = async () =>
      page.evaluate((region) => {
        window.dispatchEvent(new Event('pagehide'))
        const w = JSON.parse(localStorage.getItem('dd.solo')).world
        return { p: w.players.me, s: w[region] }
      }, key)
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
      await click('guide:' + guide + id)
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
    await go(atlas)

    const rehearse = async () => {
      // A rehearsal creates the reusable WebGL canvas without a speaker ID.
      // The next journal must still inherit its own sizing and accessibility.
      await go('.farRoute [data-way="1"]')
      await go('[data-rehearse]')
      await page.waitForSelector('.farBoss canvas')
      await go('[data-return]')
      await go('.farRoute [data-way="0"]')
    }
    await journey({ page, go, click, name, shot, fits, snap, enter, prompt, reach, touch, rehearse })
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
    console.log('Passed', key, 'desktop and touch checks.')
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
}
