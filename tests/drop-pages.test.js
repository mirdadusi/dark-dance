import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { deflateSync } from 'node:zlib'
import { join } from '../src/core/sim.js'
import { partyStore } from '../src/server/party-store.js'
import { PUBLIC_CODE } from '../src/server/citizens.js'
import { PAGE_THRESHOLD, PAGE_SCHEMA, dormantDrops, packDrops, unpackRoster } from '../src/server/drop-pages.js'

test('a growing public roster upgrades and shrinks without mixing dormant drops, balances or owners', t => {
  const dir = mkdtempSync(pathJoin(tmpdir(), 'velthrain-pages-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = pathJoin(dir, PUBLIC_CODE + '.dd-world.json')
  const store = partyStore(dir)
  const room = store.realm()
  const profile = {
    version: 1, salt: 'a'.repeat(32), verifier: 'b'.repeat(64), friends: [], requests: [], blocked: [],
  }
  const starter = join(room.world, 'p0000000000000000', 'Sable')
  delete room.world.players[starter.id]
  const key = i => String(i).padStart(64, '0')
  const make = i => {
    const id = 'p' + String(i).padStart(16, '0')
    const hero = { ...starter, name: 'Sable' + i, id }
    const drop = { id: 'drop' + i, name: 'Healing Potion', owner: id, slot: 'potion', tier: 0, x: 1, z: 2 }
    return { hero, profile, drops: [drop], cycle: room.world.cycle }
  }
  for (let i = 0; i < PAGE_THRESHOLD - 1; i++) room.accounts.set(key(i), make(i))
  const first = room.accounts.get(key(0))
  const bench = { hero: { ...first.hero, name: 'Frost' }, slot: 1, cycle: room.world.cycle,
    drops: [{ ...first.drops[0], id: 'drop500', x: 3 }] }
  Object.assign(first, { slot: 0, bench: [bench] })
  store.save(room)
  const upgraded = store.realm()
  const extra = key(PAGE_THRESHOLD - 1)
  upgraded.accounts.set(extra, make(PAGE_THRESHOLD - 1))
  store.save(upgraded)
  const raw = readFileSync(file, 'utf8')
  const { schema, roster } = JSON.parse(raw)
  assert.equal(schema, PAGE_SCHEMA)
  assert.equal(typeof roster[0].stored, 'string')
  assert.equal(typeof roster[0].bench[0].drops, 'string')
  for (const tamper of [
    data => { data.roster[0].stored = data.roster[1].stored },
    data => { data.roster[0].bench[0].drops = 'bogus' },
    data => { data.roster[0].stored = deflateSync(Buffer.alloc(32768)).toString('base64') },
    data => { data.snapshot.world.drops = first.drops },
    data => { data.schema = 2 },
  ]) {
    const broken = JSON.parse(raw)
    tamper(broken)
    writeFileSync(file, JSON.stringify(broken))
    assert.throws(() => store.realm(), /Invalid party checkpoint/)
  }
  writeFileSync(file, raw)
  const restored = store.realm()
  const current = restored.accounts.get(key(0))
  assert.deepEqual(current.drops, first.drops)
  assert.deepEqual(current.bench[0].drops, bench.drops)
  current.bench[0].hero.gold += 340
  current.drops = []
  store.save(restored)
  const after = store.realm()
  assert.equal(after.accounts.get(key(0)).bench[0].hero.gold, bench.hero.gold + 340)
  assert.deepEqual(after.accounts.get(key(0)).drops, [])
  after.accounts.delete(extra)
  store.save(after)
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).schema, 2)
  assert.deepEqual(store.realm().accounts.get(key(0)).bench[0].drops, bench.drops)
})

test('a restored page is reused only while its validated drops still match the compressed source', () => {
  const owner = 'p0000000000000001'
  const original = Array.from({ length: 10 }, (_, n) => ({
    id: 'item' + n, owner, slot: 'scroll', tier: 0, name: 'Passage', x: n, z: 2,
  }))
  const stored = deflateSync(JSON.stringify(original), { level: 0 }).toString('base64')
  const snapshot = { world: { drops: [] } }
  const sources = unpackRoster([{ hero: { id: owner }, stored }], snapshot)
  const restored = structuredClone(snapshot.world.drops)
  dormantDrops(restored, sources.get(owner))
  assert.equal(packDrops(restored), stored)
  const moved = structuredClone(restored)
  moved[0].x += 2
  dormantDrops(moved, sources.get(owner))
  const roundTrip = { world: { drops: [] } }
  unpackRoster([{ hero: { id: owner }, stored: packDrops(moved) }], roundTrip)
  assert.deepEqual(roundTrip.world.drops, moved)
})
