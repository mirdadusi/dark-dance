// Local-only end-to-end capacity check. The host and simulated clients are
// separate processes. Exercise real admission, WebSockets and atomic saves.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { fork } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { setTimeout as pause } from 'node:timers/promises'
import { WebSocket } from 'ws'
import { controlChannel } from '../src/net/control-channel.js'
import { attachRooms } from '../src/rooms.js'
import { decodeEffects } from '../src/net/packed.js'
import { readState } from '../src/net/stream.js'
import { REALM_SIZE } from '../src/server/citizens.js'
import { partyStore } from '../src/server/party-store.js'

const capacity = Number(process.env.VELTHRAIN_REALM_SIZE ?? process.env.DARK_DANCE_REALM_SIZE ?? REALM_SIZE)
assert.ok(Number.isInteger(capacity) && capacity >= 2 && capacity <= REALM_SIZE)

async function serve(dataDir, tls) {
  const http = createServer()
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  const backend = '127.0.0.1:' + http.address().port
  const proxy = tls ? await (await import('./loopback-proxy.mjs')).loopbackProxy(dataDir, backend) : null
  const host = proxy?.host ?? backend
  const stop = attachRooms(http, {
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
  let reference = process.cpuUsage()
  process.on('message', async (operation) => {
    if (operation === 'start') {
      reference = process.cpuUsage()
      process.send('ready')
      return
    }
    const cpu = process.cpuUsage(reference)
    if (operation === 'sample') {
      process.send({
        cpuSec: (cpu.user + cpu.system) / 1e6,
        ...http.realmStatus(),
        peakMiB: Math.round(max / 1048576),
      })
      return
    }
    const report = { ...http.realmStatus(), peakMiB: Math.round(max / 1048576) }
    stop()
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
  assert.ok(Number.isInteger(seconds) && seconds >= 10 && seconds <= 600)
  assert.ok([10, 20, 30].includes(hz))
  assert.ok(Number.isInteger(count) && count >= 2 && count <= capacity)
  const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-capacity-'))
  const child = independent
    ? fork(new URL('./independent-server.mjs', import.meta.url), [dataDir])
    : fork(new URL(import.meta.url), ['--server', dataDir, tls ? '--tls' : '--direct'])
  const exits = once(child, 'exit')
  const clients = []
  let windowStart,
    windows,
    playing,
    closing = false,
    live = false,
    totalBytes = 0,
    unexpected = 0
  const delays = []
  try {
    const [{ host, ca }] = await Promise.race([once(child, 'message'), exits.then(() => [{}])])
    if (!host) throw Error('Local test server exited before listening.')
    const origin = 'https://' + host
    async function seat(i) {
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
            if (live) {
              totalBytes += buffer.length
              const now = performance.now()
              if (c.lastFrame) delays.push(now - c.lastFrame)
              c.lastFrame = now
              c.frames++
              // Count observed activity in each complete ten-second window.
              // A single cast at admission is insufficient evidence of ongoing play.
              const bucket = windows[Math.floor((now - windowStart) / 10000)]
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
          password: randomUUID(),
        }),
      )
      const result = await ready
      if (i === capacity) {
        assert.equal(result.type, 'error')
        assert.match(result.message, /full/)
        console.log('Full realm rejected client', i + 1)
      } else {
        assert.equal(result.type, 'welcome', result.message)
        assert.equal(result.capacity, capacity)
        clients.push(c)
        ws.on('close', () => {
          if (!closing) unexpected++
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
            await seat(i)
            if (clients.length % 100 === 0) console.log('Connected', clients.length)
          }
        }),
      )
    }
    const command = async (op) => {
      const pending = once(child, 'message')
      child.send(op)
      return (await pending)[0]
    }
    async function measure(count, seconds, hz, sampleControls = play) {
      totalBytes = delays.length = 0
      for (const c of clients) {
        c.channel = controlChannel()
        c.frames = 0
        c.chat = 0
        c.casts = c.moved = false
        c.lastFrame = null
      }
      clients[0].ws.send(JSON.stringify({ type: 'chat', channel: 'world', text: 'All present' }))
      for (const c of clients)
        c.ws.send(JSON.stringify({ type: 'input', action: 'travel:' + (c.index % 12) }))
      await pause(1250)
      assert.equal(clients.filter((c) => c.online === count).length, count)
      for (const c of clients) {
        c.startX = c.x
        c.startZ = c.z
      }
      await command('start')
      const cpu = process.cpuUsage()
      const start = performance.now(),
        worldStart = clients[0].time
      windows = Array.from({ length: Math.ceil(seconds / 10) }, () => ({ moved: 0, cast: 0 }))
      windowStart = start
      live = true
      let frame = 0,
        packets = 0
      playing = setInterval(() => {
        const now = performance.now()
        for (const c of clients) {
          const a = c.index * 2.39996323 + (frame * 0.95) / hz
          const input = {
            type: 'input',
            auto: true,
            cast: (frame + c.index) % (hz / 2) === 0 ? 0 : -1,
            action: c.hp <= 0 && frame % hz === 0 ? 'revive' : undefined,
            x: Math.cos(a),
            z: Math.sin(a),
          }
          if (sampleControls && !c.channel(input, now)) continue
          packets++
          input.seq = frame + 1
          c.ws.send(JSON.stringify(input))
        }
        frame++
      }, 1000 / hz)
      await pause(seconds * 1000)
      clearInterval(playing)
      live = false
      const elapsed = (performance.now() - start) / 1000
      const ratio = (clients[0].time - worldStart) / elapsed
      const frames = clients.map((c) => c.frames)
      delays.sort((a, b) => a - b)
      const p95 = delays[Math.floor(delays.length * 0.95)]
      const chat = clients.filter((c) => c.chat === 1).length
      const cast = clients.filter((c) => c.casts).length
      const moved = clients.filter((c) => c.moved).length
      const spent = process.cpuUsage(cpu)
      const report = await command('sample')
      const result = {
        packed,
        transport: independent ? 'independent WSS + Caddy over SSH' : tls ? 'loopback WSS + Caddy' : 'direct WS',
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
        p95 < 200 &&
        frame / elapsed >= hz * 0.9 &&
        packets / count / elapsed >= (sampleControls ? 4 : hz * 0.9)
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
    const report = await command('save')
    await exits
    const restored = independent ? {accounts:{size:report.restored}} : partyStore(dataDir).realm()
    console.log(JSON.stringify({ ...report, restored: restored.accounts.size }))
    assert.equal(report.online, count)
    assert.equal(restored.accounts.size, count)
    assert.ok(
      results.every((r) => r.pass),
      'Capacity target missed, see stage measurements.',
    )
  } finally {
    closing = true
    clearInterval(playing)
    if (child.connected) child.disconnect()
    await exits
    for (const c of clients) c.ws.terminate()
    rmSync(dataDir, { recursive: true, force: true })
  }
}
if (process.argv[2] === '--server') await serve(process.argv[3], process.argv[4] === '--tls')
else
  await run(Number(process.argv[2] ?? capacity), Number(process.argv[3] ?? 15), Number(process.argv[4] ?? 10))
