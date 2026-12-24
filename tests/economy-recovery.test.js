import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { WebSocket, createWebSocketStream } from 'ws'
import { emptyOffer } from '../src/core/barter.js'
import { villagers } from '../src/core/quests.js'
import { admitCitizens, indexCitizens, MAX_ACCOUNTS } from '../src/server/citizens.js'
import { CHARACTER_LIMIT } from '../src/server/characters.js'
import { PAGE_THRESHOLD } from '../src/server/drop-pages.js'
import { partyStore } from '../src/server/party-store.js'

const staff = { slot: 'weapon', tier: 7, rank: 3 }
const key = (n, size = 64) => n.toString(16).padStart(size, '0')
const offline = process.env.VELTHRAIN_ECONOMY_LIMIT === '1' ? MAX_ACCOUNTS - 2 : PAGE_THRESHOLD

// Two real logins plus a full page of offline accounts. The seller last
// played slot zero but the listed staff belongs to slot one.
async function seed(t) {
  const dir = mkdtempSync(join(tmpdir(), 'velthrain-economy-'))
  const hosts = []
  t.after(async () => {
    for (const stop of hosts) await stop()
    rmSync(dir, { recursive: true, force: true })
  })
  const store = partyStore(dir)
  const room = store.realm()
  room.members = new Set()
  indexCitizens(room)
  const register = admitCitizens()
  const accounts = []
  for (const name of ['Adra', 'Bryn']) {
    const login = { name, password: randomUUID() }
    const peer = { ip: '192.0.2.1', ws: { readyState: 1 } }
    const { hash, id } = await register(room, peer, { ...login, action: 'register', conduct: true }, () => true)
    const { x, z } = villagers[0]
    Object.assign(room.world.players[id], { x, z, quests: [8, 0, 0, 0] })
    accounts.push({ hash, id, login })
  }
  const master = room.world.players[accounts[0].id]
  for (let n = 0; n < offline; n++) {
    const id = 'p' + key(n, 16)
    const profile = { version: 1, salt: key(n, 32), verifier: key(n), friends: [], requests: [], blocked: [] }
    const [active, ...bench] = Array.from({ length: CHARACTER_LIMIT }, (_, slot) => {
      const hero = { ...structuredClone(master), id, name: 'Keeper' + n + '_' + slot, gold: 500 + n + slot }
      return { hero, slot, cycle: room.world.cycle, drops: [] }
    })
    room.accounts.set(key(n), { ...active, bench, profile })
  }
  const lot = {
    ...staff, id: randomUUID(), seller: room.accounts.get(key(0)).hero.id,
    sellerSlot: 1, count: 1, price: 18, expires: Date.now() + 86400_000,
  }
  room.market = { lots: [lot], sales: [] }
  store.save(room)
  return {
    accounts, lot,
    start: () => boot(t, dir, hosts),
    check: expected => assertBalances(dir, accounts, lot, expected),
  }
}

async function boot(t, dir, hosts) {
  const child = fork(new URL('./fixtures/economy-host.mjs', import.meta.url), [dir], {
    execArgv: [], stdio: ['ignore', 'ignore', 'pipe', 'ipc'],
  })
  const exited = once(child, 'exit')
  let errors = ''
  child.stderr.on('data', chunk => { errors += chunk })
  hosts.push(async () => {
    if (child.exitCode == null && child.signalCode == null) child.kill('SIGKILL')
    await exited
  })
  const [port] = await once(child, 'message', { signal: t.signal })
  const host = '127.0.0.1:' + port
  return {
    async arm(fault) {
      const ack = once(child, 'message', { signal: t.signal })
      child.send(fault)
      assert.equal((await ack)[0], fault)
    },
    async crashed() {
      assert.deepEqual(await exited, [null, 'SIGKILL'], errors)
    },
    async connect({ login, id }) {
      const ws = new WebSocket('ws://' + host + '/party', { origin: 'http://' + host, perMessageDeflate: false })
      t.after(() => ws.terminate())
      await once(ws, 'open', { signal: t.signal })
      const stream = createWebSocketStream(ws, { objectMode: true })[Symbol.asyncIterator]()
      const send = packet => ws.send(JSON.stringify(packet))
      async function take(type, match = () => true) {
        for (;;) {
          const { value, done } = await stream.next()
          assert.ok(!done, errors)
          const m = JSON.parse(value)
          assert.notEqual(m.type, 'error', m.message)
          if (m.type === type && match(m)) return m
        }
      }
      send({ type: 'account', action: 'login', ...login })
      const welcome = await take('welcome')
      assert.equal(welcome.id, id)
      return { id, send, take, hero: welcome.world.players[id] }
    },
  }
}

function assertBalances(dir, accounts, lot, { winner = -1, rewarded, traded, relisted } = {}) {
  const { market, accounts: saved } = partyStore(dir).realm()
  const sold = winner >= 0
  assert.equal(saved.size, offline + accounts.length)
  if (relisted) {
    assert.equal(market.lots.length, 1)
    const [{ id, expires, ...listing }] = market.lots
    assert.notEqual(id, lot.id)
    assert.deepEqual(listing, { ...staff, seller: accounts[winner].id, sellerSlot: 0, count: 1, price: 12 })
  } else assert.deepEqual(market.lots, sold ? [] : [lot])
  assert.equal(market.sales.length, Number(sold))
  if (sold) {
    const { id, expires, ...receipt } = lot
    const { soldAt, ...sale } = market.sales[0]
    assert.ok(soldAt > 0)
    assert.deepEqual(sale, receipt)
  }
  for (let n = 0; n < offline; n++) {
    const entry = saved.get(key(n))
    assert.equal(entry.bench.length, CHARACTER_LIMIT - 1)
    for (const { hero, slot } of [entry, ...entry.bench]) {
      const payout = sold && n === 0 && slot === 1 ? lot.price : 0
      assert.equal(hero.gold, 500 + n + slot + payout, hero.name)
      assert.deepEqual(hero.weapons, [0])
    }
  }
  for (const [i, { hash, id }] of accounts.entries()) {
    const { hero } = saved.get(hash)
    const won = i === winner
    const netTrade = traded ? (won ? 4 : -4) : 0
    const holdsStaff = sold && !relisted && (traded ? !won : won)
    assert.equal(hero.id, id)
    assert.equal(hero.gold, 25 - (won ? lot.price : 0) + netTrade + (rewarded && won ? 70 : 0))
    assert.equal(hero.quests[0], rewarded && won ? -1 : 8)
    assert.deepEqual(hero.weapons, [0, ...(rewarded && won ? [6] : []), ...(holdsStaff ? [7] : [])])
    assert.equal(hero.forged.weapon[7], holdsStaff ? staff.rank : 0)
  }
}

async function buyRequest(peer, lot) {
  peer.send({ type: 'market', action: 'open' })
  const { nonce, listings } = await peer.take('market')
  assert.equal(listings[0].id, lot.id)
  return { type: 'market', action: 'buy', id: lot.id, price: lot.price, nonce }
}

async function proposeTrade(seller, buyer, reverse = false) {
  const [first, second] = reverse ? [buyer, seller] : [seller, buyer]
  let session
  async function exchange(peer, action, values) {
    peer.send({ type: 'trade', action, id: session?.id, rev: session?.rev, ...values })
    const [a, b] = await Promise.all([seller.take('trade'), buyer.take('trade')])
    assert.ok(a.trade, a.message)
    assert.equal(a.trade.id, b.trade?.id)
    assert.equal(a.trade.rev, b.trade.rev)
    session = a.trade
  }
  await exchange(first, 'invite', { target: second.id })
  await exchange(second, 'accept')
  await exchange(seller, 'offer', { offer: { ...emptyOffer(), gear: [staff] } })
  await exchange(buyer, 'offer', { offer: { ...emptyOffer(), gold: 4 } })
  await exchange(seller, 'confirm')
  return { type: 'trade', action: 'confirm', id: session.id, rev: session.rev }
}

for (const boundary of ['before', 'after']) {
  test('Interrupting a sale ' + boundary + ' publication restores exactly one owner of the staff',
    { timeout: 15_000 }, async t => {
      const { start, accounts, lot, check } = await seed(t)
      const host = await start()
      const buyer = await host.connect(accounts[0])
      const request = await buyRequest(buyer, lot)
      await host.arm(boundary)
      buyer.send(request)
      await host.crashed()
      check({ winner: boundary === 'before' ? -1 : 0 })

      const restored = await start()
      const peer = await restored.connect(accounts[0])
      peer.send({ type: 'market', action: 'open' })
      const { nonce, listings } = await peer.take('market')
      assert.equal(listings.length, Number(boundary === 'before'))
      peer.send(request)
      assert.match((await peer.take('market')).message, /out of date/)
      peer.send({ ...request, nonce })
      const next = await peer.take('market')
      if (boundary === 'before') assert.equal(next.complete, 'buy')
      else assert.match(next.message, /no longer available/)
      check({ winner: 0 })
    })
}

test('A direct trade and a market posting cannot both consume the same forged weapon',
  { timeout: 15_000 }, async t => {
    const { start, accounts, lot, check } = await seed(t)
    const host = await start()
    const [seller, buyer] = await Promise.all(accounts.map(host.connect))
    seller.send(await buyRequest(seller, lot))
    const purchase = await seller.take('market')
    assert.equal(purchase.complete, 'buy')
    const confirm = await proposeTrade(seller, buyer)
    buyer.send(confirm)
    seller.send({ type: 'market', action: 'list', nonce: purchase.nonce, ...staff, count: 1, price: 12 })
    const trade = await seller.take('trade')
    const market = await seller.take('market')
    const relisted = market.complete === 'list'
    assert.equal(trade.complete, !relisted)
    if (relisted) assert.match(trade.message, /cancelled/)
    else assert.match(market.message, /supplies/)
    check({ winner: 0, traded: trade.complete, relisted })
  })

test('A contested sale pays one offline slot and a failed trade leaves both inventories recoverable',
  { timeout: 25_000 }, async t => {
    const { start, accounts, lot, check } = await seed(t)
    const host = await start()
    const buyers = await Promise.all(accounts.map(host.connect))
    const requests = await Promise.all(buyers.map(peer => buyRequest(peer, lot)))
    await host.arm('ENOSPC')
    buyers[0].send(requests[0])
    const failed = await buyers[0].take('market')
    assert.match(failed.message, /Could not save/)
    assert.equal(failed.nonce, requests[0].nonce)
    check()

    // Neither buyer waits for the other's response. Ignore board refreshes.
    buyers.forEach((peer, i) => peer.send(requests[i]))
    const results = await Promise.all(buyers.map(peer => peer.take('market', m => m.message)))
    assert.equal(results.filter(m => m.complete === 'buy').length, 1)
    const winner = results.findIndex(m => m.complete === 'buy')
    assert.match(results[1 - winner].message, /no longer available/)
    check({ winner })
    const seller = buyers[winner], buyer = buyers[1 - winner]
    seller.send({ type: 'input', action: 'quest:0' })
    await seller.take('state', m => m.events.some(e => e.id === seller.id && e.type === 'quest'))
    check({ winner, rewarded: true })

    const agreement = await proposeTrade(seller, buyer)
    await host.arm('ENOSPC')
    buyer.send(agreement)
    for (const peer of buyers) assert.match((await peer.take('trade')).message, /Could not save/)
    check({ winner, rewarded: true })

    // The failed session is closed. Make a fresh agreement, then interrupt
    // the host between durable settlement and sending the confirmation.
    const retry = await proposeTrade(seller, buyer, true)
    assert.notEqual(retry.id, agreement.id)
    await host.arm('after')
    buyer.send(retry)
    await host.crashed()
    check({ winner, rewarded: true, traded: true })

    const restarted = await start()
    const peers = await Promise.all(accounts.map(restarted.connect))
    peers[winner].send(requests[winner])
    assert.match((await peers[winner].take('market')).message, /Reopen/)
    peers[1 - winner].send(retry)
    assert.match((await peers[1 - winner].take('trade')).message, /no longer available/)
    peers[winner].send({ type: 'input', action: 'quest:0' })
    const frame = await peers[winner].take('state', m => m.events.some(e => e.type === 'notice'))
    assert.equal(frame.hero.gold, 81)
    assert.equal(peers[1 - winner].hero.gold, 21)
    check({ winner, rewarded: true, traded: true })
  })
