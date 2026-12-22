import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join as pathJoin } from 'node:path'
import { tmpdir } from 'node:os'
import { changeClan, enterParty, partyStore } from '../src/server/party-store.js'
import {
  createWorld,
  join,
  leave,
  loadWorld,
  resumeHero,
  saveWorld,
  step,
  validAction,
} from '../src/core/sim.js'
import { copyArenaState, dueling, persistArena } from '../src/core/arena.js'
import { tradeBlock } from '../src/core/barter.js'
import { opponent } from '../src/core/siege.js'
import { inArena, ring } from '../src/world/arena.js'
import { clearShot, walkable } from '../src/world/land.js'
import { atExit, entrance, interiorAt, ROOMS } from '../src/world/places.js'

const play = (w, p, action) => step(w, { [p.id]: { action } }, 0.02)
const offer = (w, a, b) => play(w, a, 'duel:ask:' + b.id)
const respond = (w, p, verb, id = p.duel.id) => play(w, p, 'duel:' + verb + ':' + id)

function match(training = false) {
  const w = createWorld()
  w.enemies = []
  const a = join(w, 'a', 'Alar'),
    b = join(w, 'b', 'Bran'),
    c = join(w, 'c', 'Cora')
  if (training) for (const p of [a, b, c]) play(w, p, 'duel:enter')
  return { w, a, b, c }
}

function consent(w, a, b) {
  offer(w, a, b)
  assert.equal(a.duel.phase, 'sent')
  assert.equal(b.duel.phase, 'received')
  assert.equal(a.duel.peer, b.id)
  assert.equal(b.duel.peer, a.id)
  assert.equal(a.duel.id, b.duel.id)
  respond(w, b, 'accept')
  assert.ok(opponent(w, a, b) && opponent(w, b, a))
}

function fight(w, a, b) {
  const hits = []
  for (let i = 0; i < 200 && dueling(a); i++) {
    const events = step(w, { [a.id]: { cast: 0, auto: true } }, 0.1)
    for (const event of events) {
      if (event.type === 'hit') {
        assert.equal(event.id, b.id)
        assert.equal(event.source, a.id)
        hits.push(event.value)
      }
      assert.notEqual(event.type, 'death')
    }
  }
  assert.ok(hits.length)
  assert.equal(a.duel, undefined)
  assert.equal(b.duel, undefined)
  assert.equal(
    hits.reduce((sum, n) => sum + n, 0),
    b.maxHp,
  )
  return hits
}

test('A solo visit survives save and load and always returns to an outdoor position', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Alar')
  const home = { x: p.x, z: p.z, yaw: p.yaw }
  p.combat = 4
  play(w, p, 'duel:enter')
  assert.ok(!inArena(p))
  p.combat = 0
  play(w, p, 'duel:enter')
  const hall = interiorAt(p.x)
  assert.equal(ROOMS[hall].name, ring.name)
  assert.ok(inArena(p) && walkable(p.x, p.z))
  assert.ok(!walkable(ring.x + ring.radius, 1))
  assert.ok(!atExit(w, p, hall))
  assert.ok(!clearShot(p, home))
  assert.deepEqual(p.arenaReturn, home)
  play(w, p, 'scroll:0')
  assert.ok(inArena(p))
  const snapshot = saveWorld(w)
  const restored = loadWorld(snapshot)
  const visitor = restored.players.me
  assert.ok(inArena(visitor))
  play(restored, visitor, 'duel:leave')
  assert.deepEqual({ x: visitor.x, z: visitor.z, yaw: visitor.yaw }, home)
  assert.equal(visitor.arenaReturn, undefined)
  const edited = structuredClone(snapshot.world.players.me)
  Object.assign(edited, {
    arenaReturn: entrance(0),
    leap: w.time + 20,
    jumpReady: Infinity,
    markUntil: Infinity,
  })
  const q = resumeHero(w, 'q', edited)
  assert.deepEqual(q.arenaReturn, home)
  assert.equal(q.leap ?? null, null)
  assert.equal(q.jumpReady ?? null, null)
  assert.equal(q.markUntil, undefined)
})

test('Challenges require nearby living partners, a matching offer and explicit acceptance', () => {
  const { w, a, b, c } = match()
  for (const action of [
    'duel:accept:-1',
    'duel:accept:01',
    'duel:ask:',
    'duel:ask:a:1',
    'duel:enter:1',
    'duel:yield:1e2',
    'duel:decline:0',
  ])
    assert.equal(validAction(action), false)
  for (const action of ['duel:ask:a', 'duel:ask:__proto__', 'duel:ask:constructor', 'duel:ask:gone'])
    play(w, a, action)
  assert.equal(a.duel, undefined)
  const x = b.x
  b.x = 20
  offer(w, a, b)
  b.x = x
  b.combat = 1
  offer(w, a, b)
  b.combat = 0
  assert.equal(a.duel, undefined)
  offer(w, a, b)
  const id = a.duel.id
  respond(w, c, 'accept', id)
  respond(w, a, 'accept')
  respond(w, b, 'accept', id + 1)
  offer(w, c, b)
  assert.ok(!opponent(w, a, b) && !c.duel)
  respond(w, b, 'decline')
  assert.ok(!a.duel && !b.duel)
  offer(w, a, b)
  assert.ok(!a.duel, 'sender cooldown')
  offer(w, b, a)
  respond(w, a, 'accept', id)
  assert.equal(a.duel.phase, 'received')
  w.time = a.duel.until
  respond(w, a, 'accept')
  assert.ok(!a.duel && !b.duel)
  offer(w, a, b)
  b.x = 18
  respond(w, b, 'accept')
  assert.ok(!a.duel && !b.duel)
})

test('The ring stages a countdown and isolated practice with no damage, drops or rewards for spectators', () => {
  const { w, a, b, c } = match(true)
  const home = { x: b.x, z: b.z }
  const before = [a, b, c].map((p) => [p.gold, p.kills, p.xp, p.potions])
  offer(w, a, b)
  Object.assign(b, { hp: 42, mp: 17 })
  respond(w, b, 'accept')
  assert.equal(b.duel.mode, 'ring')
  assert.equal(b.hp, b.maxHp)
  assert.ok(clearShot(a, b))
  assert.equal(Math.abs(a.z - b.z), 11)
  assert.ok(!opponent(w, c, b) && !opponent(w, a, c))
  assert.ok(tradeBlock(w, a, c))
  const z = a.z
  const events = step(w, { a: { cast: 0, z: 1, jump: true }, b: { action: 'duel:leave' } }, 0.7)
  assert.equal(a.z, z)
  assert.ok(!a.leap && !events.some((e) => e.type === 'cast'))
  assert.ok(dueling(a) && inArena(b))
  Object.assign(c, { x: a.x, z: 0 })
  fight(w, a, b)
  assert.equal(c.hp, c.maxHp)
  assert.equal(b.hp, 42)
  assert.equal(b.mp, 17)
  assert.deepEqual({ x: b.x, z: b.z }, home)
  assert.ok(!a.markUntil && !b.markUntil)
  assert.deepEqual(
    [a, b, c].map((p) => [p.gold, p.kills, p.xp, p.potions]),
    before,
  )
  assert.equal(w.drops.length, 0)
})

test('Only a field finishing blow marks the winner. The mark survives reconnect and expires on realm time', () => {
  const { w, a, b } = match()
  w.publicRealm = true
  consent(w, a, b)
  const full = fight(w, a, b)[0]
  assert.ok(a.markUntil - w.time > 119.9 && a.markUntil - w.time <= 120)
  assert.ok(!b.markUntil)
  const saved = structuredClone(a)
  leave(w, a.id)
  const hero = resumeHero(w, a.id, saved)
  assert.equal(hero.markUntil, a.markUntil)
  consent(w, hero, b)
  const reduced = fight(w, hero, b)[0]
  assert.ok(reduced < full)
  assert.ok(Math.abs(reduced - full * 0.75) < 1)
  play(w, hero, 'duel:enter')
  play(w, b, 'duel:enter')
  consent(w, hero, b)
  assert.equal(fight(w, hero, b)[0], full)
  w.time = hero.markUntil
  step(w)
  assert.equal(hero.markUntil, undefined)
})

test('A yield cancels both sides and all their projectiles. Distance and timeout give no penalty', () => {
  const { w, a, b } = match()
  consent(w, a, b)
  b.x = 10
  w.time = a.duel.starts
  step(w, { a: { cast: 0, auto: true } }, 0.02)
  assert.equal(w.bolts[0].duel, a.duel.id)
  respond(w, b, 'yield')
  assert.equal(w.bolts.length, 0)
  assert.ok(!a.duel && !b.duel && !a.markUntil && !b.markUntil)
  consent(w, b, a)
  b.x = 28
  step(w)
  assert.ok(!a.duel && !b.duel && !a.markUntil && !b.markUntil)
  w.time += 8
  consent(w, a, b)
  w.time = a.duel.until
  step(w)
  assert.ok(!a.duel && !b.duel && !a.markUntil && !b.markUntil)
})

test('Save, atomic account operations and disconnect preserve real resources and clear temporary duel state', () => {
  const { w, a, b } = match(true)
  offer(w, a, b)
  Object.assign(b, { hp: 42, mp: 28, cd: [1, 2, 3, 4, 5] })
  const before = structuredClone(b)
  respond(w, b, 'accept')
  assert.equal(b.hp, b.maxHp)
  for (const saved of [persistArena(b), saveWorld(w).world.players.b]) {
    assert.equal(saved.duel, undefined)
    assert.equal(saved.hp, before.hp)
    assert.equal(saved.mp, before.mp)
    assert.deepEqual(saved.cd, before.cd)
    assert.equal(saved.x, before.x)
  }
  const cloned = structuredClone(w)
  copyArenaState(w, cloned)
  leave(cloned, 'a')
  assert.equal(cloned.players.b.hp, before.hp)
  leave(w, 'b')
  assert.equal(b.hp, before.hp)
  assert.equal(b.duel, undefined)
  assert.equal(a.duel, undefined)
  assert.ok(!a.markUntil)
})

test('An incoming monster arrow interrupts the field duel and applies real damage only once', () => {
  const { w, a, b } = match()
  Object.assign(a, { safe: 0, hp: 65 })
  b.x = 9
  offer(w, a, b)
  respond(w, b, 'accept')
  const health = persistArena(a).hp
  w.time = a.duel.starts
  step(w, { a: { cast: 0, auto: true } }, 0.02)
  assert.equal(w.bolts.length, 1)
  w.bolts.push({
    kind: 'arrow',
    owner: 'archer',
    hostile: true,
    id: 'arrow',
    x: a.x,
    z: a.z,
    vx: 12,
    vz: 0,
    power: 12,
    life: 1,
  })
  const hits = step(w, {}, 0.02).filter((e) => e.type === 'hit')
  assert.equal(hits.length, 1)
  assert.equal(a.hp, health - hits[0].value)
  assert.ok(a.hp < health && a.combat > 0)
  assert.ok(!a.duel && !b.duel)
  assert.equal(w.bolts.length, 0)
  assert.ok(!a.markUntil && !b.markUntil)
})

test('Unanswered challenges cannot prevent a defender from deploying to a siege', () => {
  const { w, a, b, c } = match()
  changeClan(w, a, { action: 'create', name: 'Sable', color: '#990000' })
  changeClan(w, b, { action: 'create', name: 'Gleam', color: '#0099ff' })
  play(w, a, 'war:challenge:0:' + b.clan)
  offer(w, c, b)
  assert.ok(b.duel)
  play(w, b, 'war:accept:' + w.war.id)
  assert.equal(w.war.phase, 'siege')
  assert.ok(!c.duel && !b.duel)
  assert.ok(opponent(w, a, b))
  play(w, a, 'duel:enter')
  offer(w, a, b)
  assert.ok(!inArena(a) && !a.duel)
})

test('Private party checkpoints during a rematch restore the mark, real resources and return location', (t) => {
  const directory = mkdtempSync(pathJoin(tmpdir(), 'dark-dance-duel-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  const store = partyStore(directory)
  const room = store.create()
  const w = room.world
  const accounts = ['Alar', 'Bran'].map((name) => enterParty(room, { name }, false))
  const [a, b] = accounts.map((account) => w.players[account.id])
  consent(w, a, b)
  fight(w, a, b)
  const home = { x: a.x, z: a.z }
  for (const p of [a, b]) play(w, p, 'duel:enter')
  offer(w, a, b)
  a.hp = 35
  a.hurt = 1
  respond(w, b, 'accept')
  assert.equal(a.hp, a.maxHp)
  store.save(room)
  const reopened = partyStore(directory).read(room.code)
  for (const { token } of accounts) enterParty(reopened, { token }, false)
  const hero = reopened.world.players[a.id]
  assert.ok(inArena(hero))
  assert.equal(hero.duel, undefined)
  assert.equal(hero.markUntil, a.markUntil)
  assert.equal(hero.hp, 35)
  play(reopened.world, hero, 'duel:leave')
  assert.deepEqual({ x: hero.x, z: hero.z }, home)
})
