import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { WebSocket, createWebSocketStream } from 'ws'
import { attachRooms } from '../src/rooms.js'
import { enterParty, partyStore } from '../src/server/party-store.js'
import { checkTrades, trade } from '../src/server/trade.js'
import { emptyOffer } from '../src/core/barter.js'
import { createWorld, join, saveWorld } from '../src/core/sim.js'

const staff = { slot: 'weapon', tier: 7, rank: 3 }
const coat = { slot: 'armor', tier: 6, rank: 2 }
function setup(save = () => true) {
  const world = createWorld()
  const room = { world, members: new Set() }
  const last = {}
  function member(id, gear = {}) {
    room.members.add({ id, ws: { readyState: 1, send: (s) => (last[id] = JSON.parse(s)) } })
    return join(world, id, id, { version: 2, ...gear })
  }
  const a = member('Aster', { weapons: [0, 1, 7], weapon: 1 })
  const b = member('Birch', { armors: [0, 6], armor: 0 })
  const c = member('Cedar')
  a.forged.weapon[7] = 3
  b.forged.armor[6] = 2
  function send(p, action, extra = {}) {
    const { id, rev } = last[p.id]?.trade ?? {}
    trade(room, p.id, { type: 'trade', action, id, rev, ...extra }, save)
    return last[p.id]
  }
  const offer = (p, items) => send(p, 'offer', { offer: { ...emptyOffer(), ...items } })
  const invite = () => send(a, 'invite', { target: b.id })
  const start = () => {
    invite()
    assert.ok(send(b, 'accept').trade.open)
  }
  return { a, b, c, world, room, last, send, offer, invite, start }
}

test('a trade transfers gold, stacks and upgraded quest legendaries only after two confirmations', () => {
  let saves = 0
  const { a, b, c, last, world, start, send, offer } = setup(() => {
    saves++
    return true
  })
  const before = saveWorld(world)
  start()
  offer(a, { gold: 7, gear: [staff], scrolls: [1, 0, 1] })
  offer(b, { potions: 1, gear: [coat], scrolls: [0, 1, 0] })
  const first = send(b, 'confirm')
  assert.deepEqual(first.trade.ready, [false, true])
  assert.equal(last[c.id], undefined)
  assert.deepEqual(saveWorld(world), before)
  assert.ok(send(a, 'confirm').complete)
  assert.ok(last[b.id].complete)
  assert.deepEqual([a.gold, b.gold, a.potions, b.potions], [18, 32, 4, 2])
  assert.deepEqual(
    [a.scrolls, b.scrolls],
    [
      [1, 2, 0],
      [3, 0, 2],
    ],
  )
  assert.deepEqual([a.weapons, b.weapons, a.armors, b.armors], [[0, 1], [0, 7], [0, 6], [0]])
  assert.deepEqual(
    [a.forged.weapon[7], b.forged.weapon[7], a.forged.armor[6], b.forged.armor[6]],
    [0, 3, 2, 0],
  )
  assert.deepEqual([a.weapon, b.weapon, a.armor, b.armor], [1, 0, 0, 0])
  send(a, 'confirm', { id: first.trade.id, rev: first.trade.rev })
  assert.equal(saves, 1)
  assert.deepEqual([a.gold, b.gold], [18, 32])
})

test('invitations bind distinct, available mages and cannot be accepted by an observer', () => {
  const { a, b, c, start, invite, send, last } = setup()
  for (const target of [a.id, '__proto__', [], null, 'Missing'])
    assert.equal(send(a, 'invite', { target }).trade, null)
  const { id, rev } = invite().trade
  assert.ok(!send(a, 'accept').trade.open)
  assert.ok(!send(a, 'offer', { offer: { ...emptyOffer(), gold: 5 } }).trade.open)
  assert.ok(!send(c, 'accept', { id, rev }).trade)
  assert.match(send(c, 'invite', { target: b.id }).message, /already/)
  send(b, 'cancel')
  assert.equal(last[a.id].trade, null)
  assert.notEqual(send(b, 'invite', { target: a.id }).trade.id, id)
  assert.ok(!send(a, 'accept', { id, rev }).trade.open)
  assert.ok(send(a, 'accept').trade.open)
  assert.ok(!send(a, 'confirm').trade.ready[1])
  assert.match(send(b, 'confirm').message, /Add/)
})

test('changing offers or withdrawing invalidates stale confirmations', () => {
  const { a, b, start, offer, send } = setup()
  start()
  offer(a, { gold: 10 })
  const first = send(b, 'confirm').trade
  const next = offer(a, { gold: 5 }).trade
  assert.deepEqual(next.ready, [false, false])
  send(a, 'confirm')
  assert.match(send(b, 'confirm', { rev: first.rev }).message, /changed/)
  assert.equal(a.gold, 25)
  assert.deepEqual(send(a, 'withdraw').trade.ready, [false, false])
  assert.match(send(b, 'confirm', { rev: next.rev }).message, /changed/)
  send(b, 'confirm')
  send(a, 'cancel')
  assert.deepEqual([a.gold, b.gold], [25, 25])
})

test('invalid quantities, duplicate or equipped items, forged ranks and full stacks are refused', () => {
  const { a, b, start, offer, world, send } = setup()
  b.gold = 1e9
  b.potions = 5
  b.scrolls[0] = 9
  start()
  const before = saveWorld(world)
  for (const item of [
    { gold: 1 },
    { gold: 26 },
    { gold: -1 },
    { gold: 1.2 },
    { gold: '3' },
    { gold: NaN },
    { potions: 1 },
    { potions: 4 },
    { potions: [2] },
    { scrolls: [1, 0, 0] },
    { scrolls: [0, 2, 0] },
    { scrolls: [0, 0] },
    { scrolls: {} },
    { gear: [{ ...staff, tier: 0, rank: 0 }] },
    { gear: [{ ...staff, tier: 1, rank: 0 }] },
    { gear: [staff, staff] },
    { gear: [{ ...staff, rank: 4 }] },
    { gear: [{ ...staff, tier: 9 }] },
    { gear: [{ ...staff, slot: '__proto__' }] },
    { gear: [null] },
    { gear: [coat] },
    { gear: {} },
  ]) {
    const reply = offer(a, item)
    assert.ok(reply.message)
    assert.deepEqual(reply.trade.offers[0], emptyOffer())
  }
  assert.deepEqual(before, saveWorld(world))
  world.drops.push({ owner: b.id, slot: 'weapon', tier: 7 })
  assert.ok(offer(a, { gear: [staff] }).message)
  world.drops.length = 0
  b.weapons.push(7)
  assert.ok(offer(a, { gear: [staff] }).message)
  assert.match(send(b, 'confirm').message, /Add/)
})

test('combat, departure, death, distance, changed possessions, siege and journey reset cancel trades', () => {
  for (const interrupt of [
    ({ a }) => (a.combat = 1),
    ({ a }) => (a.hp = 0),
    ({ a }) => (a.x = -10),
    ({ a }) => (a.weapon = 7),
    ({ a }) => (a.forged.weapon[7] = 4),
    ({ b }) => (b.potions = 5),
    ({ b, world }) => (world.war = { phase: 'siege', roster: [b.id] }),
    ({ world }) => world.cycle++,
    ({ b, world }) => delete world.players[b.id],
    ({ room }) => ([...room.members][1].ws.readyState = 2),
  ]) {
    const game = setup()
    const { a, b, start, offer, room, last, send } = game
    start()
    offer(a, { potions: 1, gear: [staff] })
    send(a, 'confirm')
    interrupt(game)
    checkTrades(room)
    assert.equal(last[a.id].trade, null)
    assert.equal(a.potions, 3)
    assert.ok(a.weapons.includes(7) && !b.weapons.includes(7))
  }
})

test('expiry and live inventory are checked again even between simulation ticks', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  const { a, b, last, start, send, offer, room } = setup()
  start()
  offer(a, { gold: 10 })
  send(b, 'confirm')
  a.gold = 9
  assert.equal(send(a, 'confirm').trade, null)
  assert.equal(b.gold, 25)
  t.mock.timers.tick(5000)
  start()
  offer(a, { gold: 1 })
  send(a, 'confirm')
  t.mock.timers.tick(121000)
  assert.match(send(b, 'confirm').message, /expired/)
  assert.equal(b.gold, 25)
  send(b, 'invite', { target: a.id })
  t.mock.timers.tick(46000)
  checkTrades(room)
  assert.match(last[a.id].message, /expired/)
})

test('failed save rolls back both inventories and ends the session', () => {
  const { a, b, world, send, offer, start } = setup(() => false)
  const before = saveWorld(world)
  start()
  offer(a, { gold: 10, gear: [staff] })
  offer(b, { potions: 1, gear: [coat] })
  send(a, 'confirm')
  const result = send(b, 'confirm')
  assert.match(result.message, /Nothing changed/)
  assert.equal(result.trade, null)
  assert.deepEqual(before, saveWorld(world))
})

test(
  'socket protocol saves both mages before reporting success and cancels on peer loss',
  { timeout: 5000 },
  async (t) => {
    const dataDir = mkdtempSync(pathJoin(tmpdir(), 'dark-dance-trade-'))
    const server = createServer()
    const stop = attachRooms(server, { dataDir })
    t.after(() => {
      stop()
      server.close()
      rmSync(dataDir, { recursive: true, force: true })
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    async function connect(name, code = '') {
      const ws = new WebSocket('ws://127.0.0.1:' + server.address().port + '/party')
      await once(ws, 'open')
      const messages = createWebSocketStream(ws, { objectMode: true })[Symbol.asyncIterator]()
      let latest
      const receive = async (type = 'trade') => {
        while (true) {
          const { done, value } = await messages.next()
          assert.ok(!done)
          const packet = JSON.parse(value.toString())
          if (packet.type === type) {
            if (type === 'trade') latest = packet.trade
            return packet
          }
        }
      }
      const send = (action, extra = {}) =>
        ws.send(JSON.stringify({ type: 'trade', action, id: latest?.id, rev: latest?.rev, ...extra }))
      ws.send(JSON.stringify({ type: 'join', name, code }))
      return { ...(await receive('welcome')), send, receive, ws }
    }
    const a = await connect('Aster')
    const b = await connect('Birch', a.code)
    const both = () => Promise.all([a.receive(), b.receive()])
    a.send('invite', { target: b.id })
    await both()
    b.send('accept')
    await both()
    a.ws.send(JSON.stringify({ type: 'input', action: 'sail:0' }))
    assert.match((await a.receive('notice')).message, /Finish the trade before boarding/)
    a.send('offer', { offer: { ...emptyOffer(), gold: 8 } })
    await both()
    b.send('confirm')
    await both()
    a.send('confirm')
    assert.ok((await both()).every((m) => m.complete))
    const restored = partyStore(dataDir).read(a.code)
    for (const { token } of [a, b]) enterParty(restored, { token }, false)
    assert.equal(restored.world.players[a.id].gold, 17)
    assert.equal(restored.world.players[b.id].gold, 33)
    b.send('invite', { target: a.id })
    await both()
    b.ws.close()
    assert.match((await a.receive()).message, /disconnected/)
    a.ws.close()
  },
)
