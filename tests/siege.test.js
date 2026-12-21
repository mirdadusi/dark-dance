import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { createWorld, join, step, saveWorld, loadWorld, leave, resumeHero, validAction } from '../src/core/sim.js'
import { clanLocked, isFighter, opponent, siegeTarget } from '../src/core/siege.js'
import { changeClan, depart, enterParty, partyStore } from '../src/server/party-store.js'
import { CASTLES, interiorAt, throne } from '../src/world/places.js'
import { walkable } from '../src/world/land.js'

const play = (w, p, action) => step(w, { [p.id]: { action } }, 0.05)
const command = (w, p, verb) => play(w, p, 'war:' + verb + ':' + w.war.id)
const declare = (w, a, b, i = 0) => play(w, a, 'war:challenge:' + i + ':' + b.clan)
const denied = (events) => assert.ok(events.some((e) => e.type === 'notice'))
const stage = (events, s) => events.find((e) => e.type === 'war' && e.stage === s)
function playFor(w, duration, inputs = {}) {
  const events = []
  for (let t = 0; t < duration; t++) events.push(...step(w, inputs, Math.min(1, duration - t)))
  return events
}

function makeClans(w, a, b) {
  changeClan(w, a, { action: 'create', name: 'Sable', color: '#990000' })
  changeClan(w, b, { action: 'create', name: 'Gleam', color: '#0099ff' })
}
function game() {
  const w = createWorld()
  const a = join(w, 'a', 'Alar', { level: 2 })
  const b = join(w, 'b', 'Bran', { level: 2 })
  makeClans(w, a, b)
  return { w, a, b }
}
function begin(w, a, b, i = 0) {
  assert.ok(stage(declare(w, a, b, i), 'challenge'))
  const start = command(w, b, 'accept')
  assert.ok(stage(start, 'siege'))
  assert.equal(start.filter((e) => e.type === 'travel').length, 2)
  assert.equal(w.war.phase, 'siege')
  assert.ok(w.war.prep > 3.9)
  assert.equal(w.war.remaining, 120)
  assert.ok(opponent(w, a, b))
  assert.equal(interiorAt(a.x), i)
  assert.equal(interiorAt(b.x), i)
  assert.notEqual(a.z, b.z)
}

test('clan challenges require consent, live rivals, authentic IDs and an unchanged roster', () => {
  const { w, a, b } = game()
  const other = join(w, 'c', 'Kell')
  for (const bad of [
    'war:challenge:2:' + b.clan,
    'war:challenge:0:__proto__',
    'war:accept:-1',
    'war:accept:1e2',
    'war:rally:00',
    'war:cancel:1:0',
  ])
    assert.equal(validAction(bad), false)
  denied(declare(w, other, b))
  denied(declare(w, a, a))
  a.combat = 2
  denied(declare(w, a, b))
  a.combat = 0
  assert.ok(!w.war)
  declare(w, a, b)
  assert.ok(clanLocked(w, a, { action: 'leave' }))
  const clan = a.clan
  changeClan(w, a, { action: 'leave' })
  changeClan(w, other, { action: 'join', id: b.clan })
  assert.equal(a.clan, clan)
  assert.equal(other.clan, null)
  const id = w.war.id
  denied(command(w, other, 'accept'))
  denied(command(w, a, 'accept'))
  denied(command(w, a, 'rally'))
  assert.ok(stage(command(w, b, 'cancel'), 'cancel'))
  declare(w, a, b)
  denied(play(w, b, 'war:accept:' + id))
  assert.equal(w.war.phase, 'challenge')
  assert.ok(stage(playFor(w, 60), 'cancel'))
  assert.equal(w.war, null)
  assert.equal(interiorAt(a.x), -1)
  assert.equal(interiorAt(b.x), -1)
  leave(w, b.id)
  denied(declare(w, a, b))
})

test('the ruling clan must defend its castle, and unrelated guests cannot be drafted or displaced', () => {
  const { w, a, b } = game()
  const guest = join(w, 'c', 'Claud')
  changeClan(w, guest, { action: 'create', name: 'Vermilion', color: '#ff8811' })
  Object.assign(b, throne(0))
  play(w, b, 'claim')
  Object.assign(a, throne(0))
  denied(play(w, a, 'claim'))
  assert.equal(w.crowns[0].clan, b.clan)
  denied(declare(w, a, guest))
  denied(declare(w, b, a))
  declare(w, a, b)
  Object.assign(guest, throne(0))
  denied(command(w, b, 'accept'))
  assert.equal(w.war.phase, 'challenge')
  Object.assign(guest, { x: 0, z: 0 })
  assert.ok(stage(command(w, b, 'accept'), 'siege'))
  denied(command(w, guest, 'rally'))
  assert.ok(!isFighter(w, guest))
  play(w, guest, 'travel:3')
  denied(play(w, guest, 'enter:0'))
  assert.equal(interiorAt(guest.x), -1)
  denied(play(w, a, 'exit'))
  denied(play(w, b, 'claim'))
  denied(play(w, b, 'scroll:0'))
  assert.equal(b.scrolls[0], 2)
  w.completed = true
  denied(play(w, guest, 'restart'))
  assert.equal(w.cycle, 0)
})

for (const [castle, { name }] of CASTLES.entries()) {
  test(name + ' requires breaching the gate and holding the throne against defenders', () => {
    const { w, a, b } = game()
    begin(w, a, b, castle)
    const start = a.z
    playFor(w, 3, { a: { cast: 1, auto: true, z: -1 } })
    assert.equal(a.z, start)
    assert.equal(a.mp, a.maxMp)
    playFor(w, 1)
    assert.equal(w.war.prep, 0)
    assert.equal(siegeTarget(w.war).name, 'Gate')
    playFor(w, 1.35, { a: { z: -1 } })
    playFor(w, 1.5, { b: { z: 1 } })
    assert.ok(w.war.contested)
    const stalled = w.war.progress
    assert.ok(stalled > 0)
    playFor(w, 2)
    assert.equal(w.war.progress, stalled)
    playFor(w, 0.8, { a: { z: 1 } })
    assert.ok(!w.war.contested)
    assert.ok(w.war.progress < stalled)
    playFor(w, 1.4, { b: { z: 1 } })
    playFor(w, 0.8, { a: { z: -1 } })
    assert.ok(stage(playFor(w, 4), 'breach'))
    assert.equal(siegeTarget(w.war).name, 'Throne')
    playFor(w, 1.4, { a: { z: -1 } })
    denied(play(w, a, 'claim'))
    assert.equal(w.crowns[castle], null)
    const won = stage(playFor(w, 5), 'victory')
    assert.equal(won.winner, a.clan)
    assert.equal(w.war, null)
    assert.equal(w.clans[a.clan].wins, 1)
    assert.equal(w.crowns[castle].clan, a.clan)
    Object.assign(b, throne(castle))
    denied(play(w, b, 'claim'))
    assert.equal(w.crowns[castle].clan, a.clan)
    playFor(w, 0.1, { a: { cast: 2 } })
    assert.equal(b.hp, b.maxHp)
  })
}

test('a successful defense earns the crown on timeout without PvE rewards', () => {
  const { w, a, b } = game()
  begin(w, a, b)
  const outcome = stage(playFor(w, 124), 'victory')
  assert.equal(outcome.winner, b.clan)
  assert.equal(w.clans[b.clan].wins, 1)
  assert.equal(w.crowns[0].clan, b.clan)
  assert.equal(w.war, null)
  assert.equal(a.kills + b.kills, 0)
  assert.equal(a.gold + b.gold, 50)
})

test('eight mages have distinct arrival points, opt into combat individually and only harm enemies', () => {
  const { w, a, b } = game()
  const extra = Array.from({ length: 6 }, (_, i) => join(w, 'ally' + i, 'Ally' + i))
  const positions = () => new Set(Object.values(w.players).map((p) => p.x + ',' + p.z))
  assert.equal(positions().size, 8)
  for (const p of extra) changeClan(w, p, { action: 'join', id: a.clan })
  begin(w, a, b)
  for (const p of extra) {
    assert.ok(!isFighter(w, p))
    assert.ok(stage(command(w, p, 'rally'), 'rally'))
    assert.ok(isFighter(w, p))
    assert.ok(walkable(p.x, p.z))
  }
  assert.equal(positions().size, 8)
  denied(command(w, a, 'rally'))
  assert.equal(w.war.roster.length, 8)
  const ally = extra[0]
  playFor(w, 6)
  a.z = 2
  b.z = -2
  ally.z = 1
  const frost = step(w, { a: { cast: 2 } }, 0.05)
  assert.ok(frost.some((e) => e.type === 'hit' && e.id === b.id))
  assert.ok(b.frozen > 0)
  assert.equal(ally.hp, ally.maxHp)
  assert.equal(ally.frozen, 0)
  step(w, { b: { x: 1 } }, 0.1)
  assert.equal(b.x, a.x)
  const shard = step(w, { a: { cast: 0, auto: true } }, 0.25)
  assert.equal(b.frozen, 0)
  assert.ok(shard.find((e) => e.type === 'hit').value > frost.find((e) => e.type === 'hit').value)
  const before = b.hp
  step(w, { a: { cast: 1, auto: true }, b: { cast: 4, auto: true } }, 0.3)
  assert.ok(b.hp < before)
  assert.ok(ally.hp < ally.maxHp)
  assert.ok(a.hp < a.maxHp)
  assert.equal(w.war.kills.join(), '0,0')
})

test('a full public siege fits 31 attackers or 31 defenders without overlapping or spawning in walls', () => {
  for (const side of ['attack', 'defend']) {
    const { w, a, b } = game()
    w.publicRealm = true
    const extra = Array.from({ length: 30 }, (_, i) => join(w, 'ally' + i, 'Ally' + i))
    for (const p of extra) changeClan(w, p, { action: 'join', id: side === 'attack' ? a.clan : b.clan })
    begin(w, a, b)
    for (const p of extra) assert.ok(stage(command(w, p, 'rally'), 'rally'))
    assert.equal(w.war.roster.length, 32)
    const mages = Object.values(w.players)
    for (const p of mages) {
      assert.equal(interiorAt(p.x), w.war.castle)
      assert.ok(walkable(p.x, p.z))
      assert.ok(mages.every((q) => q === p || Math.hypot(q.x - p.x, q.z - p.z) > 1))
    }
  }
})

test('fallen mages can only be rescued by allies and revive at their own spawn', () => {
  const { w, a, b } = game()
  const c = join(w, 'c', 'Cairn')
  changeClan(w, c, { action: 'join', id: b.clan })
  begin(w, a, b)
  playFor(w, 6)
  a.z = -5
  b.hp = 1
  const fallen = step(w, { a: { cast: 1, auto: true } }, 0.25)
  assert.ok(fallen.some((e) => e.type === 'death' && e.id === b.id))
  assert.equal(b.hp, 0)
  assert.ok(b.respawn > 7)
  assert.deepEqual(w.war.kills, [1, 0])
  denied(play(w, b, 'revive'))
  playFor(w, 3)
  assert.equal(b.rescue, 0)
  assert.equal(b.hp, 0)
  command(w, c, 'rally')
  const rescue = playFor(w, 4.5).find((e) => e.type === 'revive')
  assert.equal(rescue.ally, c.id)
  assert.ok(b.hp > 0)
  b.z = -2
  b.hp = 1
  b.hurt = 5
  step(w, { a: { cast: 2 } }, 0.05)
  assert.equal(b.hp, 0)
  playFor(w, 8)
  assert.equal(b.hp, b.maxHp)
  assert.equal(b.z, -7)
  assert.equal(b.respawn, 0)
  assert.equal(a.kills, 0)
  assert.equal(a.gold, 25)
})

test('a missing army gets a reconnect window and forfeits only on expiry', () => {
  const { w, a, b } = game()
  begin(w, a, b)
  playFor(w, 6)
  a.z = 2
  playFor(w, 2)
  const before = w.war.progress
  leave(w, b.id)
  playFor(w, 24)
  assert.equal(w.war.progress, before)
  assert.equal(w.war.paused, b.clan)
  assert.equal(w.crowns[0], null)
  assert.equal(stage(playFor(w, 2), 'victory').winner, a.clan)
  assert.equal(w.crowns[0].clan, a.clan)
})

test('a siege abandoned by both clans returns an unclaimed castle to its garrison', () => {
  const { w, a, b } = game()
  join(w, 'c', 'Observer')
  begin(w, a, b)
  leave(w, a.id)
  leave(w, b.id)
  assert.ok(stage(playFor(w, 26), 'cancel'))
  assert.equal(w.crowns[0], null)
  const returning = resumeHero(w, b.id, b)
  returning.clan = b.clan
  assert.equal(interiorAt(returning.x), -1)
  denied(play(w, returning, 'claim'))
  play(w, returning, 'enter:0')
  assert.equal(interiorAt(returning.x), 0)
  assert.equal(w.enemies.filter((e) => e.castle === 0).length, 3)
})

test('active sieges, roster, timers and victory survive closing and reopening a saved world', (t) => {
  const dir = mkdtempSync(pathJoin(tmpdir(), 'dark-dance-siege-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = partyStore(dir)
  const room = store.create()
  const w = room.world
  const first = enterParty(room, { name: 'Alar' }, false)
  const second = enterParty(room, { name: 'Bran' }, false)
  const a = w.players[first.id]
  const b = w.players[second.id]
  makeClans(w, a, b)
  begin(w, a, b)
  playFor(w, 6)
  a.z = 2
  playFor(w, 1.5)
  depart(room, b.id, second.hash)
  depart(room, a.id, first.hash)
  store.save(room)

  const reopened = partyStore(dir).read(room.code)
  const resumed = reopened.world
  assert.deepEqual(resumed.war, w.war)
  for (const bad of [{ phase: 'done' }, { castle: 2 }, { roster: [a.id, a.id] }, { progress: 10 }]) {
    const invalid = saveWorld(resumed)
    Object.assign(invalid.world.war, bad)
    assert.equal(loadWorld(invalid, { party: true }), null)
  }
  enterParty(reopened, { token: first.token }, false)
  playFor(resumed, 3)
  assert.equal(resumed.war.paused, b.clan)
  assert.equal(resumed.war.progress, w.war.progress)
  enterParty(reopened, { token: second.token }, false)
  playFor(resumed, 3)
  assert.equal(resumed.war.paused, null)
  assert.ok(resumed.war.breached)
  assert.ok(opponent(resumed, resumed.players[a.id], resumed.players[b.id]))
  assert.equal(resumed.players[a.id].z, 2)
  resumed.players[b.id].z = 9
  playFor(resumed, 1.4, { [a.id]: { z: -1 } })
  playFor(resumed, 5)
  store.save(reopened)
  const result = partyStore(dir).read(room.code)
  assert.equal(result.world.war, null)
  assert.equal(result.world.clans[a.clan].wins, 1)
  assert.equal(result.world.crowns[0].clan, a.clan)
})
