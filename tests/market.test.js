import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { WebSocket, createWebSocketStream } from 'ws'
import { market, validMarket } from '../src/server/market.js'
import { indexCitizens } from '../src/server/citizens.js'
import { attachRooms } from '../src/rooms.js'
import { partyStore } from '../src/server/party-store.js'
import { createWorld, join } from '../src/core/sim.js'
import { trade } from '../src/server/trade.js'
import { emptyOffer } from '../src/core/barter.js'

const staff = { slot: 'weapon', tier: 7, rank: 3, count: 1, price: 18 }
const potion = { slot: 'potion', tier: 0, rank: 0, count: 1, price: 7 }
const scroll = { slot: 'scroll', tier: 0, rank: 0, count: 2, price: 23 }
const lot = { id: randomUUID(), seller: 'Ash', expires: Date.now() + 100_000, ...staff }

function setup(save = () => true) {
  const world = { ...createWorld(), publicRealm: true }
  const room = { world, members: new Set(), accounts: new Map() }
  const last = {}
  function member(id, gear = {}) {
    const p = join(world, id, id, { version: 2, ...gear })
    const ws = {
      readyState: 1,
      bufferedAmount: 0,
      send: (text) => {
        const item = JSON.parse(text)
        last[id][item.type] = item
      },
    }
    last[id] = {}
    room.members.add({ id, ws, room })
    const profile = { blocked: [], verifier: 'never expose this' }
    room.accounts.set('private' + id, { hero: structuredClone(p), profile })
    return p
  }
  const a = member('Ash', { weapons: [0, 1, 7], weapon: 1, armors: [0, 4], armor: 0 })
  const b = member('Bram')
  const c = member('Coral')
  a.forged.weapon[7] = 3
  indexCitizens(room)
  function send(p, action, data = {}) {
    const nonce = last[p.id].market?.nonce
    market(room, p.id, { type: 'market', action, nonce, ...data }, save)
    return last[p.id].market
  }
  for (const p of [a, b, c]) send(p, 'open')
  return { room, world, last, send, a, b, c }
}

test('forged gear is held until exactly one buyer pays. A seller can be offline', () => {
  let saves = 0
  const { room, world, last, send, a, b, c } = setup(() => ++saves > 0)
  const posted = send(a, 'list', { ...staff, seller: c.id, name: 'fake', expires: 0 })
  assert.equal(posted.complete, 'list')
  const offer = posted.listings[0]
  assert.equal(offer.seller, 'Ash')
  assert.equal(offer.mine, true)
  assert.ok(offer.expires > Date.now())
  assert.equal(last.Bram.market.listings[0].mine, false)
  assert.doesNotMatch(JSON.stringify(last), /fake|private|never expose this/)
  assert.equal(world.market, undefined)
  assert.deepEqual(a.weapons, [0, 1])
  assert.equal(a.forged.weapon[7], 0)
  assert.ok(validMarket(room.market, room.accounts))
  assert.ok(send(a, 'list', staff).message)
  for (const [actor, verb, price] of [
    [a, 'buy', 18],
    [c, 'cancel', 18],
    [c, 'buy', 1],
  ]) {
    assert.ok(send(actor, verb, { id: offer.id, price }).message)
  }
  room.byId.get(a.id).hero = a
  room.members.delete([...room.members][0])
  delete world.players[a.id]
  assert.equal(send(b, 'buy', offer).complete, 'buy')
  assert.equal(a.gold, 43)
  assert.equal(b.gold, 7)
  assert.deepEqual(b.weapons, [0, 7])
  assert.equal(b.weapon, 0)
  assert.equal(b.forged.weapon[7], 3)
  assert.deepEqual(last.Coral.market.sales, [])
  assert.deepEqual(last.Coral.market.listings, [])
  assert.ok(send(c, 'buy', offer).message)
  assert.ok(send(b, 'buy', offer).message)
  assert.equal(c.gold, 25)
  assert.equal(saves, 2)
  assert.ok(validMarket(JSON.parse(JSON.stringify(room.market)), room.accounts))
})

test('inventory checks reject stale requests, equipped or missing items, bad amounts and wrong forge ranks', () => {
  const { send, a, world, room, last } = setup()
  const before = structuredClone(world)
  for (const item of [
    { ...staff, slot: 'constructor' },
    { ...staff, slot: ['weapon'] },
    { ...staff, rank: 4 },
    { ...staff, rank: -1 },
    { ...staff, tier: 8 },
    { ...staff, tier: 0, rank: 0 },
    { ...staff, tier: 1, rank: 0 },
    { ...staff, tier: 2, rank: 0 },
    { ...staff, count: 2 },
    { ...potion, tier: 1 },
    { ...potion, rank: 1 },
    { ...potion, count: 4 },
    { ...scroll, tier: 3 },
    { ...scroll, tier: 1 },
    { ...scroll, tier: '0' },
    ...[undefined, null, [], {}, 0, -1, 1.2, Infinity, NaN, 1e6, '7'].flatMap((n) => [
      { ...potion, price: n },
      { ...potion, count: n },
    ]),
  ])
    assert.ok(send(a, 'list', item).message)
  assert.equal(room.market, undefined)
  assert.deepEqual(structuredClone(world), before)
  const nonce = last.Ash.market.nonce
  send(a, 'list', potion)
  assert.ok(send(a, 'list', { ...potion, nonce }).message)
  assert.equal(a.potions, 2)
  assert.equal(room.market.lots.length, 1)
  send(a, 'close')
  assert.ok(send(a, 'list', potion).message)
  assert.equal(a.potions, 2)
})

test('buying respects personal drops, stack limits, combat, siege, gold and blocks at settlement', () => {
  const { send, a, b, room, world } = setup()
  const list = (item) => send(a, 'list', item).listings[0]
  const weapon = list(staff)
  const drinks = list(potion)
  const books = list(scroll)
  const reject = (offer) => {
    assert.ok(send(b, 'buy', offer).message)
    assert.equal(room.market.lots.length, 3)
  }
  world.drops.push({ owner: b.id, slot: 'weapon', tier: 7 })
  reject(weapon)
  world.drops = []
  b.weapons.push(7)
  reject(weapon)
  b.potions = 5
  reject(drinks)
  b.scrolls[0] = 8
  reject(books)
  b.scrolls[0] = 0
  b.combat = 1
  reject(books)
  b.combat = 0
  b.hp = 0
  reject(books)
  b.hp = b.maxHp
  world.war = { phase: 'siege', roster: [b.id] }
  reject(books)
  world.war = null
  b.gold = 20
  reject(books)
  b.gold = 25
  a.gold = 1e9
  reject(books)
  a.gold = 25
  room.byId.get(a.id).profile.blocked.push(b.id)
  reject(books)
  assert.equal(send(b, 'open').listings.length, 0)
  room.byId.get(a.id).profile.blocked = []
  assert.equal(send(b, 'buy', books).complete, 'buy')
  assert.deepEqual([a.gold, b.gold, a.scrolls[0], b.scrolls[0]], [48, 2, 0, 2])
  assert.equal(room.byId.get(a.id).hero.gold, 25) // The active hero, not the dormant copy, received payment.
})

test('cancel returns the exact item, holds it privately when full, and allows one collection', () => {
  const { send, a, b, room } = setup()
  const weapon = send(a, 'list', staff).listings[0]
  const drink = send(a, 'list', potion).listings[0]
  assert.equal(send(a, 'cancel', weapon).complete, 'cancel')
  assert.equal(a.forged.weapon[7], 3)
  assert.deepEqual(a.weapons, [0, 1, 7])
  assert.ok(send(b, 'buy', weapon).message)
  a.potions = 5
  assert.equal(send(a, 'cancel', drink).listings[0].expires, 0)
  assert.deepEqual(send(b, 'open').listings, [])
  assert.ok(send(b, 'buy', drink).message)
  assert.ok(send(b, 'collect', drink).message)
  assert.ok(send(a, 'collect', drink).message)
  a.potions--
  assert.equal(send(a, 'collect', drink).complete, 'collect')
  assert.equal(a.potions, 5)
  a.potions--
  assert.ok(send(a, 'collect', drink).message)
  assert.equal(a.potions, 4)
  assert.equal(room.market.lots.length, 0)
})

test('expiry is enforced on the server even across downtime', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  const { send, a, b } = setup()
  const item = send(a, 'list', scroll).listings[0]
  assert.ok(send(a, 'collect', item).message)
  t.mock.timers.tick(7 * 86400_000)
  assert.ok(send(b, 'buy', item).message)
  assert.equal(send(b, 'open').listings.length, 0)
  assert.equal(send(a, 'collect', item).complete, 'collect')
  assert.equal(a.scrolls[0], 2)
})

test('failed checkpoints restore listings, rank, balances, active and offline inventory', () => {
  for (const fail of [
    () => false,
    () => {
      throw Error('disk full')
    },
  ]) {
    let save = fail
    const { send, a, b, world, room } = setup(() => save())
    const before = structuredClone(world)
    assert.ok(send(a, 'list', staff).message)
    assert.deepEqual(structuredClone(world), before)
    assert.equal(room.market, undefined)
    save = () => true
    const offer = send(a, 'list', staff).listings[0]
    const board = structuredClone(room.market)
    const listed = structuredClone(world)
    save = fail
    for (const [actor, action] of [
      [a, 'cancel'],
      [b, 'buy'],
    ]) {
      assert.ok(send(actor, action, offer).message)
      assert.deepEqual(structuredClone(world), listed)
      assert.deepEqual(room.market, board)
    }
    delete world.players[a.id]
    assert.ok(send(b, 'buy', offer).message)
    assert.equal(room.byId.get(a.id).hero.gold, 25)
    assert.deepEqual(room.market, board)
    assert.deepEqual(b.weapons, [0])
  }
})

test('direct trades cannot give away a weapon after it has moved into escrow', () => {
  const { room, send, a, b, last } = setup()
  const act = (p, action, extra) => {
    const { id, rev } = last[p.id].trade?.trade || {}
    trade(room, p.id, { action, rev, id, ...extra }, () => true)
  }
  act(a, 'invite', { target: b.id })
  act(b, 'accept')
  act(a, 'offer', { offer: { ...emptyOffer(), gear: [staff] } })
  act(a, 'confirm')
  assert.ok(last.Ash.trade.trade.ready[0])
  send(a, 'list', staff)
  assert.match(last.Ash.trade.message, /cancelled/)
  act(b, 'confirm')
  assert.deepEqual(a.weapons, [0, 1])
  assert.deepEqual(b.weapons, [0])
  assert.equal(room.market.lots.length, 1)
})

test('saved market rejects duplicate or malformed listings, orphan sellers and overflow', () => {
  const { room } = setup()
  const valid = (lots, sales = []) => validMarket({ lots, sales }, room.accounts)
  assert.ok(validMarket(undefined, room.accounts))
  assert.ok(valid([lot]))
  assert.ok(!validMarket(null, room.accounts))
  assert.ok(!valid([], { seller: 'Ash' }))
  for (const patch of [{ id: 'bad' }, { rank: 10 }, { seller: 'absent' }, { expires: -1 }])
    assert.ok(!valid([{ ...lot, ...patch }]))
  assert.ok(!valid([lot, lot]))
  assert.ok(!valid(Array.from({ length: 7 }, () => ({ ...lot, id: randomUUID() }))))
  assert.ok(!valid([], [{ ...lot, soldAt: -1 }]))
})

test('only six listings per seller, and the last three successful sales remain private', () => {
  const { send, a, b, c } = setup()
  a.scrolls[0] = 9
  b.gold = 100
  const each = { ...scroll, count: 1 }
  const offers = Array.from({ length: 6 }, () => send(a, 'list', each).listings[0])
  assert.ok(send(a, 'list', potion).message)
  assert.equal(a.potions, 3)
  for (const item of offers.slice(0, 4)) assert.equal(send(b, 'buy', item).complete, 'buy')
  assert.equal(send(a, 'open').sales.length, 3)
  assert.equal(send(c, 'open').sales.length, 0)
  assert.equal(send(b, 'open').sales.length, 0)
  assert.equal(send(a, 'list', potion).complete, 'list')
})

test(
  'realm sockets save escrow across host restart and pay an offline seller before confirming',
  { timeout: 15000 },
  async (t) => {
    const dataDir = mkdtempSync(pathJoin(tmpdir(), 'dark-dance-market-'))
    const password = randomUUID()
    let server, close
    async function launch() {
      server = createServer()
      const stop = attachRooms(server, { dataDir })
      close = () => {
        stop()
        server.close()
      }
      server.listen(0, '127.0.0.1')
      await once(server, 'listening')
    }
    t.after(() => {
      close?.()
      rmSync(dataDir, { recursive: true, force: true })
    })
    async function connect(name, action) {
      const host = '127.0.0.1:' + server.address().port
      const ws = new WebSocket('ws://' + host + '/party', { origin: 'http://' + host })
      await once(ws, 'open')
      const messages = createWebSocketStream(ws, { objectMode: true })[Symbol.asyncIterator]()
      let nonce
      async function receive(type) {
        while (true) {
          const { done, value } = await messages.next()
          assert.ok(!done)
          const packet = JSON.parse(value.toString())
          assert.notEqual(packet.type, 'error', packet.message)
          assert.doesNotMatch(value.toString(), /"(verifier|salt|password|hash)"/)
          if (packet.type === type) return packet
        }
      }
      async function exchange(action, data = {}) {
        ws.send(JSON.stringify({ type: 'market', nonce, action, ...data }))
        const packet = await receive('market')
        nonce = packet.nonce
        return packet
      }
      ws.send(JSON.stringify({ type: 'account', name, action, password, conduct: true }))
      return { ...(await receive('welcome')), exchange }
    }
    await launch()
    const a = await connect('Ash', 'register')
    await a.exchange('open')
    const listing = await a.exchange('list', potion)
    assert.equal(listing.complete, 'list')
    close()
    await launch()
    const b = await connect('Bram', 'register')
    const { listings } = await b.exchange('open')
    assert.equal(listings[0].id, listing.listings[0].id)
    assert.equal((await b.exchange('buy', listings[0])).complete, 'buy')
    const saved = partyStore(dataDir).realm()
    const records = [...saved.accounts.values()].map(({ hero }) => [hero.name, hero.gold, hero.potions])
    assert.deepEqual(records, [
      ['Ash', 32, 2],
      ['Bram', 18, 4],
    ])
    assert.equal(saved.market.lots.length, 0)
    const back = await connect('Ash', 'login')
    assert.equal(back.world.players[back.id].gold, 32)
    assert.equal((await back.exchange('open')).sales[0].price, potion.price)
  },
)
