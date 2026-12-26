// Optional long sessions for travel-profile.mjs. A single browser, socket,
// simulation and renderer stay alive as the same mage revisits four sites.
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { join, step } from '../src/core/sim.js'
import { acceptInput, inputForStep, withAck } from '../src/server/realm-input.js'
import { realmBroadcast } from '../src/server/realm-stream.js'

// Observe only deliberate spell presses. Measure dispatch to the outgoing
// command on the page clock, independently of server ticks and GPU work.
export function watchPresses() {
  let pressed
  const samples = [], tasks = []
  new PerformanceObserver(list => {
    for (const task of list.getEntries()) tasks.push([task.startTime, task.duration])
  }).observe({ type: 'longtask' })
  addEventListener('pointerdown', e => {
    if (e.target.closest('#actions .skill')) pressed = performance.now()
  }, true)
  const send = WebSocket.prototype.send
  WebSocket.prototype.send = function (data) {
    if (pressed != null && typeof data === 'string') {
      const now = performance.now()
      const m = JSON.parse(data)
      if (m.type === 'input' && m.cast >= 0) {
        samples.push({ at: pressed, lag: now - pressed })
        pressed = undefined
      }
    }
    return send.apply(this, arguments)
  }
  window.pressTimes = () => ({ presses: samples.splice(0), tasks: tasks.splice(0) })
}

// Fixed storage for the whole run. Keep exact spikes separately from the
// tenth-millisecond buckets, which saturate at one second.
const round = value => Math.round(value * 10) / 10

// Keep receipt as time zero for both peaks, even when the previous draw
// predates this stop. A first submission can also occur outside rAF.
export function peakGaps({ framePeak, drawPeak, start, tasks }) {
  const relative = time => round(time - start)
  const { before, after } = drawPeak
  const end = before.callback?.end, begin = after.callback?.start
  return {
    framePeakMs: framePeak.map(relative),
    drawPeak: {
      fromMs: relative(before.at), toMs: relative(after.at),
      tailMs: end == null ? null : round(end - before.at),
      betweenMs: end == null || begin == null ? null : round(begin - end),
      leadMs: begin == null ? null : round(after.at - begin),
      links: after.links - before.links,
      created: after.created - before.created,
      deleted: after.deleted - before.deleted,
      longTasks: tasks.filter(([at, ms]) => at < after.at && at + ms > before.at).length,
    },
  }
}

function histogram() {
  const bins = new Uint32Array(10001)
  let count = 0, total = 0, max = 0, freezes250 = 0
  function percentile(q) {
    let n = Math.ceil(count * q)
    for (let i = 0; i < bins.length; i++) if ((n -= bins[i]) <= 0) return i / 10
  }
  return {
    add(values) {
      for (const ms of values) {
        assert.ok(Number.isFinite(ms) && ms >= 0)
        count++
        total += ms
        max = Math.max(max, ms)
        if (ms >= 250) freezes250++
        bins[Math.min(10000, Math.round(ms * 10))]++
      }
    },
    read() {
      return { count, mean: round(total / count), p95: percentile(.95), p99: percentile(.99), max: round(max), freezes250 }
    },
  }
}

async function switchToLow(page) {
  await page.tap('#hud [data-do=pause]')
  await page.tap('#panel [data-do=settings]')
  await page.selectOption('#quality', '0.75')
  await page.tap('#panel [data-do=done]')
  await page.tap('#panel [data-do=done]')
  await page.waitForSelector('#veil', { state: 'hidden' })
  await page.waitForTimeout(500)
}

export async function runSustained({ page, device, socket, room, mage, peer, seconds, baseline, errors, stops }) {
  assert.equal(stops.length, 4)
  const adaptive = device === 'adaptive'
  const desktop = device === 'mac'
  let links = baseline.links
  if (device === 'switched') {
    await page.evaluate(() => { window.pressTimes(); window.travel.aim() })
    await switchToLow(page)
    const change = await page.evaluate(() => ({ ...window.travel.read(), ...window.pressTimes() }))
    console.log(JSON.stringify({ transition: 'Balanced to Low', links: change.links - links,
      frameMax: round(Math.max(...change.frames)), drawMax: round(Math.max(...change.draws)),
      longTasks: change.tasks.map(([, duration]) => duration) }))
    links = change.links
  }
  const prefs = await page.evaluate(() => JSON.parse(localStorage.getItem('dd.settings')))
  assert.equal(prefs.quality, desktop ? 2 : .75)
  assert.equal(prefs.adaptive, adaptive)
  const cdp = await page.context().newCDPSession(page)
  const heap = async () => round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576)
  const startMiB = await heap()
  const allies = Array.from({ length: 6 }, (_, i) => join(room.world, 'ally' + i, 'Ally' + i))
  Object.assign(peer, { input: {}, actions: [] })
  socket.on('message', data => {
    const input = JSON.parse(data)
    if (input.type === 'input') acceptInput(peer, input)
  })
  const frames = histogram(), draws = histogram(), input = histogram()
  const circuits = Math.ceil(seconds / 30)
  const dwell = seconds * 1000 / (circuits * stops.length)
  let casts = 0, presses = 0, packets = 0, metres = 0
  let peakLiveBuffers = baseline.liveBuffers, peakMiB = startMiB, endMiB, liveBuffers
  const began = performance.now()
  for (let circuit = 1; circuit <= circuits; circuit++) {
    for (const [site, { x, z }, zone] of stops) {
      // Only the cuts are forced. Short back-and-forth strides, casts,
      // collisions, monster updates and bolts use the simulation.
      Object.assign(mage, { x, z })
      allies.forEach((p, i) => Object.assign(p, { x: x + (i % 2 ? 2 : -2), z: z - 2 * Math.floor(i / 2) }))
      const before = casts
      const startPage = await page.evaluate(() => {
        window.travel.aim()
        return performance.now()
      })
      const start = performance.now()
      let tick = 0, nextTap = 900, peakStep = 0, peakDispatch = 0
      while (performance.now() - start < dwell) {
        assert.equal(socket.readyState, 1, 'Lost the loopback connection')
        const simulation = performance.now()
        const events = []
        for (let i = 0; i < 2; i++) {
          const command = inputForStep(peer, Date.now())
          // Avoid dying or depleting resources during the repeated route.
          for (const p of [mage, ...allies]) p.safe = .5
          mage.mp = mage.maxMp
          command.z = Math.floor(tick / 10) % 2 ? .4 : -.4
          const oldZ = mage.z
          events.push(...step(room.world, { [mage.id]: command }, .05))
          metres += Math.abs(mage.z - oldZ)
          tick++
        }
        for (const event of events) if (event.type === 'cast' && event.id === mage.id) casts++
        socket.send(withAck(peer, realmBroadcast(room, events)(peer)))
        peakStep = Math.max(peakStep, performance.now() - simulation)
        packets++
        if (performance.now() - start >= nextTap && nextTap < dwell - 500) {
          const button = page.locator('#actions .skill').nth(presses % 3)
          const dispatch = performance.now()
          if (desktop) await button.click({ timeout: 3000 })
          else await button.tap({ timeout: 3000 })
          peakDispatch = Math.max(peakDispatch, performance.now() - dispatch)
          presses++
          nextTap += 2200
        }
        await wait(Math.max(0, Math.min(dwell, tick * 50) - (performance.now() - start)))
      }
      const row = await page.evaluate(() => ({ ...window.travel.read(), ...window.pressTimes() }))
      assert.deepEqual(errors, [])
      assert.equal(row.zone, zone, site)
      assert.ok(row.frames.length > 3 && row.draws.length > 3 && Number.isFinite(row.firstDrawMs), site + ' stalled')
      assert.equal(row.drawPeak.gap, Math.max(...row.draws))
      assert.equal(row.framePeak[1] - row.framePeak[0], Math.max(...row.frames))
      assert.ok(row.presses.length && casts > before, site + ' missed spell input')
      if (!adaptive) assert.deepEqual(row.buffer, desktop ? [2880, 1800] : [822, 494], site + ' quality')
      frames.add(row.frames)
      draws.add(row.draws)
      input.add(row.presses.map(p => p.lag))
      liveBuffers = row.liveBuffers
      peakLiveBuffers = Math.max(peakLiveBuffers, row.peakLiveBuffers)
      endMiB = await heap()
      peakMiB = Math.max(peakMiB, endMiB)
      console.log(JSON.stringify({ circuit, site, firstDrawMs: round(row.firstDrawMs),
        frameMax: round(Math.max(...row.frames)), drawMax: round(Math.max(...row.draws)),
        receiptMs: round(row.start - startPage), ...peakGaps(row),
        buffer: row.buffer, liveBuffers, heapMiB: endMiB, casts: casts - before, newLinks: row.links - links,
        linksAfterReceipt: row.links - row.linksAtReceipt,
        serverMax: round(peakStep), dispatchMax: round(peakDispatch),
        pressAt: row.presses.map(p => round(p.at - startPage)),
        longTasks: row.tasks.filter(([at, ms]) => at + ms > startPage).map(([at, ms]) => [round(at - startPage), ms]) }))
      links = row.links
    }
  }
  assert.equal(input.read().count, presses)
  assert.ok(metres > circuits && packets > seconds * 8)
  console.log(JSON.stringify({ summary: true, device, adaptive, circuits, seconds, elapsedMs: round(performance.now() - began),
    frameMs: frames.read(), drawMs: draws.read(), pressToSendMs: input.read(), casts, packets, metres: round(metres),
    startMiB, peakMiB, endMiB, liveBuffers, peakLiveBuffers }))
}
