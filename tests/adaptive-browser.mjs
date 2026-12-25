// Exercise a real production client with an imposed animation clock. This
// checks the final WebGL surface under the two controllers, not device fps.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { staticSite } from '../src/server/static-site.js'

const browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })

async function replay(dist, reference) {
  const assets = staticSite(resolve(dist))
  const http = createServer((req, res) => {
    if (req.url === '/realm-status') return res.end(JSON.stringify({ available: true, online: 0, capacity: 200 }))
    return assets(req, res)
  })
  let page
  try {
    http.listen(0, '127.0.0.1')
    await once(http, 'listening')
    page = await browser.newPage({ viewport: { width: 1097, height: 659 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1.75 })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.addInitScript(() => {
      localStorage.setItem('dd.settings', JSON.stringify({ quality: .75, resolution: 100, adaptive: true, priority: 'auto' }))
      const frame = window.requestAnimationFrame.bind(window)
      let last = -1
      window.requestAnimationFrame = callback => frame(time => {
        const run = window.run
        if (!run) return callback(time)
        if (time !== last) {
          last = time
          run.clock ??= time
          run.clock += 1000 / (run.step++ < 450 ? 15 : 30)
        }
        callback(run.clock)
      })
    })
    await page.goto('http://127.0.0.1:' + http.address().port + '/')
    await page.waitForSelector('.census.ready')
    await page.click('.gateway [data-do=enter]')
    await page.waitForSelector('#heroName')
    await page.waitForSelector('#loading', { state: 'hidden' })
    const samples = await page.evaluate(async () => {
      const canvas = document.querySelector('#realm')
      const run = window.run = { step: 0 }
      const rows = []
      const start = () => {
        if (rows.at(-1)?.width !== canvas.width)
          rows.push({ step: run.step, width: canvas.width, height: canvas.height })
      }
      start()
      await new Promise(resolve => {
        function observe() {
          start()
          if (run.step >= 1350) resolve()
          else requestAnimationFrame(observe)
        }
        requestAnimationFrame(observe)
      })
      return { rows, quality: JSON.parse(localStorage.getItem('dd.settings')).quality,
        lost: canvas.getContext('webgl2').isContextLost() }
    })
    console.log(JSON.stringify({ reference, ...samples }))
    assert.deepEqual(errors, [])
    assert.equal(samples.lost, false)
    assert.equal(samples.quality, .75)
    assert.equal(samples.rows[0].width, 822)
    assert.ok(samples.rows.some(row => row.width === 658 && row.step < 450))
    if (!reference) assert.deepEqual(samples.rows.map(row => row.width), [822, 658, 731, 822])
  } finally {
    await page?.close()
    http.close()
  }
}

try {
  if (process.argv[2]) await replay(process.argv[2], true)
  await replay('dist', false)
} finally { await browser.close() }
