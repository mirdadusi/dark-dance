import { schedule } from '../src/core/almanac.js'
import { dial } from '../src/client/chronicle.js'
import { roadTarget } from '../src/world/vigil.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { WebSocket } from 'ws'
import { advanceTime, createWorld, join, step } from '../src/core/sim.js'
import { WAYPOINTS } from '../src/world/places.js'
import { atRidge, nearBeacon, ridge } from '../src/expeditions/norrveil/norrveil.js'
import { beacons } from '../src/expeditions/norrveil/norrveil-plan.js'
import { decodeEffects } from '../src/net/packed.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { attachRooms } from '../src/rooms.js'
import { readState } from '../src/net/stream.js'

function move(p, { x, z }) {
  Object.assign(p, { x, z })
}
function room() {
  const world = createWorld()
  world.publicRealm = true
  const byId = new Map()
  return {
    world,
    byId,
    add(id, point, packed = false) {
      const hero = join(world, id, id, { northQuest: 4 })
      move(hero, point)
      byId.set(id, { profile: { friends: [] } })
      return { hero, id, packed }
    },
  }
}
function receive(send, peer, legacy = false) {
  const message = JSON.parse(send(peer, legacy))
  decodeEffects(message)
  peer.events = message.events
  peer.view = readState(peer.view, message, peer.id)
  return peer.view
}

test('A crowded Meridian still shows the lantern bearer until the light is set down', () => {
  const r = room()
  const bystanders = Array.from({ length: 64 }, (_, i) => r.add('mage' + i, beacons[13], i === 0))
  const carrier = r.add('guide', beacons[12])
  const outside = r.add('visitor', beacons[9])
  const viewers = bystanders.slice(0, 3)
  const frame = (action) => {
    const events = step(r.world, { guide: { action } })
    const send = realmBroadcast(r, events)
    for (const [i, p] of viewers.entries()) receive(send, p, i === 2)
    receive(send, outside)
  }
  frame('north:12')
  for (const p of viewers) {
    assert.equal(p.view.norrveil.lantern.carrier, carrier.id)
    assert.equal(p.view.players.guide?.name, 'guide')
    assert.equal(p.view.players.guide.northQuest, undefined)
    assert.equal(p.view.players.guide.gold, undefined)
  }
  assert.equal(outside.view.players.guide, undefined)
  move(carrier.hero, beacons[13])
  frame('north:13')
  for (const p of viewers) {
    assert.equal(p.view.norrveil.lantern.carrier, '')
    assert.equal(p.view.players.guide, undefined)
  }
})

test('Shots and batched cast effects stay at the dock after their caster boards', () => {
  for (const batched of [false, true]) {
    const r = room()
    const traveller = r.add('pilot', ridge)
    const source = r.add('ridge', ridge, true)
    const dest = r.add('port', beacons[0], true)
    const frame = (events) => {
      const send = realmBroadcast(r, events)
      for (const viewer of [traveller, source, dest]) receive(send, viewer)
    }
    const cast = step(r.world, { pilot: { cast: 0, ax: ridge.x, az: ridge.z + 15 } }, 0.05)
    if (!batched) frame(cast)
    const travel = step(r.world, { pilot: { action: 'ice:0' } }, 0.05)
    frame(batched ? [...cast, ...travel] : travel)
    assert.ok(nearBeacon(traveller.hero, 0))
    assert.ok(traveller.events.some((e) => e.type === 'travel'))
    assert.equal(source.view.bolts.length, 1)
    assert.equal(source.view.bolts[0].owner, 'pilot')
    assert.equal(source.view.players.pilot, undefined)
    if (batched) assert.ok(source.events.some((e) => e.type === 'cast'))
    for (const p of [dest, traveller]) {
      assert.equal(p.view.bolts.length, 0)
      assert.ok(!p.events.some((e) => e.type === 'cast'))
    }
  }
})

test(
  'The legacy stream drops expedition guards after the last traveller sails home',
  { timeout: 15000 },
  async (t) => {
    const dataDir = mkdtempSync(pathJoin(tmpdir(), 'dark-dance-old-stream-'))
    const server = createServer()
    const stop = attachRooms(server, { dataDir })
    t.after(() => {
      stop()
      server.close()
      rmSync(dataDir, { recursive: true, force: true })
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const host = '127.0.0.1:' + server.address().port
    const ws = new WebSocket('ws://' + host + '/party', { origin: 'http://' + host })
    const signal = AbortSignal.timeout(10000)
    let world, id, frame
    ws.on('message', (buffer) => {
      const msg = JSON.parse(buffer)
      if (msg.type === 'welcome') ({ world, id } = msg)
      if (msg.type === 'state') {
        world = readState(world, msg, id)
        frame = msg
      }
    })
    async function until(check) {
      while (!world || !check(world.players[id])) await once(ws, 'message', { signal })
    }
    const act = (action) => ws.send(JSON.stringify({ type: 'input', action }))
    await once(ws, 'open')
    ws.send(
      JSON.stringify({
        type: 'account',
        name: 'Raine',
        password: randomUUID(),
        conduct: true,
        action: 'register',
        stream: 1,
      }),
    )
    await until((p) => !!p)
    act('travel:' + WAYPOINTS.indexOf(ridge))
    await until(atRidge)
    act('ice:0')
    await until((p) => nearBeacon(p, 0))
    assert.equal(world.enemies.filter((e) => e.frostGuard).length, 2)
    act('ice:1')
    await until(atRidge)
    assert.ok(!world.norrveil)
    assert.ok(!world.enemies.some((e) => e.frostGuard))
    await until(() => !!frame.patch)
    assert.ok(!world.enemies.some((e) => e.frostGuard))
  },
)

test('Nearby mages hear shared glyphs even when the organist is outside the visible crowd', () => {
  const r = room()
  const crowd = Array.from({ length: 64 }, (_, i) => r.add('mage' + i, beacons[7], i === 0))
  const organist = r.add('bard', beacons[6])
  const outside = r.add('visitor', beacons[3])
  const events = step(r.world, { bard: { action: 'north:6' } })
  const send = realmBroadcast(r, events)
  for (const p of [crowd[0], crowd[1], organist, outside]) receive(send, p)
  for (const p of crowd.slice(0, 2)) {
    assert.equal(p.view.players.bard, undefined)
    assert.equal(p.view.norrveil.organ, 1)
    assert.deepEqual(
      p.events.filter((e) => e.type === 'organ').map((e) => e.glyph),
      [0],
    )
    assert.ok(!p.events.some((e) => e.type === 'quest'))
  }
  assert.equal(organist.events.filter((e) => e.type === 'organ').length, 1)
  assert.ok(!outside.events.some((e) => e.type === 'organ'))
})

test('Distant hunters see global bounties and raid counts without remote combat rows', () => {
  const r = room()
  const visitors = [r.add('mage', beacons[1], true), r.add('bard', beacons[7]), r.add('guide', beacons[13])]
  const events = []
  advanceTime(r.world, 160, events)
  assert.equal(dial(r.world).count, 1)
  assert.equal(r.world.vigil.type, 'road')
  const check = (log, count, raiders) => {
    const send = realmBroadcast(r, log)
    for (const [i, p] of visitors.entries()) {
      const w = receive(send, p, i === 2)
      assert.ok(!w.enemies.some((e) => e.hunt != null || e.raid))
      assert.equal(dial(w).count, count)
      assert.deepEqual(schedule(w, 0), schedule(r.world, 0))
      assert.equal(w.worldNews.raiders, raiders)
      assert.deepEqual(roadTarget(w), roadTarget(r.world))
      if (log.length) for (const type of ['hunt', 'vigil']) assert.ok(p.events.some((e) => e.type === type))
    }
  }
  check(events, 1, 4)
  r.world.enemies = r.world.enemies.filter((e) => e.hunt == null && !e.raid)
  r.world.vigil.outcome = 'won'
  check([], 0, 0)
})
