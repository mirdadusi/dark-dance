import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createWorld,
  join,
  leave,
  step,
  saveWorld,
  loadWorld,
  profileOf,
  validAction,
  resumeHero,
} from '../src/core/sim.js'
import { WAYPOINTS } from '../src/world/places.js'
import { pathTo } from '../src/world/paths.js'
import { beacons, ABBEY, MERIDIAN } from '../src/expeditions/norrveil/norrveil-plan.js'
import { ridge, atRidge, nearBeacon, northLord, starSafe } from '../src/expeditions/norrveil/norrveil.js'
import { crossing } from '../src/expeditions/expedition-actions.js'

const route = 'travel:' + WAYPOINTS.indexOf(ridge)
const mage = { level: 25, talents: [8, 8, 8], version: 2, weapons: [5], armors: [5] }
const gap = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
const act = (w, p, action) => step(w, { [p.id]: { action } })
const at = (p, i) => Object.assign(p, { x: beacons[i].x, z: beacons[i].z })
const play = (w, p, i) => act(w, at(p, i), 'north:' + i)
function seconds(w, n) {
  const events = []
  for (let i = 0; i < n; i++) events.push(...step(w, {}, Math.min(1, n - i)))
  return events
}

test('Both icebreaker berths and all four gates enforce travel rules', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune')
  for (const action of ['ice:0', 'ice:1', ...beacons.slice(1).map((_, i) => 'north:' + (i + 1))])
    assert.ok(validAction(action), action)
  for (const action of ['ice:01', 'ice:2', 'north:0', 'north:01', 'north:16', 'north:6:1', 'north:-1'])
    assert.ok(!validAction(action), action)
  for (const action of ['ice:0', 'ice:1', 'north:4', 'north:5', 'north:10', 'north:11'])
    assert.ok(crossing(action), action)
  assert.ok(!crossing('north:9'))
  act(w, p, 'ice:0')
  assert.equal(p.x, 0)
  act(w, p, route)
  assert.ok(atRidge(p))
  p.combat = 1
  act(w, p, 'ice:0')
  assert.ok(atRidge(p))
  seconds(w, 2)
  act(w, p, 'ice:0')
  assert.ok(nearBeacon(p, 0))
  act(w, p, 'north:1')
  assert.equal(p.northQuest, 0)
  for (const i of [4, 10, 9, 15]) {
    play(w, p, i)
    assert.ok(nearBeacon(p, i))
  }
  assert.ok(!northLord(w, 1) && !northLord(w, 2))
  play(w, p, 1)
  play(w, p, 2)
  assert.equal(p.northQuest, 1)
  act(w, at(p, 0), 'ice:1')
  assert.ok(atRidge(p))
  assert.equal(p.scrolls[0], 2)
})

test('The abbey can be solved from glyphs alone across saves, by different mages', () => {
  let w = createWorld()
  const a = join(w, 'me', 'Rune', { ...mage, northQuest: 3 })
  const b = join(w, 'bard', 'Reed', { ...mage, northQuest: 3 })
  play(w, a, 9)
  assert.ok(!northLord(w, 1))
  play(w, a, 6)
  assert.equal(w.norrveil.organ, 1)
  play(w, b, 7)
  assert.equal(w.norrveil.organ, 0)
  play(w, b, 6)
  play(w, a, 8)
  leave(w, b.id)
  w = loadWorld(saveWorld(w))
  assert.equal(w.norrveil.organ, 2)
  play(w, w.players.me, 7)
  assert.equal(w.norrveil.organ, 3)
  play(w, w.players.me, 9)
  assert.ok(northLord(w, 1))
  play(w, w.players.me, 9)
  assert.equal(w.enemies.filter((e) => e.northBoss === 1).length, 1)
})

test('The relay always has a single owner and survives logout, server loss, recall and death', () => {
  const w = createWorld()
  const a = join(w, 'a', 'Rune', { ...mage, northQuest: 4 })
  const b = join(w, 'b', 'Reed', { ...mage, northQuest: 4 })
  const lamp = w.norrveil.lantern
  play(w, a, 12)
  play(w, b, 12)
  assert.equal(lamp.carrier, a.id)
  play(w, a, 14)
  assert.equal(lamp.stand, 0)
  at(a, 13)
  step(w)
  const party = loadWorld(saveWorld({ ...w, players: {} }), { party: true })
  assert.equal(party.norrveil.lantern.stand, 1)
  assert.equal(party.norrveil.lantern.carrier, '')
  leave(w, a.id)
  assert.equal(lamp.stand, 1)
  assert.equal(lamp.carrier, '')
  play(w, b, 13)
  act(w, b, 'scroll:0')
  assert.equal(lamp.carrier, '')
  assert.equal(lamp.stand, 1)
  play(w, b, 13)
  at(b, 14).hp = 0
  step(w)
  assert.equal(lamp.stand, 2)
  assert.equal(lamp.carrier, '')
})

test('A dive snapshots the sinking floe. Late join, walkout, disconnect and reload cannot redirect it', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', { ...mage, northQuest: 4 })
  for (const i of [12, 13, 13, 14, 15]) play(w, p, i)
  const boss = northLord(w, 2)
  const state = w.norrveil.meridian
  step(w, { me: { auto: true, cast: 4 } })
  assert.equal(boss.hp, boss.maxHp)
  seconds(w, 4)
  assert.equal(state.phase, 'wake')
  const lane = state.lane
  const side = lane === 0 ? 1 : 0
  const q = join(w, 'bard', 'Reed', { ...mage, northQuest: 4 })
  at(q, 15).x = MERIDIAN + 16 * (side - 1)
  at(p, 15).x = MERIDIAN + 16 * (lane - 1)
  const before = p.hp
  seconds(w, 3.1)
  assert.ok(p.hp < before)
  assert.equal(q.hp, q.maxHp)
  assert.equal(state.phase, 'dive')
  assert.equal(state.lane, lane)
  leave(w, q.id)
  const save = saveWorld(w)
  const loaded = loadWorld(save)
  assert.deepEqual(loaded.norrveil.meridian, state)
  leave(w, p.id)
  assert.ok(resumeHero(w, p.id, p))
  assert.deepEqual(w.norrveil.meridian, loaded.norrveil.meridian)
  leave(w, p.id)
  at(resumeHero(w, q.id, q), 11)
  seconds(w, 46)
  assert.equal(state.phase, 'idle')
  assert.ok(!northLord(w, 2))
})

test('A level 25 solo mage can walk both cities, play the organ, relay the light and defeat both full-health bosses', () => {
  let w = createWorld()
  let p = join(w, 'me', 'Rune', mage)
  const input = (data) => {
    const action = p.hp < p.maxHp * 0.65 && !p.potionCd ? 'potion' : undefined
    step(w, { me: { auto: true, action, ...data } }, 0.05)
    assert.ok(p.hp > 0, 'fell near ' + p.x + ', ' + p.z)
  }
  const fire = () => [4, 1, 0].find((i) => !p.cd[i] && p.mp >= [0, 19, 0, 14, 42][i])
  function checkpoint() {
    w = loadWorld(saveWorld(w))
    assert.ok(w)
    p = w.players.me
  }
  function walk(i) {
    const goal = beacons[i]
    const path = pathTo(p, goal, 1.5)
    assert.ok(path, goal.name)
    for (const point of path) {
      for (let ticks = 0; gap(point, p) > 0.22; ticks++) {
        assert.ok(ticks < 800, 'path blocked to ' + goal.name + ' at ' + p.x + ',' + p.z)
        const cast = w.enemies.some((e) => e.frostGuard && gap(e, p) < 11) ? fire() : undefined
        const scale = Math.max(0.95, gap(point, p))
        input({ x: (point.x - p.x) / scale, z: (point.z - p.z) / scale, cast })
      }
    }
    assert.ok(nearBeacon(p, i), goal.name)
    for (let n = 0; n < 150 && w.enemies.some((e) => e.frostGuard && gap(e, p) < 11); n++)
      input({ cast: fire() })
    if ([0, 4, 5, 10, 11].includes(i)) seconds(w, 6)
    act(w, p, i ? 'north:' + i : 'ice:1')
  }
  function fight(zone) {
    const e = northLord(w, zone)
    assert.ok(e)
    assert.equal(e.hp, e.maxHp)
    let warned = false
    for (let n = 0; n < 2000 && northLord(w, zone); n++) {
      const b = northLord(w, zone)
      const s = zone === 1 ? w.norrveil.abbey : w.norrveil.meridian
      const danger = ['wake', 'chord', 'dive'].includes(s.phase)
      const middle = zone === 1 ? ABBEY : MERIDIAN
      const dodge = danger && Math.abs(p.x - middle - 16 * (s.lane - 1)) < 9
      if (danger) warned = true
      const target = danger ? (s.lane === 1 ? middle - 9 : middle) : b.x
      input({
        cast: (zone === 1 || s.phase === 'dive') && gap(b, p) < 13 ? fire() : undefined,
        x: dodge ? (s.lane === 0 ? 1 : -1) : Math.abs(target - p.x) > 0.35 ? target - p.x : 0,
        z: gap(b, p) > 6 ? b.z - p.z : 0,
      })
    }
    assert.ok(warned)
    assert.ok(!northLord(w, zone))
    assert.equal(p.northQuest, zone + 3)
    assert.ok(!w.completed && !w.won)
  }
  act(w, p, route)
  act(w, p, 'ice:0')
  for (const i of [1, 2, 3, 4, 6, 8, 7, 9]) walk(i)
  assert.ok(starSafe(w))
  assert.equal(p.northQuest, 3)
  fight(1)
  for (const i of [5, 10, 12, 13, 13]) walk(i)
  checkpoint()
  assert.equal(w.norrveil.lantern.carrier, p.id)
  for (const i of [14, 15]) walk(i)
  fight(2)
  for (const i of [11, 3]) walk(i)
  assert.equal(p.northQuest, 6)
  assert.equal(p.starMantle, true)
  assert.ok(p.kills >= 8)
  const earned = profileOf(p)
  act(w, p, 'north:3')
  assert.deepEqual(profileOf(p), earned)
  const before = join(createWorld(), 'copy', 'Rune', { ...earned, northQuest: 5 })
  assert.equal(p.power, before.power + 7)
  walk(0)
  checkpoint()
  assert.ok(atRidge(p))
  assert.ok(p.starMantle)
  assert.equal(p.northQuest, 6)
})

test('Legacy saves keep inventory and other expeditions. Personal saves cannot import combat credit or a mantle', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', {
    ...mage,
    northQuest: 99,
    starMantle: true,
    northRun: 1,
    eirnQuest: 4,
    sunQuest: 6,
  })
  assert.deepEqual([p.northQuest, p.northRun, p.starMantle], [0, 0, false])
  const prior = saveWorld(w)
  delete prior.world.norrveil
  for (const key of ['northQuest', 'northRun', 'starMantle']) delete prior.world.players.me[key]
  const restored = loadWorld(prior)
  assert.ok(restored)
  assert.deepEqual(profileOf(restored.players.me), profileOf(p))
  assert.equal(restored.players.me.power, p.power)
  assert.equal(restored.norrveil.organ, 0)
  assert.equal(restored.norrveil.lantern.carrier, '')
})

test('Simultaneous encounters preserve their own timers and reject mixed-up saves and duplicated guards', () => {
  const w = createWorld()
  const a = join(w, 'me', 'Rune', { ...mage, northQuest: 3 })
  const b = join(w, 'bard', 'Reed', { ...mage, northQuest: 4 })
  act(w, a, route)
  act(w, a, 'ice:0')
  play(w, a, 4)
  play(w, b, 10)
  assert.equal(w.enemies.filter((e) => e.frostGuard).length, 6)
  for (const i of [6, 8, 7, 9]) play(w, a, i)
  for (const i of [12, 13, 13, 14, 15]) play(w, b, i)
  leave(w, b.id)
  const saved = saveWorld(w)
  const loaded = loadWorld(saved)
  assert.ok(loaded)
  assert.deepEqual(loaded.norrveil, w.norrveil)
  for (const mutate of [
    (s) => (s.norrveil.organ = 2),
    (s) => (s.norrveil.renew = [1, 2, -1]),
    (s) => (s.norrveil.abbey.phase = 'dive'),
    (s) => (s.norrveil.meridian.lane = 3),
    (s) => (s.norrveil.meridian.remaining = Infinity),
    (s) => (s.norrveil.meridian.fighting = false),
    (s) => (s.norrveil.lantern.carrier = 'me'),
    (s) => (s.norrveil.lantern.nearest = 1),
    (s) => s.enemies.push({ ...s.enemies.find((e) => e.northBoss) }),
    (s) => s.enemies.push({ ...s.enemies.find((e) => e.frostGuard) }),
    (s) => delete s.norrveil,
  ]) {
    const checkpoint = saveWorld(w)
    mutate(checkpoint.world)
    assert.equal(loadWorld(checkpoint), null)
  }
  a.safe = 60
  seconds(w, 46)
  assert.ok(northLord(w, 1))
  assert.equal(northLord(w, 2), undefined)
  assert.equal(w.norrveil.meridian.phase, 'idle')
  assert.equal(b.northQuest, 4)
})

test('Credit expires on a new run. Spectators and disconnected attackers receive no boss rewards', () => {
  const w = createWorld()
  const a = join(w, 'me', 'Rune', { ...mage, northQuest: 3 })
  const b = join(w, 'bard', 'Reed', { ...mage, northQuest: 3 })
  for (const i of [6, 8, 7, 9]) play(w, a, i)
  step(w, { me: { cast: 4, auto: true } })
  assert.equal(a.northRun, 1)
  leave(w, a.id)
  const before = profileOf(a)
  at(b, 9)
  northLord(w, 1).hp = 1
  step(w, { bard: { cast: 4, auto: true } })
  assert.equal(b.northQuest, 4)
  assert.equal(b.kills, 1)
  assert.deepEqual(profileOf(a), before)
  assert.ok(!b.armors.includes(3))
  play(w, b, 9)
  assert.equal(northLord(w, 1), undefined)
  seconds(w, 61)
  play(w, b, 9)
  assert.equal(w.norrveil.abbey.run, 2)
  const returning = resumeHero(w, a.id, a)
  assert.equal(returning.northRun, 0)
  northLord(w, 1).hp = 1
  step(w, { bard: { cast: 4, auto: true } })
  assert.equal(b.northQuest, 4)
  assert.equal(b.kills, 2)
  assert.deepEqual(profileOf(returning), before)
  assert.ok(!w.completed && !w.won)
})

test('A frost signature cannot interrupt a shielded expedition boss or claim an assist', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', { ...mage, northQuest: 4, school: 'ice' })
  for (const i of [12, 13, 13, 14, 15]) play(w, p, i)
  const boss = northLord(w, 2)
  p.z = boss.z + 5
  act(w, p, 'ultimate')
  assert.equal(boss.frozen, 0)
  assert.equal(boss.hp, boss.maxHp)
  assert.equal(p.northRun, 0)
  assert.equal(p.signatureCd, 0)
  seconds(w, 8)
  assert.equal(w.norrveil.meridian.phase, 'dive')
  act(w, p, 'ultimate')
  assert.ok(boss.frozen > 0)
  assert.ok(boss.hp < boss.maxHp)
  assert.equal(p.northRun, -w.norrveil.meridian.run)
})
