// Run from the game checkout after npm run build. A fresh browser and a
// disposable loopback realm are used for each run. Keep HTTP caching enabled.
// node tests/render-profile.mjs redmi before-1
// node tests/render-profile.mjs mac before-1
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { attachRooms } from '../src/rooms.js'
import { staticSite } from '../src/server/static-site.js'
import { admitCitizens, indexCitizens } from '../src/server/citizens.js'
import { depart, partyStore } from '../src/server/party-store.js'

const [, , device, label = String(Date.now())] = process.argv
const allocationInterval = process.env.VELTHRAIN_SAMPLE_ALLOCATIONS === '1' ? 32768 : 0
const presets = {
  redmi: { viewport: { width: 1097, height: 659 }, deviceScaleFactor: 1.75, hasTouch: true, isMobile: true, quality: .75 },
  // Force the emergency tier for the historical 658 × 395 report. This
  // does not change the preset, adaptive rules or user settings in-game.
  compact: { viewport: { width: 1097, height: 659 }, deviceScaleFactor: 1.75, hasTouch: true, isMobile: true, quality: .6 },
  mac: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, hasTouch: false, isMobile: false, quality: 2 },
}
assert.ok(Object.hasOwn(presets, device) && /^[a-zA-Z0-9_-]{1,60}$/.test(label),
  'Use node tests/render-profile.mjs redmi|compact|mac [label]')
const { quality, ...viewport } = presets[device]
const output = join('test-results', 'render-' + device + '-' + label + '.json')
assert.ok(!existsSync(output), 'Choose a new label to preserve previous results')
assert.ok(existsSync('dist/index.html'), 'Build the production client first')
const rounded = n => +n.toFixed(2)
function distribution(values) {
  if (!values.length) return null
  const sorted = values.slice().sort((a, b) => a - b)
  const p = q => rounded(sorted[Math.ceil(sorted.length * q) - 1])
  return { count: values.length, mean: rounded(values.reduce((a, b) => a + b) / values.length),
    median: p(.5), p95: p(.95), p99: p(.99), max: p(1) }
}

// Keep the browser observer independent of the game's opt-in timer. Count
// realm submissions across every pass, including shadows. Never read pixels.
function install({ name, quality }) {
  localStorage.setItem('dd.settings', JSON.stringify({ quality, resolution: 100, adaptive: false, shadow: -1 }))
  localStorage.setItem('dd.accountName', JSON.stringify(name))
  localStorage.setItem('dd.realmLandscape', 'true')
  performance.setResourceTimingBufferSize(1000)
  let current, previous, calls = 0, triangles = 0
  const gl = WebGL2RenderingContext.prototype
  for (const method of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    const draw = gl[method]
    const count = method.includes('Elements') ? 1 : 2
    const instanced = method.endsWith('Instanced')
    gl[method] = function () {
      if (current && this.canvas.id === 'realm') {
        calls++
        if (arguments[0] === 4) triangles += arguments[count] * (instanced ? arguments[arguments.length - 1] : 1) / 3
      }
      return draw.apply(this, arguments)
    }
  }
  function frame(time) {
    if (current) {
      if (previous != null) current.intervals.push(time - previous)
      previous = time
      if (calls) {
        current.calls.push(calls)
        current.triangles.push(triangles)
      }
    }
    calls = triangles = 0
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  addEventListener('submit', event => {
    if (event.target.id === 'accountForm') window.submitted = performance.now()
  }, true)
  addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.do
    if (!current || (action !== 'schools' && !action?.startsWith('see:'))) return
    const begin = performance.now(), samples = current.menu
    requestAnimationFrame(() => samples.push(performance.now() - begin))
  }, true)
  window.beginPhase = () => {
    previous = undefined
    calls = triangles = 0
    current = { start: performance.now(), intervals: [], calls: [], triangles: [], menu: [] }
  }
  window.endPhase = () => {
    const row = current
    current = undefined
    return { ...row, end: performance.now(), bearing: document.querySelector('#bearing').textContent,
      worldClock: document.querySelector('#timeLabel').textContent }
  }
}

// Only count server events for this synthetic mage. Do not retain WebSocket
// payloads, account names, coordinates, screenshots or invitation details.
function observeRealm(page) {
  let id, previous, stats
  page.on('websocket', ws => ws.on('framereceived', ({ payload }) => {
    const message = JSON.parse(payload)
    if (message.type === 'welcome') id = message.id
    if (message.type !== 'state') return
    if (stats) {
      stats.updates++
      stats.bytes += Buffer.byteLength(payload)
      if (previous) stats.metres += Math.hypot(message.hero.x - previous.x, message.hero.z - previous.z)
      for (const e of message.events) {
        if ((e[0] === 1 && e[1] === id) || (e.type === 'cast' && e.id === id)) stats.casts++
        if ((e[0] === 0 && e[5] === id) || (e.type === 'hit' && e.source === id)) stats.hits++
      }
    }
    previous = message.hero
  }))
  return {
    start() { stats = { updates: 0, bytes: 0, metres: 0, casts: 0, hits: 0 } },
    finish() {
      const row = { ...stats, metres: rounded(stats.metres) }
      stats = undefined
      return row
    },
  }
}

async function startup(page, url, password) {
  await page.goto(url)
  await page.waitForSelector('.census.ready')
  await page.fill('#pass', password)
  if (await page.locator('#conduct').isVisible()) await page.check('#conduct')
  await page.click('#accountForm .primary')
  await page.waitForSelector('.scenic #heroName')
  await page.waitForSelector('#loading', { state: 'hidden' })
  return page.evaluate(async () => {
    await new Promise(requestAnimationFrame)
    const ready = performance.now()
    const resources = performance.getEntriesByType('resource')
    const canvas = document.querySelector('#realm'), gl = canvas.getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      submitToPlayMs: Math.round(ready - window.submitted),
      navigationToPlayMs: Math.round(ready),
      resources: resources.length,
      transferBytes: resources.reduce((s, e) => s + e.transferSize, 0),
      zeroTransferResources: resources.filter(e => !e.transferSize && e.decodedBodySize).length,
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null,
      msaa: gl.getContextAttributes().antialias, buffer: [canvas.width, canvas.height],
    }
  })
}

async function metrics(cdp) {
  const { metrics } = await cdp.send('Performance.getMetrics')
  return Object.fromEntries(metrics.map(({ name, value }) => [name, value]))
}

async function measure(page, cdp, realm, action) {
  // Use a separate diagnostic pass. Sampling itself changes frame cost.
  if (allocationInterval) await cdp.send('HeapProfiler.startSampling', {
    samplingInterval: allocationInterval,
    includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true,
  })
  const before = await metrics(cdp)
  realm.start()
  await page.evaluate(() => window.beginPhase())
  await action()
  const row = await page.evaluate(() => window.endPhase())
  const server = realm.finish()
  const after = await metrics(cdp)
  let allocations
  if (allocationInterval) {
    const { profile } = await cdp.send('HeapProfiler.stopSampling')
    // Drop stacks, symbols, script URLs and samples immediately after aggregation.
    const bytes = node => node.selfSize + node.children.reduce((sum, item) => sum + bytes(item), 0)
    allocations = { intervalBytes: allocationInterval, samples: profile.samples.length,
      estimatedMiB: rounded(bytes(profile.head) / 1048576) }
    assert.ok(allocations.samples > 0, 'Allocation sampler returned no samples')
  }
  const { intervals, menu, calls, triangles } = row
  assert.ok(intervals.length > 1 && server.updates && calls.length, 'Empty measurement')
  const ms = key => rounded((after[key] - before[key]) * 1000)
  return {
    elapsedMs: rounded(row.end - row.start), bearing: row.bearing, worldClock: row.worldClock,
    fps: rounded(1000 * intervals.length / intervals.reduce((a, b) => a + b)),
    callbackMs: distribution(intervals),
    hitches50: intervals.filter(ms => ms >= 50).length, freezes250: intervals.filter(ms => ms >= 250).length,
    draws: distribution(calls), triangles: distribution(triangles), menuClickToFrameMs: distribution(menu),
    mainThread: { taskMs: ms('TaskDuration'), scriptMs: ms('ScriptDuration'), layoutMs: ms('LayoutDuration'),
      heapStartMiB: rounded(before.JSHeapUsedSize / 1048576), heapEndMiB: rounded(after.JSHeapUsedSize / 1048576) },
    server, allocations,
  }
}

const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-render-'))
const serve = staticSite(resolve('dist'))
const http = createServer((req, res) => {
  if (req.url === '/realm-status') return res.end(JSON.stringify(http.realmStatus()))
  return serve(req, res)
})
let browser, stop
try {
  const name = 'Rowan', password = randomUUID()
  const store = partyStore(dataDir)
  const room = store.realm()
  room.members = new Set()
  indexCitizens(room)
  const { id, hash } = await admitCitizens()(room, { ip: '::1', ws: { readyState: 1 } },
    { action: 'register', name, password, conduct: true }, () => true)
  room.world.players[id].level = 10
  depart(room, id, hash)
  store.save(room)
  stop = attachRooms(http, { dataDir })
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  const url = 'http://127.0.0.1:' + http.address().port + '/'
  browser = await chromium.launch({
    ...(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' }),
    args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
  })
  const context = await browser.newContext({ ...viewport, locale: 'en-US' })
  const errors = []
  async function open() {
    const page = await context.newPage()
    page.on('pageerror', e => errors.push(e.message))
    await page.addInitScript(install, { name, quality })
    return page
  }
  const coldPage = await open()
  const cold = await startup(coldPage, url, password)
  await coldPage.close()
  await new Promise(resolve => setTimeout(resolve, 300))
  assert.equal(http.realmStatus().online, 0)
  const page = await open()
  const realm = observeRealm(page)
  const cached = await startup(page, url, password)
  assert.ok(cold.submitToPlayMs && cached.submitToPlayMs)
  assert.deepEqual(cached.buffer, cold.buffer)
  const cdp = await context.newCDPSession(page)
  await cdp.send('Performance.enable')
  const click = selector => viewport.hasTouch ? page.tap(selector) : page.click(selector)
  async function diagnostics() {
    await click('[data-do=pause]')
    await click('#panel [data-do=settings]')
    await click('#panel [data-do=diagnostics]')
    await page.waitForSelector('#profileToggle')
  }
  async function resume() {
    await click('.diagnostic [data-do=back]')
    await click('#panel [data-do=done]')
    await click('#panel [data-do=done]')
  }
  await page.waitForTimeout(2000)
  await diagnostics()
  const { game, revision, graphics, timing } = JSON.parse(await page.textContent('#diagnosticPayload'))
  assert.equal(graphics.preset, quality)
  assert.equal(graphics.quality, quality)
  assert.equal(graphics.adaptive, false)
  const result = { device, ...viewport, browser: browser.version(), game, revision, graphics, cold, cached, timing }
  async function play(action) {
    await click('#profileToggle')
    await resume()
    const row = await measure(page, cdp, realm, action)
    await diagnostics()
    await click('#profileToggle')
    row.localProfileMs = await page.locator('#profileResults dl').evaluate(dl =>
      Object.fromEntries([...dl.querySelectorAll('dt')].map(dt => {
        const [mean, p95] = dt.nextElementSibling.textContent.split(' / ')
        return [dt.textContent, { mean: +mean, p95: +p95 || p95 }]
      })))
    return row
  }
  result.stationary = await play(() => page.waitForTimeout(3500))
  result.exploration = await play(async () => {
    await page.keyboard.down('w')
    await page.waitForTimeout(2450)
    await page.keyboard.up('w')
    await page.waitForTimeout(200)
  })
  assert.ok(result.exploration.server.metres > 6, 'Did not leave Sanctuary')
  result.combat = await play(async () => {
    for (const key of ['2', '1', '3', '1', '2', '1', '1', '1']) {
      if (viewport.hasTouch) await page.locator('#actions .skill').nth(Number(key) - 1).tap()
      else await page.keyboard.press(key)
      await page.waitForTimeout(475)
    }
  })
  assert.ok(result.combat.server.casts && result.combat.server.hits, 'No confirmed combat')
  await resume()
  result.menu = await measure(page, cdp, realm, async () => {
    await click('#hero')
    await click('#panel [data-do=schools]')
    for (const i of [1, 4, 0, 5, 2, 1, 3]) {
      const tab = '#panel [data-do="see:' + i + '"]'
      await click(tab)
      await page.waitForSelector(tab + '[aria-pressed=true]')
      await page.waitForTimeout(150)
    }
  })
  assert.equal(result.menu.menuClickToFrameMs.count, 8)
  assert.deepEqual(errors, [])
  mkdirSync('test-results', { recursive: true })
  writeFileSync(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' })
  console.log(output, result.game, result.revision, cached.gpu, cold.submitToPlayMs, cached.submitToPlayMs)
  for (const k of ['stationary', 'exploration', 'combat', 'menu']) {
    const r = result[k]
    console.log(k, r.fps, r.callbackMs.p95, r.callbackMs.p99, r.callbackMs.max, r.freezes250, r.server)
  }
} finally {
  await browser?.close()
  stop?.()
  http.close()
  rmSync(dataDir, { recursive: true, force: true })
}
