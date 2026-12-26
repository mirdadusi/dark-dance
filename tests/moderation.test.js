import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { deleteAccount } from '../src/server/account-deletion.js'
import { admitCitizens, indexCitizens, REALM_SIZE } from '../src/server/citizens.js'
import { moderate, pruneSafety, reportPlayer, validReports } from '../src/server/moderation.js'
import { changeClan, partyStore } from '../src/server/party-store.js'
import { join, step } from '../src/core/sim.js'

const random = (size) => randomBytes(size).toString('hex')
function setup(t) {
  const dir = mkdtempSync(pathJoin(tmpdir(), 'velthrain-safety-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = partyStore(dir)
  const room = store.realm()
  room.members = new Set()
  const save = (next) => {
    store.save(next)
    return true
  }
  const peers = ['Aster', 'Beryl', 'Cyra'].map((name) => {
    const hash = random(32), id = 'p' + random(8)
    const hero = join(room.world, id, name)
    const profile = { version: 1, salt: random(16), verifier: random(32), requests: [], friends: [], blocked: [] }
    room.accounts.set(hash, { hero, profile, cycle: room.world.cycle, drops: [] })
    return { hash, room, id, hero, profile }
  })
  indexCitizens(room)
  return { room, store, save, peers }
}

test('erasing a challenger unwinds the siege and cleans dependent records only on a successful save', (t) => {
  const { room, store, peers: [a, b, c], save } = setup(t)
  const w = room.world
  changeClan(w, a.hero, { action: 'create', name: 'Reds', color: '#990000' })
  changeClan(w, b.hero, { action: 'create', name: 'Blues', color: '#000099' })
  changeClan(w, c.hero, { action: 'join', id: a.hero.clan })
  w.crowns[1] = { clan: a.hero.clan, name: 'Reds', color: '#990000', by: a.hero.name }
  a.profile.friends.push(b.id)
  b.profile.friends.push(a.id)
  c.profile.blocked.push(a.id)
  const sale = { seller: a.id, soldAt: Date.now(), slot: 'potion', tier: 0, count: 1, rank: 0, price: 4 }
  room.market = { sales: [sale], lots: [] }
  step(w, { [a.id]: { action: 'war:challenge:0:' + b.hero.clan } }, 0.05)
  step(w, { [b.id]: { action: 'war:accept:' + w.war.id } }, 0.05)
  assert.equal(w.war.phase, 'siege')
  w.drops.push({ id: 'drop1', owner: a.id, name: 'Potion', slot: 'potion', tier: 0, x: 0, z: 0 })
  save(room)
  const before = structuredClone(room)
  assert.equal(deleteAccount(room, a.hash, () => false), false)
  assert.deepEqual(structuredClone(room), before)
  assert.equal(store.realm().accounts.size, 3)
  assert.equal(deleteAccount(room, a.hash, save), true)
  assert.ok(!room.byId.has(a.id) && !room.byName.has('aster'))
  assert.deepEqual(room.world.drops, [])
  const restored = store.realm()
  assert.equal(restored.accounts.size, 2)
  assert.deepEqual(restored.accounts.get(b.hash).profile.friends, [])
  assert.deepEqual(restored.accounts.get(c.hash).profile.blocked, [])
  assert.deepEqual(restored.world.clans[a.hero.clan].members, [c.id])
  assert.equal(restored.world.war, null)
  assert.equal(restored.world.crowns[1].by, 'Reds')
  assert.deepEqual(restored.market.sales, [])
})

test('report quotas survive reconnect, review retries after a failed save and old evidence expires', (t) => {
  const { room, store, peers: [a, b], save } = setup(t)
  const report = { id: b.id, reason: 'hate' }
  assert.equal(reportPlayer(a, report, () => false).type, 'socialError')
  assert.equal(room.reports, undefined)
  assert.equal(a.profile.reportTimes, undefined)
  assert.equal(reportPlayer(a, report, save).type, 'reported')
  const decision = { id: room.reports[0].id, action: 'mute' }
  assert.equal(moderate(room, decision, () => false), null)
  assert.equal(room.reports.length, 1)
  assert.equal(room.byId.get(b.id).profile.mutedUntil, undefined)
  assert.equal(moderate(room, decision, save).target, b.id)
  assert.ok(room.byId.get(b.id).profile.mutedUntil > Date.now())
  assert.equal(moderate(room, decision, save).stale, true)
  assert.equal(moderate(room, { action: 'restore', id: b.id }, save).target, b.id)
  assert.equal(room.byId.get(b.id).profile.mutedUntil, undefined)
  a.received = []
  for (let i = 0; i < 4; i++) {
    const messageId = random(12)
    a.received.push({ messageId, id: b.id, text: 'Evidence ' + i, at: Date.now(), channel: 'world' })
    assert.equal(reportPlayer(a, { ...report, messageId }, save).type, 'reported')
  }
  const back = store.realm()
  indexCitizens(back)
  assert.equal(back.reports.length, 4)
  assert.equal(validReports([...back.reports, back.reports[0]], back.byId), false)
  assert.match(reportPlayer({ room: back, id: a.id }, report, save).message, /limit/)
  const hour = 3600_000
  assert.ok(pruneSafety(back, Date.now() + hour))
  assert.equal(back.byId.get(a.id).profile.reportTimes, undefined)
  assert.equal(back.reports.length, 4)
  assert.ok(pruneSafety(back, Date.now() + 30 * 24 * hour))
  assert.deepEqual(back.reports, [])
})

test('the 30-day deadline applies between cleanup passes, even to decisions queued before expiry', t => {
  const { room, store, peers: [a, b, c], save } = setup(t)
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  const report = { id: b.id, reason: 'spam' }
  assert.equal(reportPlayer(a, report, save).type, 'reported')
  assert.equal(reportPlayer(c, report, save).type, 'reported')
  const [delayed, timely] = room.reports
  t.mock.timers.tick(30 * 86400_000 - 1)
  assert.match(reportPlayer(a, report, save).message, /Already/)
  assert.equal(moderate(room, { id: timely.id, action: 'mute' }, save).target, b.id)
  const muteUntil = room.byId.get(b.id).profile.mutedUntil
  t.mock.timers.tick(1)
  assert.equal(moderate(room, { id: delayed.id, action: 'suspend' }, save).stale, true)
  assert.equal(reportPlayer(a, report, save).type, 'reported')
  const restored = store.realm()
  assert.equal(restored.reports.length, 1)
  assert.notEqual(restored.reports[0].id, delayed.id)
  assert.equal(restored.accounts.get(b.hash).profile.suspendedUntil, undefined)
  assert.equal(restored.accounts.get(b.hash).profile.mutedUntil, muteUntil)
})

test('full realms allow reauthentication for deletion and invalidate sign-ins racing deletion', async (t) => {
  const { room, save } = setup(t)
  const authenticate = admitCitizens()
  const guest = { ip: '192.0.2.1', ws: { readyState: 1 } }
  const request = { name: 'Firth', password: randomUUID() }
  const created = await authenticate(room, guest, { ...request, action: 'register', conduct: true }, save)
  assert.ok(created.id)
  room.members = new Set(Array.from({ length: REALM_SIZE }, (_, id) => ({ id })))
  const proof = await authenticate(room, guest, { ...request, action: 'delete' }, save)
  assert.equal(proof.hash, created.hash)
  room.members.clear()
  const pending = authenticate(room, guest, { ...request, action: 'login' }, save)
  assert.equal(deleteAccount(room, proof.hash, save), true)
  assert.match((await pending).error, /password/)
  assert.equal(room.world.players[created.id], undefined)
})
