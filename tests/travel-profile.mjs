// ROUNDS=3 node tests/travel-profile.mjs redmi [path/to/reference/dist]
// ROUNDS=3 node tests/travel-profile.mjs mac
// MAP_HOLD_MS=350 ROUNDS=1 node tests/travel-profile.mjs mac
// ENTRY_ONLY=1 node tests/travel-profile.mjs mac [path/to/reference/dist]
// SOAK_SECONDS=1200 node tests/travel-profile.mjs redmi|switched|adaptive|mac [dist]
// Keep one renderer and one synthetic mage across all stops. Only the site
// and production packets travel over loopback. No saved world or account.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { join, resolve } from 'node:path'
import { runSustained, watchPresses } from './sustained-profile.mjs'
import { chromium, webkit } from 'playwright'
import { WebSocketServer } from 'ws'
import { createWorld, join as addMage } from '../src/core/sim.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { staticSite } from '../src/server/static-site.js'
import { CAVES, elders, FALLS } from '../src/world/caverns.js'
import { BUILDINGS } from '../src/world/houses.js'
import { DUNGEONS, entrance, ROOMS, WAYPOINTS } from '../src/world/places.js'

const device = process.argv[2] || 'mac'
const entryOnly = process.env.ENTRY_ONLY === '1'
if (entryOnly) {
  for (const option of ['ROUNDS', 'MAP_HOLD_MS', 'SOAK_SECONDS'])
    assert.equal(process.env[option], undefined, 'Unset ' + option + ' for an entry-only comparison')
}
const seconds = Number(process.env.SOAK_SECONDS ?? 0)
if (process.env.SOAK_SECONDS !== undefined) {
  assert.ok(Number.isInteger(seconds) && seconds >= 10, 'Use at least 10 whole SOAK_SECONDS')
  assert.ok(['redmi', 'switched', 'adaptive', 'mac'].includes(device))
  for (const option of ['ROUNDS', 'FIXED_QUALITY', 'MAP_HOLD_MS', 'WEBKIT_BIN'])
    assert.equal(process.env[option], undefined, 'Unset ' + option + ' for the Chromium sustained run')
}
const directory = resolve(process.argv[3] || 'dist')
const rounds = Number(process.env.ROUNDS ?? 2)
const hold = process.env.MAP_HOLD_MS === undefined ? undefined : Number(process.env.MAP_HOLD_MS)
assert.ok(hold === undefined || (Number.isFinite(hold) && hold >= 0))
const devices = {
  mac: [1440, 900, 2, 2],
  redmi: [1097, 659, 1.75, .75],
  compact: [1097, 659, 1.75, .6],
  tablet: [1194, 834, 2],
  landscape: [1280, 800, 1.5],
  phone: [390, 844, 3],
}
if (seconds) {
  devices.switched = [1097, 659, 1.75, 1]
  devices.adaptive = devices.redmi
}
assert.ok(Object.hasOwn(devices, device), 'Choose ' + Object.keys(devices).join(', '))
assert.ok(Number.isInteger(rounds) && rounds > 0, 'ROUNDS must be a positive integer')
assert.ok(existsSync(join(directory, 'index.html')), 'Provide the production dist directory')
const [width, height, deviceScaleFactor, preset] = devices[device]
const quality = process.env.FIXED_QUALITY ? Number(process.env.FIXED_QUALITY) : preset
assert.ok(quality == null || [.6, .75, 1, 1.25, 2].includes(quality), 'Unknown FIXED_QUALITY tier')
const [cathedral, observatory] = BUILDINGS
const [crypt, vault] = DUNGEONS
const [cave] = CAVES
const inside = room => entrance(ROOMS.indexOf(room))
const exit = 'Return to the Vale'
// Several gates and their interiors share the same zone label. Check the
// interaction as well, so an ignored entry/exit can never pass as a visit.
const stops = hold === undefined ? [
  ['Rookhaven', { x: -29, z: 9 }, 'Rookhaven'],
  ['Cathedral door', cathedral, 'Cathedral Close', 'Enter ' + cathedral.name],
  ['Cathedral', inside(cathedral), cathedral.name, 'Leave ' + cathedral.name],
  ['Rookhaven return', cathedral, 'Cathedral Close', 'Enter ' + cathedral.name],
  ['Alderwick', { x: 74, z: 24 }, 'Alderwick'],
  ['Observatory', inside(observatory), observatory.name, 'Leave ' + observatory.name],
  ['Alderwick return', observatory, 'Star Court', 'Enter ' + observatory.name],
  ['Crypt door', crypt, crypt.name, 'Enter ' + crypt.name],
  ['Crypt', inside(crypt), crypt.name, exit],
  ['Crypt return', crypt, crypt.name, 'Enter ' + crypt.name],
  ['Embervault', inside(vault), vault.name, exit],
  ['Embervault return', vault, vault.name, 'Enter ' + vault.name],
  ['Veilfall', cave, FALLS[0].name, 'Enter ' + cave.name],
  ['Glass Hollow', inside(cave), cave.name, exit],
  ['Veilfall return', cave, FALLS[0].name, 'Enter ' + cave.name],
  ['Sanctuary', { x: 0, z: 0 }, 'Sanctuary'],
] : FALLS.flatMap((fall, i) => [
  [fall.name, fall, fall.name, 'Talk to ' + elders[i].name],
  ['Sanctuary', WAYPOINTS[0], 'Sanctuary'],
])

// Use the real map and require the expected input on the socket. Include
// the focus interval in the frame series so a pause cannot hide in a menu.
async function selectRoute(page, socket, x, z) {
  const index = WAYPOINTS.findIndex(w => w.x === x && w.z === z)
  assert.ok(index >= 0)
  const action = 'travel:' + index
  await page.keyboard.press('m')
  // The local river map opens first beside either waterfall.
  if (index === 0) await page.locator('#panel [data-do="atlas:-1"]').click({ timeout: 5000 })
  const target = page.locator('#panel [data-do="' + action + '"]').first()
  await target.waitFor({ timeout: 5000 })
  await page.evaluate(() => window.travel.aim())
  await target.focus()
  await page.waitForTimeout(hold)
  const submitted = new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off('message', check)
      reject(Error('Missing map command ' + action))
    }, 5000)
    function check(bytes) {
      const input = JSON.parse(bytes)
      if (input.type !== 'input' || input.action !== action) return
      socket.off('message', check)
      clearTimeout(timer)
      resolve()
    }
    socket.on('message', check)
  })
  await Promise.all([submitted, page.keyboard.press('Enter')])
}

// Observe the first WebGL submission on the realm canvas in each animation
// callback. Keep the preceding draw and callback across the cut, including
// any skipped draws. No GPU readback, forced completion or retained handles.
function observe({ quality, sustained, adaptive }) {
  if (quality) localStorage.setItem('dd.settings', JSON.stringify({ quality, adaptive, resolution: 100, shadow: -1 }))
  // Live means created less explicitly deleted. WeakSet guards against a
  // second delete without keeping any driver object alive for this test.
  const counts = { links: 0, createdBuffers: 0, deletedBuffers: 0, liveBuffers: 0, peakLiveBuffers: 0 }
  const buffers = new WeakSet()
  let lastFrame, lastDraw, lastCovered, drawn, sample
  let callback, previous
  const request = window.requestAnimationFrame.bind(window)
  if (sustained) {
    // Measure the callback containing the first world draw. Its browser
    // timestamp can precede actual dispatch. Keep the native request ID
    // and reuse one wrapper per callback, including on repeated frames.
    const wrappers = new WeakMap()
    window.requestAnimationFrame = function (fn) {
      if (typeof fn !== 'function') return request(fn)
      let timed = wrappers.get(fn)
      if (!timed) {
        timed = function (stamp) {
          callback = { start: performance.now() }
          try {
            return fn.call(this, stamp)
          } finally {
            callback.end = performance.now()
            callback = undefined
          }
        }
        wrappers.set(fn, timed)
      }
      return request(timed)
    }
  }
  const gl = WebGL2RenderingContext.prototype
  function watch(method, record) {
    const original = gl[method]
    gl[method] = function () {
      const result = original.apply(this, arguments)
      if (this.canvas.id === 'realm') record(result, arguments[0])
      return result
    }
  }
  watch('linkProgram', () => counts.links++)
  watch('createBuffer', handle => {
    if (!handle) return
    buffers.add(handle)
    counts.createdBuffers++
    counts.liveBuffers++
    counts.peakLiveBuffers = Math.max(counts.peakLiveBuffers, counts.liveBuffers)
  })
  watch('deleteBuffer', (_, handle) => {
    if (!buffers.delete(handle)) return
    counts.deletedBuffers++
    counts.liveBuffers--
  })
  for (const key of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    const draw = gl[key]
    gl[key] = function () {
      if (!drawn && this.canvas.id === 'realm') {
        drawn = true
        const now = performance.now()
        if (sustained) {
          const current = { at: now, callback, links: counts.links,
            created: counts.createdBuffers, deleted: counts.deletedBuffers }
          if (sample && previous && (!sample.drawPeak || now - previous.at > sample.drawPeak.gap))
            sample.drawPeak = { before: previous, after: current, gap: now - previous.at }
          previous = current
        }
        // The covered renderer intentionally skips draws. Distinguish an
        // interval across the panel boundary from two visible gameplay draws.
        const covered = !document.getElementById('veil').hidden
        if (sample) {
          if (sample.start !== undefined) sample.firstDrawMs ??= now - sample.start
          const gap = now - lastDraw
          sample.draws.push(gap)
          const phase = lastCovered !== covered ? 'transition' : covered ? 'covered' : 'active'
          ;(sample.phases[phase] ??= []).push(gap)
        }
        lastCovered = covered
        lastDraw = now
      }
      return draw.apply(this, arguments)
    }
  }
  function tick(time) {
    if (sample) {
      const gap = time - lastFrame
      sample.frames.push(gap)
      if (sustained && (!sample.framePeak || gap > sample.framePeak[1] - sample.framePeak[0]))
        sample.framePeak = [lastFrame, time]
    }
    lastFrame = time
    drawn = false
    request(tick)
  }
  request(tick)
  // Start before decoding the first state of a stop. Only the sustained
  // route continues sending states during the same measurement.
  window.WebSocket = class extends WebSocket {
    constructor(...args) {
      super(...args)
      let joined = false
      this.addEventListener('message', () => {
        // Skip the welcome without decoding any packets twice.
        if (!joined) {
          joined = true
          return
        }
        if (sustained && sample?.start !== undefined) return
        if (sample?.start !== undefined) throw Error('Overlapping travel states')
        sample ??= { frames: [], draws: [], phases: {} }
        sample.linksAtReceipt = counts.links
        sample.start = performance.now()
      })
    }
  }
  window.travel = {
    aim: () => { sample = { frames: [], draws: [], phases: {} } },
    ready: () => sample && performance.now() - sample.start >= 1150 && sample.draws.length >= 4,
    read() {
      const canvas = document.querySelector('#realm')
      const gl = canvas.getContext('webgl2')
      if (document.hidden || !document.querySelector('#loading').hidden || gl.isContextLost())
        throw Error('Travel was interrupted')
      const row = { ...sample, ...counts, buffer: [canvas.width, canvas.height],
        zone: document.querySelector('#zone').textContent,
        prompt: document.querySelector('#interact:not([hidden]) span')?.textContent }
      counts.peakLiveBuffers = counts.liveBuffers
      sample = undefined
      return row
    },
  }
}

const rounded = n => +n.toFixed(1)
function intervals(ms) {
  const sorted = ms.slice().sort((a, b) => a - b)
  return {
    count: ms.length, p95: rounded(sorted[Math.ceil(ms.length * .95) - 1]), max: rounded(sorted.at(-1)),
    hitches50: ms.filter(t => t >= 50).length, freezes250: ms.filter(t => t >= 250).length,
  }
}
function changes(last, current) {
  return { links: current.links - last.links, createdBuffers: current.createdBuffers - last.createdBuffers,
    deletedBuffers: current.deletedBuffers - last.deletedBuffers, liveBuffers: current.liveBuffers,
    netBuffers: current.liveBuffers - last.liveBuffers }
}

const serve = staticSite(directory)
const http = createServer((req, res) => {
  if (req.url === '/realm-status') return res.end(JSON.stringify({ available: true, online: 0, capacity: 1 }))
  return serve(req, res)
})
const sockets = new WebSocketServer({ server: http, path: '/party' })
const room = { world: createWorld() }
room.world.publicRealm = true
const mage = addMage(room.world, 'test', 'Rowan')
const peer = { id: mage.id, packed: true }
async function welcome() {
  const signal = AbortSignal.timeout(30000)
  const [socket] = await once(sockets, 'connection', { signal })
  const [message] = await once(socket, 'message', { signal })
  const { type, stream, packed } = JSON.parse(message)
  assert.deepEqual({ type, stream, packed }, { type: 'account', stream: 2, packed: 1 })
  const { world } = JSON.parse(realmBroadcast(room, [])(peer, true))
  world.players[mage.id] = mage
  socket.send(JSON.stringify({ type: 'welcome', code: 'ashen-vale', id: mage.id, world, capacity: 1 }))
  return socket
}

let browser
try {
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  browser = process.env.WEBKIT_BIN
    ? await webkit.launch({ executablePath: process.env.WEBKIT_BIN })
    : await chromium.launch({
        ...(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' }),
        args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
      })
  const page = await browser.newPage({
    viewport: { width, height }, deviceScaleFactor, hasTouch: device !== 'mac', isMobile: device !== 'mac', locale: 'en-US',
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(observe, { quality, sustained: !!seconds, adaptive: device === 'adaptive' })
  if (seconds) await page.addInitScript(watchPresses)
  await page.goto('http://127.0.0.1:' + http.address().port + '/')
  await page.waitForSelector('.census.ready')
  await page.fill('#accountName', mage.name)
  const password = randomUUID()
  await page.fill('#pass', password)
  await page.fill('#passAgain', password)
  await page.check('#conduct')
  // Selector waits can add a polling interval. Record the click and the
  // last hidden transition in the page too. Initialization and arrival
  // can each hide the overlay, so the first hide is insufficient.
  await page.evaluate(() => {
    const loading = document.querySelector('#loading')
    document.addEventListener('click', () => performance.mark('profile-click'), { capture: true, once: true })
    const observer = new MutationObserver(() => {
      if (loading.hidden) performance.mark('profile-hidden')
    })
    observer.observe(loading, { attributes: true, attributeFilter: ['hidden'] })
    window.measureArrival = () => {
      observer.disconnect()
      const start = performance.getEntriesByName('profile-click')[0]
      const end = performance.getEntriesByName('profile-hidden').at(-1)
      return Math.round((end?.startTime - start?.startTime) * 10) / 10
    }
  })
  const started = Date.now()
  const [socket] = await Promise.all([welcome(), page.click('#accountForm .primary')])
  await page.waitForSelector('.scenic #heroName:has-text("Rowan")')
  await page.waitForSelector('#loading', { state: 'hidden' })
  const entryMs = Date.now() - started
  await page.waitForTimeout(1400)
  const baseline = await page.evaluate(() => {
    const gl = document.querySelector('#realm').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const arrivalMs = window.measureArrival()
    return { ...window.travel.read(), arrivalMs, gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      viewport: [innerWidth, innerHeight, devicePixelRatio],
      msaa: gl.getContextAttributes().antialias, bundle: document.querySelector('script[type=module]').src.split('/').pop() }
  })
  assert.equal(baseline.zone, 'Sanctuary')
  assert.ok(baseline.arrivalMs > 0, 'Missing click or loading transition')
  assert.deepEqual(baseline.viewport, [width, height, deviceScaleFactor])
  assert.ok(baseline.links && baseline.liveBuffers, 'Missing WebGL instrumentation')
  if (device === 'mac' && quality === 2) assert.deepEqual(baseline.buffer, [2880, 1800])
  if (device === 'redmi' && quality === .75) assert.deepEqual(baseline.buffer, [822, 494])
  console.log(JSON.stringify({ device, width, height, deviceScaleFactor, quality, hold, browser: browser.version(), entryMs, ...baseline }))
  let last = baseline
  if (entryOnly) {
    assert.deepEqual(errors, [])
  } else if (seconds) {
    await runSustained({ page, device, socket, room, mage, peer, seconds, baseline, errors,
      stops: stops.filter(([name]) => ['Rookhaven', 'Crypt', 'Veilfall', 'Sanctuary'].includes(name)) })
  } else for (let round = 1; round <= rounds; round++) {
    const before = last, frames = [], draws = [], arrivals = []
    let peakLiveBuffers = before.liveBuffers
    for (const [name, { x, z }, zone, prompt] of stops) {
      if (hold !== undefined) await selectRoute(page, socket, x, z)
      Object.assign(mage, { x, z })
      room.world.time += 1
      socket.send(realmBroadcast(room, [])(peer))
      await page.waitForFunction(() => window.travel.ready(), null, { timeout: 10000 })
      const row = await page.evaluate(() => window.travel.read())
      assert.deepEqual(errors, [])
      assert.equal(row.zone, zone, name + ' zone')
      if (prompt) assert.equal(row.prompt, prompt, name + ' interaction')
      if (quality) assert.deepEqual(row.buffer, baseline.buffer, name + ' fixed resolution')
      assert.ok(row.frames.length > 3 && row.frames.every(Number.isFinite) && row.draws.every(Number.isFinite), name)
      peakLiveBuffers = Math.max(peakLiveBuffers, row.peakLiveBuffers)
      const slow = row.frames.filter(t => t > 50.5)
      const byPhase = Object.fromEntries(Object.entries(row.phases).map(([key, gaps]) => [key, intervals(gaps)]))
      assert.equal(Object.values(byPhase).reduce((n, r) => n + r.count, 0), row.draws.length)
      assert.ok(byPhase.active?.count, name + ' missing visible draw intervals')
      console.log(JSON.stringify({ round, name, zone, firstDrawMs: rounded(row.firstDrawMs),
        byPhase, linksAfterReceipt: row.links - row.linksAtReceipt,
        frameMs: intervals(row.frames), drawMs: intervals(row.draws), ...changes(last, row), peakLiveBuffers: row.peakLiveBuffers,
        peak: Math.round(Math.max(...row.frames)), stalls: slow.length,
        over: Math.round(slow.reduce((sum, t) => sum + t - 50, 0)) }))
      frames.push(...row.frames)
      draws.push(...row.draws)
      arrivals.push(row.firstDrawMs)
      last = row
    }
    console.log(JSON.stringify({ round, summary: true, frameMs: intervals(frames), drawMs: intervals(draws),
      firstDrawMs: intervals(arrivals), ...changes(before, last), peakLiveBuffers }))
  }
} finally {
  await browser?.close()
  for (const socket of sockets.clients) socket.terminate()
  sockets.close()
  http.close()
}
