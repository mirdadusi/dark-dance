// Local-only end-to-end capacity check. The host and simulated clients are
// separate processes. Exercise real admission, WebSockets and atomic saves.
import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import { fork } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, statfsSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { randomUUID, X509Certificate } from 'node:crypto'
import { createServer } from 'node:http'
import { setTimeout as pause } from 'node:timers/promises'
import { WebSocket } from 'ws'
import { monitorEventLoopDelay } from 'node:perf_hooks'
import { WAYPOINTS } from '../src/world/places.js'
import {
  approach, deliveryMeter, healthRollup, independentTransport, recordPosition, workload, workloadIssues,
} from '../tools/realm-endurance.mjs'
import { controlChannel } from '../src/net/control-channel.js'
import { observe as startObservation, processSample, freeSpace } from '../tools/realm-observation.mjs'
import { attachRooms } from '../src/rooms.js'
import { decodeEffects } from '../src/net/packed.js'
import { readState } from '../src/net/stream.js'
import { PUBLIC_CODE, REALM_SIZE } from '../src/server/citizens.js'
import { intervalMs, readiness, realmMetrics } from '../src/server/realm-ops.js'
import { simulationTrace } from './simulation-trace.js'
import { saveRetryDelay } from './realm-scenarios.mjs'
import { partyStore } from '../src/server/party-store.js'
import { captureProgress, defend, observeSiege, rallyStart, readDefender, routeFor, scheduledCast } from './realm-route.mjs'

const capacity = Number(process.env.VELTHRAIN_REALM_SIZE ?? process.env.DARK_DANCE_REALM_SIZE ?? REALM_SIZE)
assert.ok(Number.isInteger(capacity) && capacity >= 2 && capacity <= REALM_SIZE)

async function serve(dataDir, tls) {
  const http = createServer()
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  const backend = '127.0.0.1:' + http.address().port
  const proxy = tls ? await (await import('./loopback-proxy.mjs')).loopbackProxy(dataDir, backend) : null
  const host = proxy?.host ?? backend
  const trace = process.argv.includes('--trace-simulation') ? simulationTrace() : undefined
  const ops = process.argv.includes('--soak') ? realmMetrics(PUBLIC_CODE, Date.now, trace) : null
  const store = partyStore(dataDir)
  let liveRoom
  const stop = attachRooms(http, {
    ops,
    store: { ...store, realm: () => (liveRoom = store.realm()) },
    dataDir,
    capacity,
    trustProxy: true,
    published: new URL('https://' + host),
  })
  process.send({ host, ca: proxy?.ca.toString() })
  let max = 0
  setInterval(() => {
    max = Math.max(max, process.memoryUsage.rss())
  }, 100).unref()
  const lag = ops && monitorEventLoopDelay({ resolution: 20 })
  lag?.enable()
  let reference = process.cpuUsage(), previousCPU = reference
  const watching = process.argv.includes('--watch')
  const health = healthRollup(process.argv.includes('--day') ? 144 : 12)
  let ms = 0, steps = 0
  let monitor
  function observe() {
    const sample = ops.sample(http.realmStatus())
    const usage = process.cpuUsage(previousCPU)
    previousCPU = process.cpuUsage()
    sample.cpuPct = (usage.user + usage.system) / (10 * Math.max(sample.elapsedMs, 1))
    sample.loopP99Ms = +(lag.percentile(99) / 1e6).toFixed(1)
    sample.loopPeakMs = +(lag.max / 1e6).toFixed(1)
    lag.reset()
    try {
      const fs = statfsSync(dataDir)
      sample.freeMiB = Math.floor(fs.bsize * fs.bavail / 1048576)
    } catch {
      sample.freeMiB = null
    }
    const { critical, warnings } = readiness(sample)
    const memory = process.memoryUsage()
    // A final sample may fall in the same millisecond as the timer.
    if (watching && !sample.elapsedMs && !sample.steps && !sample.attempts) return
    health.add(sample, critical, warnings, memory)
    if (watching) {
      ms += sample.elapsedMs
      steps += sample.steps
      const { online, freeMiB, skipped, disconnects, reconnects, failures, peakBytes, progress, background, barrier } = sample
      const worldBytes = readdirSync(dataDir).filter(name => name.endsWith('.dd-world.json'))
        .reduce((sum, name) => sum + statSync(join(dataDir, name)).size, 0)
      process.send({ pulse: {
        ms, steps, host: process.pid, online, freeMiB, skipped, disconnects, reconnects, failures, critical, warnings,
        server: processSample(sample.cpuPct, memory), queue: peakBytes, worldBytes,
        writes: progress.count + background.count + barrier.count,
        saveMs: Math.max(progress.max, background.max, barrier.max),
      } })
    }
  }
  process.on('message', async (operation) => {
    if (operation === 'prepareBossRooms' && !tls && ops && !monitor) {
      const { prepareBossRooms } = await import('./realm-scenarios.mjs')
      prepareBossRooms(liveRoom.world)
      process.send('prepared')
      return
    }
    if (operation === 'start') {
      lag?.reset()
      previousCPU = reference = process.cpuUsage()
      if (ops) {
        ops.sample(http.realmStatus())
        ops.resetStalls()
        monitor = setInterval(observe, intervalMs).unref()
      }
      process.send('ready')
      return
    }
    const cpu = process.cpuUsage(reference)
    if (operation === 'sample') {
      if (ops) {
        clearInterval(monitor)
        observe()
      }
      const serverHealth = ops ? health.report() : undefined
      if (trace?.slowest) serverHealth.slowestSimulation = trace.slowest
      process.send({
        serverHealth,
        rssMiB: Math.round(process.memoryUsage.rss() / 1048576),
        cpuSec: (cpu.user + cpu.system) / 1e6,
        ...http.realmStatus(),
        peakMiB: Math.round(max / 1048576),
      })
      return
    }
    const report = { ...http.realmStatus(), peakMiB: Math.round(max / 1048576) }
    const pending = ops?.sample(report)
    const matches = ops && captureProgress(liveRoom)
    stop()
    if (ops) {
      // An old but readable background save could contain every hero.
      // Observe this shutdown barrier separately from the timed workload.
      const final = ops.sample(http.realmStatus())
      report.finalSave = !pending.failed && !pending.failures && final.barrier.count === 1 && !final.failures
      report.finalSaveMs = final.barrier.max
      report.matchingProgress = matches(partyStore(dataDir).realm())
    }
    http.close()
    await proxy?.close()
    process.send(report)
    process.disconnect()
  })
  process.on('disconnect', () => {
    proxy?.close()
    stop()
    http.close()
  })
}

async function run(count, seconds, hz) {
  const packed = !process.argv.includes('--plain')
  const independent = process.argv.includes('--independent')
  const tls = independent || process.argv.includes('--tls')
  const play = process.argv.includes('--play')
  const stages = process.argv.includes('--stages')
  const soak = independent || process.argv.includes('--soak')
  const trace = process.argv.includes('--trace-simulation')
  if (trace) assert.ok(soak && !independent, 'Simulation tracing requires a local --soak rehearsal')
  const runId = soak && randomUUID()
  const mixed = process.argv.includes('--mixed')
  const crowd = process.argv.includes('--crowd')
  const mode = mixed ? 'mixed' : crowd ? 'crowd' : 'distributed'
  const sceneArgs = process.argv.slice(5).filter(arg => arg.startsWith('--scene'))
  let scene, kind, scenarioPassed
  if (sceneArgs.length) {
    assert.ok(sceneArgs.length === 1 && soak && !tls && !mixed && !crowd && count === capacity,
      'Use one scenario with a direct local --soak at the disposable seat limit')
    kind = sceneArgs[0].slice('--scene='.length)
    const fixtures = await import('./realm-scenarios.mjs')
    scene = fixtures.localScenario(kind, count, seconds)
    scenarioPassed = fixtures.scenarioPassed
  }
  const destinations = scene?.points ?? WAYPOINTS
  const rehearsal = process.argv.slice(5).filter(arg => arg.startsWith('--siege'))
  if (rehearsal.length) {
    assert.ok(rehearsal.length === 1 && mixed && soak && seconds === 120 && !tls &&
      ['--siege=rookhaven', '--siege=alderwick'].includes(rehearsal[0]),
      'Use --siege=rookhaven or --siege=alderwick on a local 120-second mixed rehearsal')
  }
  // Preserve the traditional log in short capacity runs. Soak stdout
  // contains only the measurement and restore JSON rows.
  const progress = soak ? console.error : console.log
  const watches = process.argv.slice(5).filter(arg => arg.startsWith('--observe'))
  const file = watches[0]?.match(/^--observe=(.+)$/)?.[1]
  if (watches.length) {
    assert.ok(watches.length === 1 && file && mixed && soak && !tls && count === 200 && capacity === count,
      'Observation requires 200 local players and seats with --play --soak --mixed --observe=NEW_FILE')
    assert.ok(Math.min(freeSpace(dirname(file)), freeSpace(tmpdir())) >= 2144, 'Insufficient disk reserve')
  }
  assert.ok(Number.isInteger(seconds) && seconds >= 10 && (seconds <= (soak ? 7200 : 600) || (file && seconds === 86400)))
  if (independent)
    assert.ok(count === capacity && seconds >= 60 && seconds <= 600,
      'Use one independent run at the fixture seat limit for 60–600 seconds')
  if (mixed || crowd) assert.ok(soak && !(mixed && crowd), 'Choose one workload with --soak')
  if (soak) {
    assert.ok(play && hz === 30 && !stages && !process.argv.includes('--survey') &&
      !process.argv.includes('--compare'), 'Use --play at 30 Hz with a single measured population')
    assert.ok(seconds % (mixed ? 60 : 10) === 0, 'Use complete 10 second windows or 60 second mixed cycles')
  }
  assert.ok([10, 20, 30].includes(hz))
  assert.ok(Number.isInteger(count) && count >= 2 && count <= capacity)
  const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-capacity-'))
  // Rehearsals alone may open a fresh, empty evening save. All measured
  // play uses the normal host clock, and a full endurance run starts fresh.
  if (rehearsal.length) {
    try {
      const { advanceTime } = await import('../src/core/sim.js')
      const store = partyStore(dataDir)
      const room = store.realm()
      advanceTime(room.world, rehearsal[0] === '--siege=rookhaven' ? 360 : 1080)
      store.save(room)
    } catch (error) {
      rmSync(dataDir, { recursive: true, force: true })
      throw error
    }
  }
  const child = independent
    ? fork(new URL('./independent-server.mjs', import.meta.url), [dataDir])
    : fork(new URL(import.meta.url), [
        '--server', dataDir, tls ? '--tls' : '--direct', ...(soak ? ['--soak'] : []),
        ...(trace ? ['--trace-simulation'] : []),
        ...(file ? ['--watch'] : []),
        ...(seconds === 86400 ? ['--day'] : []),
      ])
  const exits = once(child, 'exit')
  const clients = []
  let windowStart,
    windows,
    playing,
    closing = false,
    live = false,
    totalBytes = 0,
    unexpected = 0
  let delivery, phases, observation, lastPulse
  const stop = new AbortController()
  child.on('exit', () => {
    if (!closing) stop.abort(Error('Isolated server stopped unexpectedly'))
  })
  const cancel = () => stop.abort()
  process.once('SIGINT', cancel)
  process.once('SIGTERM', cancel)
  process.once('SIGHUP', cancel)
  let destination = scene?.destination ?? routeFor(mode, 0)
  try {
    const [{ host, ca }] = await Promise.race([
      once(child, 'message', { signal: stop.signal }), exits.then(() => [{}]),
    ])
    if (!host) throw Error('Local test server exited before listening.')
    // A heartbeat can arrive while a control reply is in flight.
    const replies = new EventEmitter()
    child.on('message', data => {
      if (!data?.pulse) return replies.emit('reply', data)
      try {
        observation.pulse(data.pulse)
        lastPulse = performance.now()
      }
      catch (error) { stop.abort(error) }
    })
    if (independent) {
      // The remote fixture issues a new certificate at startup. A small
      // clock difference can put its start in the generator's future.
      const delay = Date.parse(new X509Certificate(ca).validFrom) - Date.now()
      assert.ok(delay <= 5000, 'Check the fixture and generator clocks before registration')
      if (delay > 0) await pause(delay, undefined, { signal: stop.signal })
    }
    const origin = 'https://' + host
    let registrationRetries = 0
    async function seat(i, attempt = 0, password = randomUUID()) {
      const dest = tls ? 'wss://' + host + '/velthrain/party?stream=2' : 'ws://' + host + '/party?stream=2'
      // The TLS proxy obtains its peer address from a real loopback socket.
      const options = tls
        ? independent ? {ca} : { ca, localAddress: '127.10.' + Math.floor(i / 250) + '.' + (1 + (i % 250)) }
        : { headers: { 'X-Real-IP': '2001:db8::' + (i + 1).toString(16) } }
      const ws = new WebSocket(dest, { origin, ...options })
      const c = { ws, frames: 0, chat: 0, index: i }
      await once(ws, 'open')
      ws.on('error', (err) => {
        if (!closing) console.error('Client', i, err.message)
      })
      assert.equal(ws.extensions, '')
      const ready = new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(Error('Admission timed out')), 11000)
        ws.on('message', (buffer) => {
          const m = JSON.parse(buffer.toString())
          if (m.type === 'welcome' || m.type === 'error') {
            clearTimeout(timeout)
            c.id = m.id
            if (i % 50 === 0) c.world = m.world
            resolve(m)
          }
          scene?.message(c, m)
          if (m.type === 'chat') c.chat++
          if (m.type === 'state') {
            assert.equal(m.patch.v, 2)
            assert.equal(m.packed, packed ? 1 : undefined)
            decodeEffects(m)
            if (c.world) {
              c.world = readState(c.world, m, c.id)
              assert.equal(c.world.players[c.id].id, c.id)
              assert.ok(c.world.enemies.every((e) => e.kind))
              assert.ok(c.world.bolts.every((b) => b.kind))
            }
            c.online = m.patch.world.online ?? c.online
            c.time = m.patch.world.time
            if (mixed) readDefender(c, m)
            if (live) {
              totalBytes += buffer.length
              const now = performance.now()
              const ms = now - windowStart
              if (observation) {
                if (ms >= seconds * 1000 || stop.signal.aborted) return
                try {
                  observation.advance(ms, clients[0].time, windows)
                  observation.receive(c.index, ms, c.lastFrame ?? 0)
                } catch (error) { stop.abort(error); return }
              }
              delivery.receive(c.index, ms)
              if (mixed && ms < seconds * 1000)
                phases[workload(mode, ms)].receive(c.index, ms, c.lastFrame ?? 0)
              c.lastFrame = ms
              c.frames++
              // Count observed activity in each complete ten-second window.
              // A single cast at admission is insufficient evidence of ongoing play.
              const bucket = windows[Math.floor(ms / 10000)]
              if (soak && bucket) {
                if (c.index === 0) observeSiege(bucket, c.world)
                if (mixed) for (const e of m.events) {
                  if (e.id !== c.id) continue
                  if (e.type === 'cast') bucket.castsObserved++
                  if (e.type === 'cast' && e.spell === 1) bucket.fireballs++
                  if (e.type === 'cast' && e.spell === 2) bucket.novas++
                  if (e.type === 'potion') bucket.heals++
                }
                if (c.hp > 0 && m.hero.hp <= 0) bucket.deaths++
                if (c.hp <= 0 && m.hero.hp > 0) bucket.revivals++
                if (c.whereBucket !== bucket && ms % 10000 >= 5000) {
                  c.whereBucket = bucket
                  recordPosition(bucket, m.hero, destinations, destination(c.index, ms))
                }
              }
              if (
                bucket &&
                c.motionBucket !== bucket &&
                (m.hero.x - c.x) ** 2 + (m.hero.z - c.z) ** 2 > 0.0001
              ) {
                c.motionBucket = bucket
                bucket.moved++
              }
              if (
                bucket &&
                c.castBucket !== bucket &&
                m.events.some((e) => e.id === c.id && e.type === 'cast')
              ) {
                c.casts = true
                c.castBucket = bucket
                bucket.cast++
              }
              c.moved ||= (m.hero.x - c.startX) ** 2 + (m.hero.z - c.startZ) ** 2 > 0.1
            }
            c.hp = m.hero.hp
            c.combat = m.hero.combat
            c.x = m.hero.x
            c.z = m.hero.z
          }
        })
      })
      ws.send(
        JSON.stringify({
          type: 'account',
          stream: 2,
          packed: packed ? 1 : undefined,
          name: 'Guest' + i,
          action: 'register',
          conduct: true,
          password,
        }),
      )
      const result = await ready
      const delay = soak && !tls && i < capacity && saveRetryDelay(result, attempt)
      if (delay) {
        ws.close()
        registrationRetries++
        progress('Save pending before registration', i, 'retrying after', delay, 'ms')
        await pause(delay, undefined, { signal: stop.signal })
        return seat(i, attempt + 1, password)
      }
      if (i === capacity) {
        assert.equal(result.type, 'error')
        assert.match(result.message, /full/)
        progress('Full realm rejected client', i + 1)
      } else {
        assert.equal(result.type, 'welcome', result.message)
        assert.equal(result.capacity, capacity)
        clients.push(c)
        ws.on('close', () => {
          if (!closing) {
            unexpected++
            if (file) stop.abort(Error('Client disconnected during observation'))
          }
        })
      }
    }
    let next = 0
    const results = []
    async function addUntil(total) {
      await Promise.all(
        Array.from({ length: 3 }, async () => {
          while (next < total) {
            const i = next++
            stop.signal.throwIfAborted()
            await seat(i)
            if (clients.length % 100 === 0) progress('Connected', clients.length)
          }
        }),
      )
    }
    const command = async (op) => {
      const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(30000)])
      signal.throwIfAborted()
      const pending = once(replies, 'reply', { signal })
      child.send(op)
      return (await pending)[0]
    }
    async function measure(count, seconds, hz, sampleControls = play) {
      totalBytes = 0
      delivery = deliveryMeter(count)
      if (mixed) phases = { crowd: deliveryMeter(count), distributed: deliveryMeter(count) }
      for (const c of clients) {
        c.channel = controlChannel()
        c.frames = 0
        c.chat = 0
        c.casts = c.moved = false
        c.lastFrame = null
      }
      if (mixed) {
        const deadline = performance.now() + 65000
        const initial = clients[0]
        while (!Number.isFinite(initial.time)) {
          if (performance.now() > deadline) throw Error('No world clock during admission')
          await pause(50, undefined, { signal: stop.signal })
        }
        const ready = rallyStart(initial.time)
        while (initial.time < ready - 1.25) {
          if (performance.now() > deadline) throw Error('World clock stalled before muster')
          await pause(50, undefined, { signal: stop.signal })
        }
      }
      scene?.prepare(clients)
      clients[0].ws.send(JSON.stringify({ type: 'chat', channel: 'world', text: 'All present' }))
      if (kind === 'boss') assert.equal(await command('prepareBossRooms'), 'prepared')
      else for (const c of clients)
        c.ws.send(JSON.stringify({ type: 'input', action: 'travel:' + destination(c.index, 0) }))
      await pause(1250, undefined, { signal: stop.signal })
      assert.equal(clients.filter((c) => c.online === count).length, count)
      for (const c of clients) {
        c.startX = c.x
        c.startZ = c.z
      }
      await command('start')
      const cpu = process.cpuUsage()
      const start = performance.now(),
        wallStart = Date.now(),
        worldStart = clients[0].time
      destination = scene?.destination ?? routeFor(mode, worldStart)
      if (mixed) {
        assert.ok(Math.abs(worldStart % 60 - 30) < 1, 'Missed the scheduled muster')
        progress('Mixed route starts at world second', worldStart.toFixed(2))
      }
      windows = Array.from({ length: Math.ceil(seconds / 10) }, (_, i) =>
        soak ? {
          mode: workload(mode, i * 10000), moved: 0, cast: 0, positioned: 0, dead: 0,
          ...(mixed ? { fireballs: 0, novas: 0, heals: 0, castsObserved: 0 } : {}),
          ...(mixed && workload(mode, i * 10000) === 'crowd'
            ? { rally: WAYPOINTS[destination(0, i * 10000)].name } : {}),
          combat: 0, outOfRange: 0, awaitingTravel: 0, deaths: 0, revivals: 0,
          disengaged: 0, castRequests: 0, travelRequests: 0,
        } : { moved: 0, cast: 0 })
      windowStart = start
      if (file) {
        observation = startObservation(file, runId, seconds, child.pid, worldStart)
        lastPulse = start
      }
      live = true
      let frame = 0, packets = 0, nextProgress = 60
      playing = setInterval(() => {
        const now = performance.now()
        const ms = now - start
        if (observation && now - lastPulse >= 6000) {
          stop.abort(Error('No server heartbeat for six seconds'))
          return
        }
        if (soak && Math.abs(Date.now() - wallStart - ms) >= 1000) {
          stop.abort(Error('Wall and monotonic clocks diverged by at least one second'))
          return
        }
        const bucket = soak && windows[Math.floor(ms / 10000)]
        if (soak && now - start >= nextProgress * 1000) {
          const recent = windows[nextProgress / 10 - 1]
          console.error('Elapsed seconds', nextProgress, 'last activity window', recent, 'disconnects', unexpected)
          nextProgress += 60
        }
        const nextLeg = (Math.floor(ms / 30000) + 1) * 30000
        for (const c of clients) {
          if (soak && c.ws.bufferedAmount >= 256 * 1024) {
            stop.abort(Error('Generator input queue reached 256 KiB'))
            return
          }
          const a = c.index * 2.39996323 + (frame * 0.95) / hz
          const input = {
            type: 'input',
            auto: true,
            cast: (frame + c.index) % (hz / 2) === 0 ? 0 : -1,
            action: c.hp <= 0 && frame % hz === 0 ? 'revive' : undefined,
            x: Math.cos(a),
            z: Math.sin(a),
          }
          if (soak && c.hp > 0) {
            const target = destination(c.index, ms)
            const departing = mixed && nextLeg < seconds * 1000 && destination(c.index, nextLeg) !== target
            if (mixed) input.cast = scheduledCast(frame, c.index, ms, departing)
            const preparing = departing && nextLeg - ms <= 6500
            approach(input, c, destinations, target, preparing, (frame + c.index) % hz === 0, ms)
            scene?.input(c, input, ms)
            if (mixed) defend(input, c, target)
            if (bucket && c.disengaging && c.waitBucket !== bucket) {
              c.waitBucket = bucket
              bucket.disengaged++
            }
          }
          if (sampleControls && !c.channel(input, now)) continue
          if (bucket) {
            if (input.cast >= 0) bucket.castRequests++
            if (input.jump) bucket.jumpRequests = (bucket.jumpRequests ?? 0) + 1
            if (input.action?.startsWith('travel:')) bucket.travelRequests++
          }
          packets++
          input.seq = frame + 1
          c.ws.send(JSON.stringify(input))
        }
        frame++
      }, 1000 / hz)
      await pause(seconds * 1000, undefined, { signal: stop.signal })
      clearInterval(playing)
      live = false
      const elapsed = (performance.now() - start) / 1000
      observation?.advance(seconds * 1000, clients[0].time, windows)
      if (mixed) progress('Received own casts', windows.reduce((n, w) => n + w.castsObserved, 0),
        'jump requests', windows.reduce((n, w) => n + (w.jumpRequests ?? 0), 0))
      const ratio = (clients[0].time - worldStart) / elapsed
      const frames = clients.map((c) => c.frames)
      const summary = delivery.finish(elapsed * 1000)
      const p95 = summary.p95FrameGapMs
      const chat = clients.filter((c) => c.chat === 1).length
      const cast = clients.filter((c) => c.casts).length
      const moved = clients.filter((c) => c.moved).length
      const spent = process.cpuUsage(cpu)
      const report = await command('sample')
      stop.signal.throwIfAborted()
      const result = {
        packed,
        transport: independent ? independentTransport : tls ? 'loopback WSS + Caddy' : 'direct WS',
        count,
        input: sampleControls ? 'client' : 'raw',
        samplesHz: +(frame / elapsed).toFixed(1),
        perPlayerInputHz: +(packets / count / elapsed).toFixed(1),
        elapsed: +elapsed.toFixed(2),
        serverCPU: +((100 * report.cpuSec) / elapsed).toFixed(1),
        clientCPU: +((100 * (spent.user + spent.system)) / 1e6 / elapsed).toFixed(1),
        online: report.online,
        peakMiB: report.peakMiB,
        chat,
        moved,
        cast,
        activity: windows.slice(0, Math.floor(seconds / 10)),
        unexpected,
        minFrames: Math.min(...frames),
        maxFrames: Math.max(...frames),
        clockPercent: +(ratio * 100).toFixed(1),
        p95FrameGapMs: p95 == null ? null : +p95.toFixed(1),
        ...(tls || soak ? { delivery: summary } : {}),
        outgoingMbps: +((totalBytes * 8) / elapsed / 1e6).toFixed(1),
      }
      result.pass =
        report.online === count &&
        chat === count &&
        !unexpected &&
        cast >= count * 0.95 &&
        moved >= count * 0.95 &&
        result.minFrames >= elapsed * (count > 128 ? 8 : 15) &&
        ratio > 0.9 &&
        p95 < 200 && (!tls || summary.missed === 0) &&
        frame / elapsed >= hz * 0.9 &&
        packets / count / elapsed >= (sampleControls ? 4 : hz * 0.9)
      if (soak) {
        Object.assign(result, {
          runId, startedAt: new Date(wallStart).toISOString(),
          ...(!tls ? { registrationRetries } : {}),
          worldStart, worldEnd: clients[0].time,
          ...(mixed ? { route: 'vigil', rehearsal: rehearsal[0]?.split('=')[1] } : {}),
          seconds, mode, available: report.available, serverHealth: report.serverHealth,
          rssMiB: report.rssMiB,
          ...(mixed ? {
            distributed: phases.distributed.finish(seconds * 500, false),
            crowd: phases.crowd.finish(seconds * 500, false),
          } : {}),
        })
        result.issues = workloadIssues(result, independent, !!observation)
        if (scene) {
          result.scenario = scene.result()
          if (!scenarioPassed(kind, result.scenario, seconds)) result.issues.push('scenario')
        }
        result.pass = !result.issues.length
      }
      results.push(result)
      console.log(JSON.stringify(result))
    }
    // Bound a host survey by stopping intermediate steps at the first
    // missed objective. The requested full population is still exercised.
    if (process.argv.includes('--survey')) {
      assert.ok(play && hz === 30 && !stages && seconds >= 60)
      for (const total of [200, 300, 350, 400, 450, 500, 600, 750]) {
        if (total >= count) break
        await addUntil(total)
        await measure(total, 60, hz)
        const r = results.at(-1)
        if (
          !r.pass ||
          r.clockPercent < 99 ||
          r.clockPercent > 101 ||
          r.activity.some((w) => w.cast < total * 0.95 || w.moved < total * 0.95)
        )
          break
      }
    }
    if (stages)
      for (const total of play ? [200, 350, 500, 750] : [100, 150, 200, 250, 350, 500, 750]) {
        if (total >= count) break
        await addUntil(total)
        await measure(total, total === 200 || (play && total === 350) ? 60 : 15, hz)
      }
    await addUntil(count)
    if (count === capacity) await seat(count)
    if (stages && hz > 10 && !play) await measure(count, 20, 10)
    await measure(count, seconds, hz)
    if (play && process.argv.includes('--compare')) await measure(count, seconds, hz, false)
    closing = true
    const { loadedIds, ...report } = await command('save')
    const [exitCode] = await Promise.race([exits, pause(30000, undefined, { ref: false }).then(() => {
      throw Error('Timed out waiting for fixture shutdown')
    })])
    stop.signal.throwIfAborted()
    if (soak) assert.equal(exitCode, 0, 'Isolated server did not exit cleanly')
    const restored = independent ? loadedIds : Array.from(partyStore(dataDir).realm().accounts.values(), e => e.hero.id)
    if (soak) {
      report.runId = runId
      const ids = new Set(restored)
      report.matchingHeroes = clients.filter(c => ids.delete(c.id)).length
    }
    console.log(JSON.stringify({ ...report, restored: restored.length }))
    if (soak) {
      assert.equal(report.finalSave, true, 'Shutdown checkpoint failed')
      assert.equal(report.matchingHeroes, count)
      assert.equal(report.matchingProgress, count, 'Restored hero progress differs from the final world')
    }
    assert.equal(report.online, count)
    assert.equal(restored.length, count)
    assert.ok(
      results.every((r) => r.pass),
      'Capacity target missed, see stage measurements.',
    )
  } finally {
    closing = true
    clearInterval(playing)
    process.off('SIGINT', cancel)
    process.off('SIGTERM', cancel)
    process.off('SIGHUP', cancel)
    for (const c of clients) c.ws.terminate()
    if (child.connected) child.disconnect()
    // Escalate only for this process's disposable loopback fixture.
    const timeout = setTimeout(() => child.kill('SIGKILL'), 10000).unref()
    try { await exits } finally { clearTimeout(timeout) }
    rmSync(dataDir, { recursive: true, force: true })
    observation?.close()
  }
}
if (process.argv[2] === '--server') await serve(process.argv[3], process.argv[4] === '--tls')
else
  await run(Number(process.argv[2] ?? capacity), Number(process.argv[3] ?? 15), Number(process.argv[4] ?? 10))
