import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { WebSocket } from 'ws'
import { attachRooms } from '../src/rooms.js'
import { partyStore } from '../src/party-store.js'
import { readState } from '../src/stream.js'
import { decodeEffects } from '../src/packed.js'
import { WAYPOINTS } from '../src/places.js'
import { ports, onEirn, EIRN } from '../src/eirn-plan.js'
import { bride, nearPort } from '../src/eirn.js'

// Exercise both compact and standard v2 clients on the same disposable public realm.
// Wait on incoming authoritative frames rather than fixed wall-clock sleeps.
async function enter(http, name, password, action, packed) {
  const host = '127.0.0.1:' + http.address().port
  const ws = new WebSocket('ws://' + host + '/party?stream=2', { origin: 'http://' + host })
  const log = []
  let world, id, rejection
  ws.on('message', (buffer) => {
    const message = JSON.parse(buffer)
    if (message.type === 'error') rejection = message.message
    if (message.type === 'welcome') ({ id, world } = message)
    if (message.type !== 'state') return
    decodeEffects(message)
    world = readState(world, message, id)
    log.push(...message.events)
  })
  async function until(predicate) {
    const signal = AbortSignal.timeout(10000)
    for (;;) {
      if (rejection) assert.fail(rejection)
      if (world && predicate(world, world.players[id])) return world
      await once(ws, 'message', { signal })
    }
  }
  await once(ws, 'open')
  ws.send(JSON.stringify({ type: 'account', action, conduct: true, stream: 2, packed, name, password }))
  await until(() => true)
  const send = (packet) => ws.send(JSON.stringify({ type: 'input', ...packet }))
  return {
    id,
    log,
    until,
    send,
    act: (action) => send({ action }),
    hero: () => world.players[id],
    world: () => world,
  }
}

test(
  'Two public mages cross the Fen, share three capstans and beat Vessa after a restart',
  { timeout: 35000 },
  async (t) => {
    const dataDir = mkdtempSync(join(tmpdir(), 'dark-dance-eirn-'))
    const store = partyStore(dataDir)
    const password = randomUUID()
    let halt
    t.after(() => {
      halt?.()
      rmSync(dataDir, { recursive: true, force: true })
    })

    // Each stage boots from an actual saved realm. Only the fixture sets levels
    // and moves mages between landmarks. The server alone records quest progress,
    // capstans, reading the log, all combat, contribution and payments.
    async function boot(left, right, equip = false) {
      const action = halt ? 'login' : 'register'
      halt?.()
      if (left != null) {
        const room = store.realm()
        for (const { hero } of room.accounts.values()) {
          const first = hero.name === 'Tilda'
          const { x, z } = ports[first ? left : right]
          Object.assign(hero, { x, z })
          if (equip)
            Object.assign(hero, {
              level: first ? 60 : 25,
              talents: first ? [24, 18, 17] : [8, 8, 8],
              weapon: 5,
              weapons: [0, 5],
              armor: 5,
              armors: [0, 5],
              hp: first ? 1103 : 528,
              mp: first ? 565 : 300,
            })
        }
        store.save(room)
      }
      const http = createServer()
      const stop = attachRooms(http, { dataDir })
      halt = () => {
        stop()
        http.close()
      }
      http.listen(0, '127.0.0.1')
      await once(http, 'listening')
      return Promise.all([
        enter(http, 'Tilda', password, action, 1),
        enter(http, 'Alden', password, action, 0),
      ])
    }

    let [a, b] = await boot()
    const ids = [a.id, b.id]
    const fen = WAYPOINTS.findIndex((way) => way.name === 'Fen of Bells')
    await Promise.all(
      [a, b].map(async (client) => {
        client.act('travel:' + fen)
        await client.until((_, p) => Math.hypot(p.x - WAYPOINTS[fen].x, p.z - WAYPOINTS[fen].z) <= 5)
        client.act('sail:0')
        await client.until((_, p) => onEirn(p.x) && nearPort(p, 0))
      }),
    )
    const both = (predicate) => Promise.all([a.until(predicate), b.until(predicate)])
    await both((w) => ids.every((id) => w.players[id] && onEirn(w.players[id].x)))
    assert.equal(b.world().players[a.id].eirnQuest, undefined)

    for (const port of [1, 2, 3]) {
      ;[a, b] = await boot(port, port, port === 1)
      assert.equal(a.hero().eirnQuest, port - 1)
      for (const client of [a, b]) client.act('coast:' + port)
      await both((_, p) => p.eirnQuest === port)
    }
    ;[a, b] = await boot(4, 5)
    a.act('coast:4')
    b.act('coast:5')
    await both((w) => w.eirn.mask === 3)
    ;[a, b] = await boot(6, 7)
    assert.equal(a.world().eirn.mask, 3)
    a.act('coast:6')
    await both((w) => w.eirn.mask === 7)
    b.act('coast:7')
    await b.until((_, p) => p.eirnQuest === 4)
    assert.equal(a.hero().eirnQuest, 3)
    ;[a, b] = await boot(7, 9)
    a.act('coast:7')
    await a.until((_, p) => p.eirnQuest === 4)
    ;[a, b] = await boot(8, 9)
    a.act('coast:8')
    await both((w) => w.eirn.fighting && bride(w))
    assert.equal(bride(a.world()).hp, bride(a.world()).maxHp)
    assert.equal(bride(a.world()).id, bride(b.world()).id)
    const run = a.world().eirn.run
    b.act('coast:9')
    await both((w) => w.eirn.exposed > 0)
    assert.equal(b.hero().bridalRun, run)
    assert.equal(a.world().players[b.id].bridalRun, undefined)

    // A single bell assist survives reconnection and earns the same quest
    // credit as the mage who deals the damage. Never change the boss's HP.
    ;[a, b] = await boot()
    assert.deepEqual([a.id, b.id], ids)
    assert.equal(b.hero().bridalRun, run)
    assert.equal(a.world().eirn.run, run)
    assert.ok(a.world().eirn.fighting)
    a.send({ cast: 3, ax: EIRN, az: -55 })
    await a.until((_, p) => p.z < -51)
    await a.until((w, p) => {
      if (!w.eirn.fighting) return true
      const cast = [4, 1, 0].find((i) => p.cd[i] <= 0.01)
      if (cast != null) a.send({ cast, auto: true })
      return false
    })
    await both((w, p) => !bride(w) && p.eirnQuest === 5)
    for (const client of [a, b]) {
      assert.equal(client.hero().kills, 1)
      assert.equal(client.world().won, false)
      const rings = client.log.filter((e) => e.type === 'quest' && e.name === 'The wedding ring')
      assert.deepEqual(
        rings.map((e) => e.id),
        [client.id],
      )
    }
    ;[a, b] = await boot(1, 1)
    assert.equal(a.hero().eirnQuest, 5)
    assert.equal(b.hero().eirnQuest, 5)
    const before = a.hero().gold
    a.act('coast:1')
    await a.until((_, p) => p.eirnQuest === 6)
    assert.equal(a.hero().gold, before + 300)
    ;[a, b] = await boot()
    assert.equal(a.hero().gold, before + 300)
    assert.equal(a.hero().eirnQuest, 6)
    assert.equal(b.hero().eirnQuest, 5)
  },
)
