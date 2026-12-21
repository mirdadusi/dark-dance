// Two independent network clients take the same route through Rookhaven.
// Verify room presence and private story progress on a disposable Shared Realm.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { setTimeout as sleep } from 'node:timers/promises'
import { WebSocket } from 'ws'
import { attachRooms } from '../src/rooms.js'
import { BUILDINGS } from '../src/world/houses.js'
import { buildingAt, doorAt, WAYPOINTS } from '../src/world/places.js'
import { speakers, storyProps } from '../src/world/stories.js'
import { walkGuide, followGuide } from '../src/world/paths.js'

const dataDir = mkdtempSync(join(tmpdir(), 'dark-dance-city-'))
const http = createServer()
http.listen(0, '127.0.0.1')
await once(http, 'listening')
const host = '127.0.0.1:' + http.address().port
const origin = 'http://' + host
const stop = attachRooms(http, { dataDir })
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
async function until(ok, desc) {
  const end = performance.now() + 15000
  while (!ok()) {
    if (performance.now() > end) throw new Error('Timed out waiting for ' + desc)
    await sleep(25)
  }
}
async function connect(name) {
  const ws = new WebSocket('ws://' + host + '/party', { origin })
  const client = { events: [], send: (input) => ws.send(JSON.stringify({ type: 'input', ...input })) }
  ws.on('message', (raw) => {
    const packet = JSON.parse(raw.toString())
    if (packet.type === 'error') client.error = packet.message
    if (packet.type === 'welcome') client.id = packet.id
    if (packet.type === 'state') {
      client.hero = packet.hero
      client.world = packet.world
      client.events.push(...packet.events)
    }
  })
  await once(ws, 'open')
  ws.send(JSON.stringify({ type: 'account', name, action: 'register', conduct: true, password: randomUUID() }))
  await until(() => client.hero || client.error, name)
  assert.ifError(client.error)
  return client
}
async function walk(client, goal, r) {
  const guide = walkGuide(client.hero, goal, r, goal.name)
  const deadline = performance.now() + 15000
  while (performance.now() < deadline) {
    const dir = followGuide(client.hero, guide, performance.now())
    client.send(dir || {})
    if (!dir) break
    await sleep(33)
  }
  assert.ok(dist(client.hero, goal) < r + 0.42, goal.name)
}
async function arrive(c) {
  c.send({ action: 'travel:1' })
  await until(() => dist(c.hero, WAYPOINTS[1]) < 4, 'market')
  await walk(c, BUILDINGS[0], 1.2)
  assert.equal(doorAt(c.hero), 0)
  c.send({ action: 'door:0' })
  await until(() => buildingAt(c.hero.x) === 0, 'cathedral')
  await walk(c, speakers[0], 2.1)
  c.send({ action: 'story:0' })
  await until(() => c.hero.stories[0] === 1, 'quest acceptance')
}
try {
  const players = await Promise.all(['Vidal', 'Riet'].map(connect))
  await Promise.all(players.map(arrive))
  const [a, b] = players
  for (const viewer of players)
    for (const other of players) {
      const p = viewer.world.players[other.id]
      assert.equal(buildingAt(p.x), 0)
      assert.equal(p.stories, undefined)
    }
  await Promise.all(players.map((c) => walk(c, storyProps[0], 2.55)))
  a.send({ action: 'study:0:0' })
  await until(() => a.hero.stories[0] === 2, 'first candle')
  assert.equal(b.hero.stories[0], 1)
  assert.ok(b.events.every((e) => e.type !== 'quest' || e.id === b.id))
  b.send({ action: 'study:0:0' })
  await until(() => b.hero.stories[0] === 2, 'second candle')
  console.log('Both mages saw each other inside the cathedral and lit the same shrine independently.')
} finally {
  stop()
  http.close()
  rmSync(dataDir, { recursive: true, force: true })
}
