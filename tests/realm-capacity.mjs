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
import { attachRooms } from '../src/rooms.js'
import { readState } from '../src/stream.js'
import { REALM_SIZE } from '../src/citizens.js'
import { partyStore } from '../src/party-store.js'

async function serve(dataDir) {
  const http = createServer()
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  const host = '127.0.0.1:' + http.address().port
  const stop = attachRooms(http, { dataDir, trustProxy: true, published: new URL('https://' + host) })
  process.send({ host })
  let max = 0
  setInterval(() => {
    max = Math.max(max, process.memoryUsage.rss())
  }, 100).unref()
  process.on('message', () => {
    const report = { ...http.realmStatus(), peakMiB: Math.round(max / 1048576) }
    stop()
    http.close()
    process.send(report)
    process.disconnect()
  })
  process.on('disconnect', () => {
    stop()
    http.close()
  })
}

async function run(count, seconds, hz) {
  assert.ok(Number.isInteger(seconds) && seconds >= 10 && seconds <= 600)
  assert.ok([10, 20, 30].includes(hz))
  assert.ok(Number.isInteger(count) && count >= 2 && count <= REALM_SIZE)
  const dataDir = mkdtempSync(join(tmpdir(), 'dark-dance-capacity-'))
  const child = fork(new URL(import.meta.url), ['--server', dataDir])
  const exits = once(child, 'exit')
  const clients = []
  let playing,
    closing = false,
    live = false,
    totalBytes = 0,
    unexpected = 0
  const delays = []
  try {
    const [{ host }] = await once(child, 'message')
    const origin = 'https://' + host
    async function seat(i) {
      const ws = new WebSocket('ws://' + host + '/party?stream=2', {
        origin,
        headers: { 'X-Real-IP': '2001:db8::' + (i + 1).toString(16) },
      })
      const c = { ws, frames: 0, chat: 0, index: i }
      await once(ws, 'open')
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
              c.casts ||= m.events.some((e) => e.id === c.id && e.type === 'cast')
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
          name: 'Guest' + i,
          action: 'register',
          conduct: true,
          password: randomUUID(),
        }),
      )
      const result = await ready
      if (i === REALM_SIZE) {
        assert.equal(result.type, 'error')
        assert.match(result.message, /full/)
      } else {
        assert.equal(result.type, 'welcome', result.message)
        assert.equal(result.capacity, REALM_SIZE)
        clients.push(c)
        ws.on('close', () => {
          if (!closing) unexpected++
        })
      }
    }
    let next = 0
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        while (next < count) {
          const i = next++
          await seat(i)
          if (clients.length % 100 === 0) console.log('Connected', clients.length)
        }
      }),
    )
    if (count === REALM_SIZE) await seat(count)
    clients[0].ws.send(JSON.stringify({ type: 'chat', channel: 'world', text: 'All present' }))
    for (const c of clients) c.ws.send(JSON.stringify({ type: 'input', action: 'travel:' + (c.index % 12) }))
    await pause(1250)
    assert.equal(clients.filter((c) => c.online === count).length, count)
    for (const c of clients) {
      c.startX = c.x
      c.startZ = c.z
    }
    const start = performance.now(),
      worldStart = clients[0].time
    live = true
    let frame = 0
    playing = setInterval(() => {
      for (const c of clients) {
        const a = c.index * 2.39996323 + (frame * 0.95) / hz
        c.ws.send(
          JSON.stringify({
            type: 'input',
            auto: true,
            cast: (frame + c.index) % (hz / 2) === 0 ? 0 : -1,
            action: c.hp <= 0 && frame % hz === 0 ? 'revive' : undefined,
            x: Math.cos(a),
            z: Math.sin(a),
          }),
        )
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
    const reply = once(child, 'message')
    closing = true
    child.send('save')
    const [report] = await reply
    await exits
    const restored = partyStore(dataDir).realm()
    console.log(
      JSON.stringify({
        count,
        perPlayerInputHz: (frame / elapsed).toFixed(1),
        elapsed: elapsed.toFixed(2),
        ...report,
        chat,
        moved,
        cast,
        unexpected,
        restored: restored.accounts.size,
        minFrames: Math.min(...frames),
        maxFrames: Math.max(...frames),
        clockPercent: (ratio * 100).toFixed(1),
        p95FrameGapMs: p95.toFixed(1),
        outgoingMbps: ((totalBytes * 8) / elapsed / 1e6).toFixed(1),
      }),
    )
    assert.equal(report.online, count)
    assert.equal(restored.accounts.size, count)
    assert.equal(chat, count)
    assert.equal(unexpected, 0)
    assert.ok(cast >= count * 0.95 && moved >= count * 0.95)
    assert.ok(Math.min(...frames) >= elapsed * (count > 128 ? 8 : 15) && ratio > 0.9 && p95 < 200)
  } finally {
    closing = true
    clearInterval(playing)
    if (child.connected) child.disconnect()
    await exits
    for (const c of clients) c.ws.terminate()
    rmSync(dataDir, { recursive: true, force: true })
  }
}
if (process.argv[2] === '--server') await serve(process.argv[3])
else
  await run(
    Number(process.argv[2] ?? REALM_SIZE),
    Number(process.argv[3] ?? 15),
    Number(process.argv[4] ?? 10),
  )
