import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, rmdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { createWorld, join, saveWorld } from '../src/core/sim.js'
import { depart, partyStore } from '../src/server/party-store.js'
import { indexCitizens, PUBLIC_CODE } from '../src/server/citizens.js'
import { chooseCharacter } from '../src/server/characters.js'
import { deleteAccount } from '../src/server/account-deletion.js'
import { PAGE_THRESHOLD } from '../src/server/drop-pages.js'
import { market } from '../src/server/market.js'
import { pruneSafety } from '../src/server/moderation.js'

const key = n => String(n).padStart(64, '0')
const file = PUBLIC_CODE + '.dd-world.json'
function setup(t, count = PAGE_THRESHOLD) {
  const root = mkdtempSync(pathJoin(tmpdir(), 'velthrain-progress-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const store = partyStore(pathJoin(root, 'realm'))
  const full = partyStore(pathJoin(root, 'control'))
  const room = store.realm()
  room.members = new Set()
  const master = join(createWorld(), 'mage', 'Marra')
  for (let i = 0; i < count; ++i) {
    const id = 'p' + String(i).padStart(16, '0')
    const hero = { ...structuredClone(master), id, name: (i ? 'Hale' : 'Sarka') + i }
    const profile = {
      version: 1, salt: 'a'.repeat(32), verifier: 'b'.repeat(64), friends: [], requests: [], blocked: [],
    }
    const drop = { id: 'drop' + i, owner: id, x: 1, z: 2, name: 'Léčivý lektvar', slot: 'potion', tier: 0 }
    room.accounts.set(key(i), { profile, hero, drops: [drop], cycle: room.world.cycle })
  }
  const first = room.accounts.get(key(0))
  Object.assign(first, { slot: 0, bench: [
    { hero: { ...structuredClone(first.hero), name: 'Blaze' }, slot: 1, drops: [], cycle: first.cycle },
  ] })
  indexCitizens(room)
  const read = origin => {
    const data = JSON.parse(readFileSync(pathJoin(origin.directory, file)))
    delete data.savedAt
    return data
  }
  function compare() {
    store.saveProgress(room)
    full.save(room)
    assert.deepEqual(read(store), read(full))
    return read(store)
  }
  const save = target => { store.save(target); return true }
  return { store, room, first, compare, save, path: pathJoin(store.directory, file) }
}

test('room checkpoints encode the same encounter before yielding without deep-copying the map', async t => {
  const { room, store, save, path } = setup(t, 2)
  const { id } = chooseCharacter(room, key(0), { action: 'enter', slot: 0 }, 200, save)
  const w = room.world
  const bolt = { id: 'enemy', owner: w.enemies[0].id, hostile: true, x: 1, z: 2, vx: 3, vz: 4, life: 1, power: 5 }
  w.bolts.push(bolt, { ...bolt, id: 'player', owner: id, hostile: false }, { ...bolt, id: 'duel', duel: 1 })
  const before = structuredClone(w)
  // Reproduce the original detached projection independently of the store.
  const old = saveWorld({ ...w, players: {}, bolts: w.bolts.filter(b => b.hostile), drops: [] })
  old.world.drops.push(...w.drops, ...room.accounts.get(key(1)).drops)
  const expected = JSON.parse(JSON.stringify(old))
  const read = () => JSON.parse(readFileSync(path, 'utf8')).snapshot
  const spy = t.mock.method(globalThis, 'structuredClone')
  store.saveProgress(room)
  assert.deepEqual(read(), expected)
  const saving = store.schedule(room, { gameplayOnly: true })
  spy.mock.restore()
  assert.deepEqual(structuredClone(w), before)
  w.enemies[0].home.x += 8
  w.enemies[0].hp--
  w.drops[0].x += 5
  bolt.x += 10
  w.bolts.length = 0
  assert.equal(await saving, true)
  assert.deepEqual(read(), expected)
  const restored = store.realm()
  assert.deepEqual(restored.world.bolts.map(b => b.id), ['enemy'])
  assert.equal(restored.accounts.get(key(1)).drops.length, 1)
  assert.equal(spy.mock.calls.filter(call => call.arguments[0]?.enemies === w.enemies).length, 0)
})

test('solo saves remain independent of live enemies, heroes, shots and ground loot', () => {
  const w = createWorld()
  const mage = join(w, 'me', 'Marra')
  w.bolts.push({ id: 'player', owner: mage.id }, { id: 'duel', owner: mage.id, duel: 1 })
  w.drops.push({ id: 'gem', owner: mage.id, x: 1 })
  const snapshot = saveWorld(w)
  const expected = structuredClone(snapshot)
  mage.gold++
  w.enemies[0].home.z++
  w.drops[0].x++
  w.bolts[0].id = 'changed'
  assert.equal(snapshot.version, 2)
  assert.deepEqual(snapshot.world.bolts.map(b => b.id), ['player'])
  assert.deepEqual(snapshot, expected)
})

test('progress saves match full saves across login, delayed departure, slot switch, cycle and deletion', t => {
  const { room, store, first, compare, save, path } = setup(t)
  assert.equal(compare().schema, 3)
  compare()
  const hash = key(0)
  const { id } = chooseCharacter(room, hash, { action: 'enter', slot: 0 }, 200, save)
  const hero = room.world.players[id]
  hero.gold += 80
  room.world.drops = []
  assert.equal(compare().roster[0].hero.gold, hero.gold)
  depart(room, id, hash)
  assert.equal(compare().roster[0].stored, undefined)
  assert.equal(store.realm().accounts.get(hash).hero.gold, hero.gold)
  assert.equal(chooseCharacter(room, hash, { action: 'enter', slot: 1 }, 200, save).id, id)
  assert.equal(compare().roster[0].hero.name, 'Blaze')
  depart(room, id, hash)
  assert.equal(compare().roster[0].bench[0].hero.gold, first.hero.gold)
  room.world.cycle++
  assert.equal(compare().roster[1].stored, undefined)
  assert.equal(deleteAccount(room, key(3), save), true)
  assert.equal(compare().schema, 2)
  assert.equal(store.realm().accounts.has(key(3)), false)
  if (process.platform !== 'win32') assert.equal(statSync(path).mode & 0o777, 0o600)
})

test('in-place offline edits, failed transactions and cancelled frames cannot poison later rewards', async t => {
  const { room, store, first, compare, save, path } = setup(t)
  first.profile.mutedUntil = 1
  compare()
  const previous = readFileSync(path)
  mkdirSync(path + '.tmp')
  first.hero.gold += 100
  first.bench[0].hero.gold += 88
  assert.ok(pruneSafety(room))
  assert.throws(() => save({ ...room }))
  first.hero.gold -= 100
  first.bench[0].hero.gold -= 88
  assert.deepEqual(readFileSync(path), previous)
  rmdirSync(path + '.tmp')
  assert.equal(compare().roster[0].profile.mutedUntil, undefined)
  first.hero.gold += 12
  first.bench[0].hero.gold += 34
  first.profile.friends.push(room.accounts.get(key(4)).hero.id)
  save({ ...room })
  compare()
  const stale = store.schedule(room)
  const waiting = store.schedule(room)
  const active = chooseCharacter(room, key(1), { action: 'enter', slot: 0 }, 200, save)
  room.world.players[active.id].gold = 333
  const won = compare()
  assert.deepEqual(await Promise.all([stale, waiting]), [false, false])
  assert.equal(won.roster[1].hero.gold, 333)
  const loaded = store.realm()
  assert.equal(loaded.accounts.get(key(0)).bench[0].hero.gold, first.bench[0].hero.gold)
  assert.equal(loaded.accounts.get(key(1)).hero.gold, 333)
})

test('a later reward can reuse an offline row but full writes always observe live account edits', t => {
  const { room, store, first } = setup(t)
  let encoded = 0
  Object.defineProperty(first.hero, 'toJSON', { value() { encoded++; return { ...this } } })
  store.saveProgress(room)
  store.saveProgress(room)
  assert.equal(encoded, 1)
  first.hero.gold++
  store.save(room)
  assert.equal(encoded, 2)
  assert.equal(store.realm().accounts.get(key(0)).hero.gold, first.hero.gold)
})

test('a failed sale and retry pay a benched seller exactly once across a cached reward', t => {
  const { room, store, compare, save, path } = setup(t)
  function enter(hash) {
    const { id } = chooseCharacter(room, hash, { action: 'enter', slot: 0 }, 200, save)
    const peer = { id, room, ws: { readyState: 1, bufferedAmount: 0, send(raw) { peer.reply = JSON.parse(raw) } } }
    room.members.add(peer)
    return peer
  }
  function send(peer, action, values) {
    market(room, peer.id, { action, nonce: peer.marketNonce, ...values }, save)
    return peer.reply
  }
  const seller = enter(key(0)), buyer = enter(key(1))
  send(seller, 'open')
  const listing = send(seller, 'list', { slot: 'potion', tier: 0, count: 1, rank: 0, price: 7 })
  assert.equal(listing.complete, 'list')
  const [offer] = send(buyer, 'open').listings
  room.members.delete(seller)
  depart(room, seller.id, key(0))
  assert.equal(chooseCharacter(room, key(0), { action: 'enter', slot: 1 }, 200, save).id, seller.id)
  depart(room, seller.id, key(0))
  compare()
  mkdirSync(path + '.tmp')
  assert.match(send(buyer, 'buy', offer).message, /Could not save/)
  rmdirSync(path + '.tmp')
  room.world.players[buyer.id].gold += 5
  assert.equal(compare().roster[0].bench[0].hero.gold, 25)
  assert.equal(send(buyer, 'buy', offer).complete, 'buy')
  room.world.players[buyer.id].gold += 2
  compare()
  const restored = store.realm()
  const merchant = restored.accounts.get(key(0))
  assert.equal(merchant.hero.gold, 25)
  assert.equal(merchant.bench[0].hero.gold, 32)
  assert.equal(restored.accounts.get(key(1)).hero.gold, 25)
  assert.equal(restored.market.sales.length, 1)
  assert.equal(restored.market.lots.length, 0)
})

test('in-flight background capture isolates live drops and a queued reward supersedes publication', async t => {
  const { store, room, compare, save } = setup(t)
  const { id } = chooseCharacter(room, key(0), { action: 'enter', slot: 0 }, 200, save)
  const drop = room.world.drops[0]
  assert.equal(drop.owner, id)
  const before = drop.x
  const saving = store.schedule(room, { gameplayOnly: true })
  drop.x += 5
  room.world.drops.length = 0
  assert.ok(await saving)
  assert.equal(store.realm().accounts.get(key(0)).drops[0].x, before)
  const stale = store.schedule(room, { gameplayOnly: true })
  room.world.players[id].gold += 5
  compare()
  assert.equal(await stale, false)
  assert.deepEqual(store.realm().accounts.get(key(0)).drops, [])
})

test('async gameplay captures a paged roster before returning and respects an offline transaction', async t => {
  const { store, room, first, path, save } = setup(t)
  const { id } = chooseCharacter(room, key(0), { action: 'enter', slot: 0 }, 200, save)
  const current = room.world.players[id]
  current.gold = 432
  const dormant = room.accounts.get(key(2))
  const initial = dormant.hero.gold
  const pending = store.commitProgress(room)
  current.gold = 543
  assert.equal(await pending, true)
  const restored = store.realm()
  assert.equal(restored.accounts.get(key(0)).hero.gold, 432)
  assert.equal(restored.accounts.get(key(0)).bench[0].hero.name, first.bench[0].hero.name)
  assert.equal(restored.accounts.get(key(2)).hero.gold, initial)
  dormant.hero.gold += 75
  save({ ...room })
  const expected = JSON.parse(readFileSync(path))
  assert.equal(await store.commitProgress(room), true)
  const actual = JSON.parse(readFileSync(path))
  assert.deepEqual({ ...actual, savedAt: 0 }, { ...expected, savedAt: 0 })
  assert.equal(store.realm().accounts.get(key(2)).hero.gold, initial + 75)
})
