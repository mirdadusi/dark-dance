import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs, { mkdirSync, mkdtempSync, readdirSync, rmdirSync, rmSync, statSync } from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deleteAccount } from '../src/server/account-deletion.js'
import { indexCitizens } from '../src/server/citizens.js'
import { market } from '../src/server/market.js'
import { commitClan, depart, enterParty, partyStore } from '../src/server/party-store.js'

function setup(t, shared = false) {
  const dir = mkdtempSync(join(tmpdir(), 'velthrain-checkpoints-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = partyStore(dir)
  const room = shared ? store.realm() : store.create()
  const { id, hash } = enterParty(room, { name: 'Fenn' })
  if (shared) {
    room.accounts.get(hash).profile = {
      version: 1, salt: 'a'.repeat(32), verifier: 'b'.repeat(64), friends: [], requests: [], blocked: [],
    }
    room.members = new Set()
    indexCitizens(room)
  }
  const hero = room.world.players[id]
  const file = join(dir, room.code + '.dd-world.json')
  const restore = () => shared ? partyStore(dir).realm() : partyStore(dir).read(room.code)
  const balance = () => restore().accounts.get(hash).hero.gold
  store.save(room)
  return { dir, store, room, hero, hash, file, restore, balance }
}

test('a failed file flush closes its descriptor, keeps the last save and allows a clean retry', t => {
  const { store, room, hero, balance, file } = setup(t, true)
  const before = balance()
  hero.gold++
  const failed = {}
  let descriptor
  const flush = t.mock.method(fs, 'fsyncSync', fd => {
    descriptor = fd
    throw Error('simulated flush failure')
  })
  syncBuiltinESMExports()
  try {
    assert.throws(() => store.saveProgress(room, failed), /simulated flush failure/)
  } finally {
    flush.mock.restore()
    syncBuiltinESMExports()
  }
  assert.throws(() => fs.fstatSync(descriptor), { code: 'EBADF' })
  assert.equal(balance(), before)
  assert.ok(failed.written >= failed.captured)
  assert.equal(failed.flushed, undefined)
  const retried = {}
  store.saveProgress(room, retried)
  assert.ok(retried.flushed >= retried.written)
  assert.equal(retried.bytes, statSync(file).size)
  assert.equal(balance(), before + 1)
  assert.equal(fs.existsSync(file + '.tmp'), false)
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o777, 0o600)
})

test('a live frame is stable while saving and repeated requests coalesce to the latest tick', async t => {
  const { store, room, hero, file, balance } = setup(t)
  hero.gold = 101
  const first = store.schedule(room)
  hero.gold = 202
  const waiting = store.schedule(room)
  hero.gold = 303
  assert.equal(store.schedule(room), waiting)
  assert.equal(await first, true)
  assert.equal(balance(), 101)
  assert.equal(await waiting, true)
  assert.equal(balance(), 303)
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o777, 0o600)
})

test('shutdown or the final departure supersedes all older saves and preserves the latest state', async t => {
  const { store, room, hero, hash, dir, balance } = setup(t)
  const a = store.schedule(room)
  const b = store.schedule(room)
  hero.gold = 550
  depart(room, hero.id, hash)
  store.save(room)
  assert.equal(balance(), 550)
  assert.deepEqual(await Promise.all([a, b]), [false, false])
  assert.equal(balance(), 550)
  assert.deepEqual(readdirSync(dir), [room.code + '.dd-world.json'])
})

test('a failed transaction supersedes the older frame, rolls back, and can retry', async t => {
  const { store, room, hero, file, restore } = setup(t)
  const prior = store.schedule(room)
  const create = { action: 'create', name: 'Gold', color: '#b5c3cc' }
  const commit = target => { store.save(target); return true }
  mkdirSync(file + '.tmp')
  assert.match(commitClan(room, hero.id, create, commit), /Could not save/)
  assert.equal(hero.clan, null)
  assert.equal(await prior, false)
  assert.deepEqual(restore().world.clans, {})
  rmdirSync(file + '.tmp')
  assert.equal(commitClan(room, hero.id, create, commit), 'Joined Gold.')
  assert.deepEqual(restore().world.clans, room.world.clans)
})

test('deleting the last account through a staged room cannot be undone by stale work', async t => {
  const { store, room, hash, restore } = setup(t, true)
  const a = store.schedule(room)
  const b = store.schedule(room)
  assert.equal(deleteAccount(room, hash, target => { store.save(target); return true }), true)
  assert.deepEqual(await Promise.all([a, b]), [false, false])
  assert.equal(restore().accounts.size, 0)
})

test('oversized UTF-8 data fails without changing disk, blocking another room or leaving a partial save', async t => {
  const { store, room, hero, hash, dir, balance } = setup(t)
  const previous = balance()
  const other = store.create()
  const { hash: key } = enterParty(other, { name: 'Reed' })
  room.accounts.get(hash).profile = { field: 'á'.repeat(600000) }
  hero.gold = 657
  const tooLarge = store.schedule(room)
  const otherSave = store.schedule(other)
  await assert.rejects(tooLarge, { code: 'CHECKPOINT_TOO_LARGE' })
  assert.throws(() => store.save(room), { code: 'CHECKPOINT_TOO_LARGE' })
  assert.equal(balance(), previous)
  assert.equal(await otherSave, true)
  assert.equal(store.read(other.code).accounts.get(key).hero.name, 'Reed')
  delete room.accounts.get(hash).profile
  assert.equal(await store.schedule(room), true)
  assert.equal(balance(), 657)
  assert.equal(readdirSync(dir).length, 2)
})

test('a fast restart can stage a fresh save while the previous writer cancels in-flight I/O', async t => {
  const { dir, store, room, hash, hero, balance } = setup(t)
  const prior = store.schedule(room)
  hero.gold = 111
  store.save(room)
  const restarted = partyStore(dir)
  const next = restarted.read(room.code)
  assert.equal(next.accounts.get(hash).hero.gold, 111)
  next.accounts.get(hash).hero.gold = 222
  const fresh = restarted.schedule(next)
  assert.deepEqual(await Promise.all([prior, fresh]), [false, true])
  assert.equal(balance(), 222)
  assert.deepEqual(readdirSync(dir), [room.code + '.dd-world.json'])
})

test('market sale during a save pays the offline seller once, including a retry after failure', async t => {
  const { room, store, hash, hero, file, restore } = setup(t, true)
  const buyer = enterParty(room, { name: 'Wren' })
  room.accounts.get(buyer.hash).profile = structuredClone(room.accounts.get(hash).profile)
  indexCitizens(room)
  const latest = new Map()
  function client(id) {
    const ws = {
      readyState: 1, bufferedAmount: 0,
      send: text => latest.set(id, JSON.parse(text)),
    }
    const peer = { room, id, ws }
    room.members.add(peer)
    return peer
  }
  function send(peer, action, data = {}) {
    market(room, peer.id, { action, nonce: peer.marketNonce, ...data }, target => {
      store.save(target)
      return true
    })
    return latest.get(peer.id)
  }
  const owner = client(hero.id), customer = client(buyer.id)
  send(owner, 'open')
  const listing = send(owner, 'list', { slot: 'potion', tier: 0, count: 1, rank: 0, price: 7 })
  assert.equal(listing.complete, 'list')
  const [offer] = send(customer, 'open').listings
  room.members.delete(owner)
  depart(room, hero.id, hash)

  const before = store.schedule(room)
  mkdirSync(file + '.tmp')
  assert.match(send(customer, 'buy', offer).message, /Could not save/)
  assert.equal(await before, false)
  assert.equal(restore().market.lots.length, 1)
  assert.equal(room.accounts.get(hash).hero.gold, 25)
  rmdirSync(file + '.tmp')
  const stale = store.schedule(room)
  const queued = store.schedule(room)
  const nonce = customer.marketNonce
  assert.equal(send(customer, 'buy', offer).complete, 'buy')
  assert.match(send(customer, 'buy', { ...offer, nonce }).message, /out of date/)
  assert.deepEqual(await Promise.all([stale, queued]), [false, false])
  const committed = restore()
  assert.equal(committed.market.sales.length, 1)
  assert.equal(committed.market.lots.length, 0)
  assert.equal(committed.accounts.get(hash).hero.gold, 32)
  assert.equal(committed.accounts.get(buyer.hash).hero.gold, 18)
  assert.equal(committed.accounts.get(hash).hero.potions, 2)
  assert.equal(committed.accounts.get(buyer.hash).hero.potions, 4)
})
