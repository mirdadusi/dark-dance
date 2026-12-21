// Optional capacity smoke test. Never contacts an existing server.
// The local harness emulates the deployment's trusted proxy and separate households.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { WebSocket } from 'ws'
import { attachRooms } from '../src/rooms.js'
import { readFrame } from '../src/stream.js'
import { REALM_SIZE } from '../src/citizens.js'
import { partyStore } from '../src/party-store.js'

const dataDir = mkdtempSync(join(tmpdir(), 'dark-dance-capacity-'))
const http = createServer()
http.listen(0, '127.0.0.1')
await once(http, 'listening')
const host = '127.0.0.1:' + http.address().port
const origin = 'https://' + host
const stop = attachRooms(http, { dataDir, trustProxy: true, published: new URL(origin) })
const clients = []
let chat = 0,
  all = 0
async function seat(i) {
  const ws = new WebSocket('ws://' + host + '/party', {
    origin,
    headers: { 'X-Real-IP': '192.0.2.' + (i + 1) },
  })
  const c = { ws, frames: 0 }
  await once(ws, 'open')
  const ready = new Promise((resolve) => {
    ws.on('message', (buffer) => {
      const m = JSON.parse(buffer.toString())
      if (m.type === 'welcome' || m.type === 'error') resolve(m)
      if (m.type === 'chat') chat++
      if (m.type === 'state') {
        if (m.patch) m.world = readFrame(c.world, m.patch)
        c.world = m.world
        c.frames++
        c.size = Object.keys(m.world.players).length
        c.seesOthers = c.size === REALM_SIZE
        c.hero = m.hero
        if (c.seesOthers) all++
      }
    })
  })
  ws.send(
    JSON.stringify({
      type: 'account',
      stream: 1,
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
    clients.push(c)
  }
}
try {
  for (let i = 0; i <= REALM_SIZE; i++) await seat(i)
  clients[0].ws.send(JSON.stringify({ type: 'chat', channel: 'world', text: 'All present' }))
  for (const c of clients) {
    c.frames = 0
    c.ws.send(JSON.stringify({ type: 'input', action: 'travel:5' }))
  }
  await new Promise((resolve) => setTimeout(resolve, 400))
  for (const c of clients) c.ws.send(JSON.stringify({ type: 'input', action: 'enter:2' }))
  const play = setInterval(() => {
    for (const c of clients) c.ws.send(JSON.stringify({ type: 'input', auto: true, cast: 0, z: -1 }))
  }, 100)
  await new Promise((resolve) => setTimeout(resolve, 3600))
  clearInterval(play)
  const frames = clients.map((c) => c.frames)
  assert.ok(clients.every((c) => c.seesOthers && c.hero.x > 365 && c.hero.z < 22))
  assert.equal(chat, REALM_SIZE)
  assert.ok(Math.min(...frames) > 40)
  console.log(
    REALM_SIZE +
      ' clients entered and cast together, ' +
      chat +
      ' chat deliveries, ' +
      Math.min(...frames) +
      '–' +
      Math.max(...frames) +
      ' frames per client over 4 s. Next registration correctly showed full.',
  )
  stop()
  const saved = partyStore(dataDir).realm()
  assert.equal(saved.accounts.size, REALM_SIZE)
  console.log('All ' + REALM_SIZE + ' accounts restored from disk.')
} finally {
  stop()
  http.close()
  rmSync(dataDir, { recursive: true, force: true })
}
