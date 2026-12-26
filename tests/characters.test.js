import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs'
import { join as pathJoin } from 'node:path'
import { tmpdir } from 'node:os'
import { advanceTime, join, step } from '../src/core/sim.js'
import { persistArena } from '../src/core/arena.js'
import { deleteAccount } from '../src/server/account-deletion.js'
import { reeds } from '../src/expeditions/selka/selka-plan.js'
import { characterList, chooseCharacter } from '../src/server/characters.js'
import { indexCitizens, PUBLIC_CODE } from '../src/server/citizens.js'
import { depart, partyStore } from '../src/server/party-store.js'

const hash = '9'.repeat(64)
const id = 'p' + '1'.repeat(16)
const create = (name) => ({ action: 'create', name })
const select = (slot) => ({ action: 'enter', slot })
function fixture(t) {
  const dir = mkdtempSync(pathJoin(tmpdir(), 'velthrain-roster-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = partyStore(dir)
  const seed = store.realm()
  const profile = {
    version: 1,
    salt: 'b'.repeat(32),
    verifier: 'a'.repeat(64),
    friends: [],
    requests: [],
    blocked: [],
  }
  const hero = join(seed.world, id, 'Sable', { level: 17, gold: 343, xp: 24, darkElf: true, weapons: [0, 1] })
  hero.markUntil = seed.world.time + 80
  hero.leap = seed.world.time
  seed.world.drops.push({
    id: 'drop0',
    owner: id,
    name: 'Healing Potion',
    slot: 'potion',
    tier: 0,
    x: 3,
    z: 2,
  })
  seed.accounts.set(hash, { hero, profile, drops: [], cycle: seed.world.cycle })
  store.save(seed)
  function read() {
    const room = store.realm()
    room.members = new Set()
    indexCitizens(room)
    return room
  }
  function save(room) {
    store.save(room)
    return true
  }
  const file = pathJoin(dir, PUBLIC_CODE + '.dd-world.json')
  return {
    read,
    save,
    file,
    choose: (room, data, checkpoint = save) => chooseCharacter(room, hash, data, 200, checkpoint),
  }
}

test('legacy saves become slot zero without losing progression or drops. Every slot survives restart', (t) => {
  const { read, choose, save, file } = fixture(t)
  const legacy = JSON.parse(readFileSync(file, 'utf8'))
  assert.equal(legacy.schema, 1)
  const original = legacy.roster[0]
  assert.equal('slot' in original || 'bench' in original, false)
  const room = read()
  const mark = room.byId.get(id).hero.markUntil
  for (const name of ['Flint', 'Ember', 'Rook']) {
    assert.equal(choose(room, create(name)).id, id)
    const p = room.world.players[id]
    assert.equal(p.markUntil, mark)
    assert.equal(p.leap, null)
    assert.deepEqual(room.world.drops, [])
    assert.deepEqual([p.gold, p.level, p.xp, p.weapons], [25, 1, 0, [0]])
    depart(room, id, hash)
  }
  assert.match(choose(room, create('Fifth')).retry, /in use/)
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).schema, 2)
  const resumed = read()
  const list = characterList(resumed.byId.get(id))
  assert.equal(list.active, 3)
  assert.equal(list.accountName, 'Sable')
  assert.deepEqual(
    list.characters.map((m) => m.name),
    ['Sable', 'Flint', 'Ember', 'Rook'],
  )
  assert.deepEqual([...resumed.byName.values()], [hash, hash, hash, hash])
  assert.equal(choose(resumed, select(0)).id, id)
  const p = resumed.world.players[id]
  assert.deepEqual([p.level, p.gold, p.xp, p.weapons, p.darkElf, p.leap], [17, 343, 24, [0, 1], true, null])
  assert.equal(resumed.world.drops[0].id, 'drop0')
  depart(resumed, id, hash)
  save(resumed)
  const again = read()
  assert.equal(choose(again, select(2)).id, id)
  assert.equal(again.world.players[id].name, 'Ember')
  assert.deepEqual(again.world.drops, [])
})

test('A defender’s credit follows the same character slot through a restart, never the shared account ID', t => {
  const { read, choose, save } = fixture(t)
  const room = read()
  assert.equal(choose(room, select(0)).id, id)
  const w = room.world
  advanceTime(w, 172)
  const e = w.enemies.find(enemy => enemy.raid)
  Object.assign(w.players[id], { x: e.x - 3, z: e.z })
  step(w, { [id]: { cast: 2 } })
  const run = w.players[id].vigilRun
  assert.ok(run)
  depart(room, id, hash)
  assert.equal(choose(room, { ...create('Flint'), vigilRun: run }).id, id)
  assert.equal(room.world.players[id].vigilRun, 0)
  depart(room, id, hash)
  save(room)
  const back = read()
  assert.equal(choose(back, select(0)).id, id)
  assert.equal(back.world.players[id].vigilRun, run)
})

test('failed saves, suspensions, invalid slots and locked siege rosters cannot publish a switch', (t) => {
  const { read, choose } = fixture(t)
  const room = read()
  const before = structuredClone(room)
  assert.match(choose(room, create('Flint'), () => false).retry, /save/)
  assert.deepEqual(structuredClone(room), before)
  assert.equal(room.byName.has('flint'), false)
  choose(room, create('Flint'))
  depart(room, id, hash)
  const account = room.byId.get(id)
  room.world.war = { roster: [id] }
  assert.match(choose(room, select(0)).retry, /siege/)
  assert.match(choose(room, create('Ember')).retry, /siege/)
  room.world.war = null
  for (const slot of [null, undefined, -1, 2, 1.5, '0', {}, [0]]) assert.ok(choose(room, select(slot)).retry)
  const hero = account.bench[0].hero
  hero.x = reeds[0].x
  hero.z = reeds[0].z
  const times = [...room.world.selka.renew]
  const failed = choose(room, select(0), (staged) => {
    assert.ok(staged.world.selka.renew[0] > staged.world.time)
    return false
  })
  assert.ok(failed.retry)
  assert.deepEqual(room.world.selka.renew, times)
  assert.equal(room.byId.get(id), account)
  assert.equal(room.world.players[id], undefined)
  assert.deepEqual(room.world.drops, [])
  account.profile.suspendedUntil = Date.now() + 60_000
  assert.ok(choose(room, select(1)).error)
})

test('malformed bench entries and orphaned escrow never become accessible on restart', (t) => {
  const { read, choose, file } = fixture(t)
  choose(read(), create('Flint'))
  const saved = readFileSync(file, 'utf8')
  for (const damage of [
    (data) => {
      data.schema = 1
    },
    (_, entry) => {
      entry.slot = 0
    },
    (_, entry) => {
      entry.hero.id = 'p' + '2'.repeat(16)
    },
    (_, entry) => {
      entry.bench[0].hero.name = 'FLINT'
    },
    (_, entry) => {
      entry.bench[0].drops[0].owner = 'someoneElse'
    },
    (_, entry) => {
      entry.bench[0].drops[0].slot = 'unknown'
    },
    (_, entry) => {
      entry.bench[0].slot = 5
    },
    (data) => {
      data.market = {
        lots: [],
        sales: [
          { seller: id, sellerSlot: 3, slot: 'potion', tier: 0, rank: 0, count: 1, price: 7, soldAt: 0 },
        ],
      }
    },
  ]) {
    const data = JSON.parse(saved)
    damage(data, data.roster[0])
    writeFileSync(file, JSON.stringify(data))
    assert.throws(read, /Invalid party checkpoint/)
  }
})

test('deleting a multi-character account removes dormant crown credits and preserves other duels', (t) => {
  const { read, choose, save } = fixture(t)
  const room = read()
  choose(room, create('Flint'))
  const { world } = room
  const clan = 'c' + 'd'.repeat(12)
  const players = ['2', '3'].map((digit) => {
    const key = 'p' + digit.repeat(16)
    const hero = join(world, key, 'Hero' + digit)
    const profile = structuredClone(room.byId.get(id).profile)
    profile.friends = [id]
    room.accounts.set(digit.repeat(64), { hero, profile, drops: [], cycle: world.cycle })
    return hero
  })
  indexCitizens(room)
  const [a, b] = players
  a.clan = world.players[id].clan = clan
  world.clans[clan] = { id: clan, name: 'Coastguard', color: '#ffbb44', members: [a.id, id] }
  world.crowns[0] = { clan, name: 'Coastguard', color: '#ffbb44', by: 'Sable' }
  const play = (player, action) => step(room.world, { [player.id]: { action } }, 0.02)
  a.hp = 15
  play(a, 'duel:ask:' + b.id)
  play(b, 'duel:accept:' + b.duel.id)
  assert.equal(a.hp, a.maxHp)
  const hp = persistArena(a).hp
  assert.ok(hp < a.maxHp)
  assert.equal(
    deleteAccount(room, hash, () => false),
    false,
  )
  assert.equal(room.world, world)
  assert.equal(deleteAccount(room, hash, save), true)
  assert.equal(persistArena(room.world.players[a.id]).hp, hp)
  assert.equal(room.world.players[a.id].duel.phase, 'fight')
  const persisted = read()
  assert.equal(persisted.byId.get(a.id).hero.hp, hp)
  assert.deepEqual(persisted.byId.get(a.id).profile.friends, [])
  assert.equal(persisted.world.crowns[0].by, 'Coastguard')
  assert.equal(persisted.byName.has('sable'), false)
  assert.equal(persisted.byName.has('flint'), false)
})

test('XP migrates only when a legacy slot is entered and survives another restart', (t) => {
  const { file, read, choose, save } = fixture(t)
  const data = JSON.parse(readFileSync(file, 'utf8'))
  delete data.roster[0].hero.xpCurve
  writeFileSync(file, JSON.stringify(data))
  const room = read()
  assert.equal(choose(room, create('Flint')).id, id)
  const next = read()
  assert.equal(choose(next, select(0)).id, id)
  const expected = Math.floor(24 * 113712 / 1026)
  assert.equal(next.world.players[id].xp, expected)
  depart(next, id, hash)
  save(next)
  const restarted = read()
  assert.equal(choose(restarted, select(0)).id, id)
  assert.equal(restarted.world.players[id].xp, expected)
})
