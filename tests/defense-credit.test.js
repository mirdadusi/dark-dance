import test from 'node:test'
import assert from 'node:assert/strict'
import {
  advanceTime, createWorld, join, leave, loadWorld, profileOf, resumeHero, saveWorld, spellFor, step,
} from '../src/core/sim.js'
import { xpFor } from '../src/core/ascent.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'

// Keep the last archer at its real spawn point. Test the final blow and
// the award boundary independently of how long the group took to get here.
function attack(at = 172, publicRealm = true) {
  const w = { ...createWorld(), publicRealm, lootSeed: 123 }
  advanceTime(w, at)
  w.enemies = [w.enemies.find(e => e.raid)]
  return w
}

function nearby(w, id, profile = { level: 10 }) {
  const e = w.enemies[0]
  return Object.assign(join(w, id, id, profile), { x: e.x - 3, z: e.z })
}

function finish(w, id) {
  w.enemies[0].hp = 1
  const events = step(w, { [id]: { cast: 2 } })
  assert.equal(w.vigil.outcome, 'won')
  return events
}

function replay(save, crowd) {
  const w = loadWorld(save)
  const p = w.players.me
  const e = w.enemies[0]
  for (let i = 0; i < crowd; i++) nearby(w, 'watch' + i)
  const events = step(w, { me: { cast: 2 } })
  assert.equal(events.find(row => row.type === 'hit')?.value, Math.min(e.maxHp, p.power))
  if (e.hp) {
    e.hp = 1
    step(w, { me: { cast: 0, auto: true } }, 0.3)
  }
  assert.equal(w.vigil.outcome, 'won')
  assert.equal(p.kills, 1)
  assert.ok(w.drops.every(d => d.owner === p.id))
  for (let i = 0; i < crowd; i++) {
    const watcher = w.players['watch' + i]
    assert.deepEqual([watcher.gold, watcher.kills, watcher.xp], [25, 0, 0])
  }
  return { profile: profileOf(p), drops: w.drops, seed: w.lootSeed }
}

test('Saved levels 1–100 with plain, honed and legendary gear keep their opening hit and full awards in a crowd', () => {
  for (let level = 1; level <= 100; level++) {
    for (const tier of [0, 5, 7]) {
      const w = attack([172, 455, 1170][level % 3])
      const ranks = Array(8).fill(0)
      if (tier) ranks[tier] = 5
      nearby(w, 'me', {
        version: 2, level, weapons: [tier], armors: [tier], forged: { weapon: ranks, armor: ranks },
      })
      const save = saveWorld(w)
      assert.deepEqual(replay(save, level === 10 ? 199 : 1), replay(save, 0))
    }
  }
})

test('A complete public ambush or gate defense plays identically with no audience and with nineteen spectators', () => {
  for (const at of [172, 455, 1170]) {
    const w = { ...createWorld(), publicRealm: true, lootSeed: 123 }
    advanceTime(w, at)
    w.enemies = w.enemies.filter(e => e.raid)
    nearby(w, 'me', {
      version: 2, level: 10, weapons: [5], talents: [8], mastery: [1, 1],
      forged: { weapon: [0, 0, 0, 0, 0, 5] }, training: [5], runes: [1, 0, 0, 0, 1],
    })
    const save = saveWorld(w)
    // Work in simulation time so frame rate and host load are irrelevant.
    function play(onlookers) {
      const world = loadWorld(save)
      const p = world.players.me
      for (let i = 0; i < onlookers; i++) nearby(world, 'watch' + i).x = p.x - 1
      const hits = []
      for (let i = 0; i < 1200 && world.vigil?.outcome === 'active' && p.hp; i++) {
        const cast = [4, 1, 2, 0].find(j => !p.cd[j] && p.mp >= spellFor(p, j).cost)
        const events = step(world, { me: { cast, auto: true } }, 0.05)
        hits.push(...events.filter(e => e.type === 'hit' && e.source === p.id).map(e => e.value))
      }
      assert.equal(world.vigil?.outcome, 'won')
      assert.equal(p.kills, w.enemies.length)
      assert.ok(world.drops.every(d => d.owner === p.id))
      return { result: profileOf(p), drops: world.drops, seed: world.lootSeed, time: world.time, hits }
    }
    assert.deepEqual(play(19), play(0))
  }
})

test('A defender can share later kills, including an ally’s last hit. Earlier kills are never paid retroactively', () => {
  const w = attack()
  const e = w.enemies[0]
  const next = { ...e, id: 'later', x: e.x + 7, frozen: 1 }
  w.enemies.push(next)
  const a = nearby(w, 'first'), b = nearby(w, 'late')
  e.hp = 1
  step(w, { first: { cast: 2 } })
  assert.deepEqual([a.kills, b.kills, w.vigil.outcome], [1, 0, 'active'])
  b.x = next.x - 3
  const events = finish(w, 'late')
  assert.deepEqual([a.kills, b.kills], [2, 1])
  for (const p of [a, b]) {
    assert.equal(events.filter(row => row.type === 'quest' && row.id === p.id).length, 1)
    assert.equal(w.drops.filter(d => d.owner === p.id && d.slot === 'weapon' && d.tier === 1).length, 1)
    assert.equal(p.scrolls[1], 2)
  }
  assert.equal(step(w, {}, 1).filter(row => row.type === 'quest').length, 0)
})

test('Only living defenders scale the next hit, and an ally rescue restores eligibility before victory', () => {
  const w = attack(455)
  const a = nearby(w, 'first'), b = nearby(w, 'second')
  nearby(w, 'idle')
  const hits = step(w, { first: { cast: 2 }, second: { cast: 2 } }).filter(e => e.type === 'hit')
  assert.deepEqual(hits.map(e => e.value), [a.power, Math.round(b.power / 1.52)])
  a.hp = 0
  const last = nearby(w, 'last')
  const hit = step(w, { last: { cast: 2 } }).find(e => e.type === 'hit')
  assert.equal(hit.value, Math.round(last.power / 1.52))
  for (let i = 0; i < 3; i++) step(w, {}, 1)
  assert.ok(a.hp > 0)
  nearby(w, 'finish')
  b.hp = 0
  finish(w, 'finish')
  assert.deepEqual([a.kills, a.scrolls[2], b.kills, b.scrolls[2], b.gold], [1, 2, 0, 1, 25])
})

test('The completion bonus reaches 22 metres and kill credit reaches 25 metres', () => {
  for (const [distance, bonus, kills] of [[22, 1, 1], [22.1, 0, 1], [25, 0, 1], [25.1, 0, 0]]) {
    const w = attack()
    const p = nearby(w, 'me')
    step(w, { me: { cast: 2 } })
    p.x = w.enemies[0].x + distance
    p.z = w.enemies[0].z
    nearby(w, 'other')
    finish(w, 'other')
    assert.deepEqual([p.scrolls[1] - 1, p.kills], [bonus, kills])
  }
})

test('Checkpoints restore this defender only during this attack. Profiles and other heroes cannot import credit', () => {
  const w = attack()
  const p = nearby(w, 'me')
  step(w, { me: { cast: 2 } })
  const snapshot = saveWorld(w)
  assert.ok(p.vigilRun)
  assert.equal(profileOf(p).vigilRun, undefined)
  assert.equal(nearby(w, 'visitor', p).vigilRun, 0)
  assert.equal(resumeHero(w, 'different', p).vigilRun, 0)
  const back = loadWorld(snapshot)
  nearby(back, 'last')
  finish(back, 'last')
  assert.equal(back.players.me.kills, 1)
  for (const mark of [undefined, '1', 42, -1, null]) {
    const old = structuredClone(snapshot)
    old.world.players.me.vigilRun = mark
    const copy = loadWorld(old)
    nearby(copy, 'last')
    finish(copy, 'last')
    assert.equal(copy.players.me.kills, 0)
  }
  for (const advance of [283, 720]) {
    const copy = loadWorld(snapshot)
    advanceTime(copy, advance)
    const raider = copy.enemies.find(e => e.raid)
    copy.enemies = [raider]
    nearby(copy, 'last')
    Object.assign(copy.players.me, { x: raider.x, z: raider.z + 3 })
    finish(copy, 'last')
    assert.equal(copy.players.me.kills, 0)
  }
})

test('A spectator sees the shared victory but never another hero’s mark or receipt. A departed caster misses the reward', () => {
  const world = attack()
  const p = nearby(world, 'early'), spectator = nearby(world, 'idle')
  nearby(world, 'late')
  const room = { world, byId: new Map(Object.keys(world.players).map(id => [id, { profile: { friends: [] } }])) }
  const peer = { id: spectator.id, packed: true }
  const send = realmBroadcast(room, step(world, { early: { cast: 2 } }))
  const seen = readState(null, JSON.parse(send(peer)), peer.id)
  assert.equal(seen.players.early.vigilRun, undefined)
  leave(world, p.id)
  const won = realmBroadcast(room, finish(world, 'late'))
  const packet = JSON.parse(won(peer))
  assert.ok(packet.events.some(e => e.type === 'vigil'))
  assert.ok(packet.events.every(e => !['quest', 'xp', 'gold', 'loot'].includes(e.type)))
  assert.equal(resumeHero(world, p.id, p).vigilRun, 0)
  assert.equal(world.players.early.kills, 0)
})

test('A missed shot does not qualify. A full gold purse or XP bar reports only the amount received', () => {
  const w = attack()
  const p = nearby(w, 'me', { level: 99, xp: xpFor(99) - 3, gold: 1e9 - 5 })
  const idle = nearby(w, 'miss')
  step(w, { miss: { cast: 0, ax: idle.x, az: idle.z + 8 } })
  const events = finish(w, 'me')
  assert.equal(idle.kills, 0)
  assert.deepEqual([p.level, p.xp, p.gold], [100, 0, 1e9])
  assert.deepEqual(events.filter(e => e.type === 'xp').map(e => e.value), [3])
  assert.equal(events.find(e => e.type === 'quest').message, '+5 gold · +3 XP')
  assert.equal(events.find(e => e.type === 'gold').value, 0)
})

test('A private group still shares rewards by proximity. A lone defender gets identical drops in solo and public play', () => {
  const party = attack(172, false)
  nearby(party, 'me')
  const friend = nearby(party, 'friend')
  finish(party, 'me')
  assert.deepEqual([friend.kills, friend.scrolls[1]], [1, 2])
  const run = publicRealm => {
    const w = attack(172, publicRealm)
    const p = nearby(w, 'me')
    finish(w, 'me')
    return [profileOf(p), w.drops]
  }
  assert.deepEqual(run(true), run(false))
})
