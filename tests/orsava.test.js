import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createWorld,
  join,
  step,
  saveWorld,
  loadWorld,
  profileOf,
  validAction,
  leave,
  resumeHero,
} from '../src/core/sim.js'
import { WAYPOINTS } from '../src/world/places.js'
import { pathTo } from '../src/world/paths.js'
import { stops, ORSAVA, KILN, COURT, orsavaZone } from '../src/expeditions/orsava/orsava-plan.js'
import { nearStop, atScar, sunLord, guideSafe, mirrorsAligned, sunSpeed } from '../src/expeditions/orsava/orsava.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'

const scar = WAYPOINTS.findIndex((v) => v.name === 'The Red Scar')
const act = (w, p, action) => step(w, { [p.id]: { action } })
const gap = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
const at = (p, i) => Object.assign(p, { x: stops[i].x, z: stops[i].z })
const actAt = (w, p, i) => act(w, at(p, i), 'sun:' + i)
const starter = { level: 21, talents: [8, 6, 6], version: 2, armors: [4], weapons: [5] }
function seconds(w, n) {
  const events = []
  for (let t = 0; t < n; t++) events.push(...step(w, {}, Math.min(1, n - t)))
  return events
}

test('A level 1 mage can make a round trip, but commands cannot skip a quest or a gate', () => {
  const w = createWorld()
  const p = join(w, 'me', 'River')
  for (const action of ['barge:0', 'barge:1', ...stops.slice(1).map((_, i) => 'sun:' + (i + 1))])
    assert.equal(validAction(action), true, action)
  for (const action of ['barge:01', 'barge:2', 'sun:0', 'sun:6:1', 'sun:14', 'sun:01', 'sun:-1'])
    assert.equal(validAction(action), false, action)
  act(w, p, 'barge:0')
  assert.equal(p.x, 0)
  act(w, p, 'travel:' + scar)
  p.combat = 2
  act(w, p, 'barge:0')
  assert.ok(atScar(p))
  seconds(w, 3)
  act(w, p, 'barge:0')
  assert.ok(nearStop(p, 0))
  act(w, p, 'exit')
  act(w, p, 'sun:1')
  assert.equal(p.sunQuest, 0)
  assert.ok(nearStop(p, 0))
  seconds(w, 10)
  assert.equal(p.hp, p.maxHp)
  assert.equal(sunSpeed({ x: ORSAVA, z: 0 }, 5), 5.8)
  assert.equal(sunSpeed({ x: ORSAVA + 8, z: 0 }, 5), 4.15)
  for (const i of [4, 9]) {
    actAt(w, p, i)
    assert.equal(orsavaZone(p.x), 0)
  }
  actAt(w, p, 1)
  assert.equal(p.sunQuest, 1)
  actAt(w, p, 2)
  assert.equal(p.sunQuest, 1)
  assert.equal(guideSafe(w), false)
  act(w, at(p, 0), 'barge:1')
  assert.ok(atScar(p))
  assert.equal(p.scrolls[0], 2)
})

test('A solo mage walks the Glass Road, completes both full-health bosses and returns to Iven once', () => {
  let w = createWorld()
  let p = join(w, 'me', 'Sol', starter)
  const input = (data) => {
    const action = p.hp < p.maxHp * 0.62 && !p.potionCd ? 'potion' : undefined
    step(w, { me: { auto: true, action, ...data } }, 0.05)
    assert.ok(p.hp > 0, 'fell near ' + p.x + ', ' + p.z)
  }
  function fire() {
    return [4, 1, 0].find((i) => !p.cd[i] && p.mp >= [0, 19, 0, 14, 42][i])
  }
  function walk(i) {
    const goal = stops[i]
    const path = pathTo(p, goal, 1.5)
    assert.ok(path, goal.name)
    for (const waypoint of path) {
      for (let tick = 0; gap(p, waypoint) > 0.22; tick++) {
        assert.ok(tick < 800, 'path blocked on way to ' + goal.name)
        const cast = w.enemies.some((e) => e.mirrorHound && gap(e, p) < 11) ? fire() : undefined
        const scale = Math.max(0.95, gap(p, waypoint))
        input({ x: (waypoint.x - p.x) / scale, z: (waypoint.z - p.z) / scale, cast })
      }
    }
    assert.ok(nearStop(p, i))
    if (i === 2) for (let n = 0; !guideSafe(w) && n < 100; n++) input({ cast: fire() })
    if ([4, 5, 9, 10].includes(i)) seconds(w, 6)
    act(w, p, i ? 'sun:' + i : 'barge:1')
  }
  function checkpoint() {
    w = loadWorld(saveWorld(w))
    p = w.players.me
  }
  const fight = (zone) => {
    const initial = sunLord(w, zone)
    assert.ok(initial)
    assert.equal(initial.hp, initial.maxHp)
    let held = false
    for (let n = 0; n < 1600 && sunLord(w, zone); n++) {
      const boss = sunLord(w, zone)
      const { kiln, court } = w.orsava
      const charging = zone === 2 && !court.open
      const goal = charging ? stops[court.anchor + 12] : boss
      const d = gap(p, goal)
      if (charging && d < 2 && !p.tether) {
        act(w, p, 'sun:' + (court.anchor + 12))
        checkpoint()
        assert.ok(p.tether)
        held = true
      }
      const toward = d > (charging ? 2 : 6)
      const dodge = zone === 1 && kiln.echo > 0 && Math.abs(p.x - (KILN + 10 * (kiln.lane - 1))) < 5.5
      input({
        cast: !charging && d <= 13 ? fire() : undefined,
        x: dodge ? (kiln.lane === 2 ? -1 : 1) : toward ? goal.x - p.x : 0,
        z: toward ? goal.z - p.z : 0,
      })
    }
    if (zone === 2) assert.ok(held)
    assert.equal(sunLord(w, zone), undefined)
    assert.equal(p.sunQuest, 3 + zone)
    assert.ok(!w.won && !w.completed)
  }
  act(w, p, 'travel:' + scar)
  act(w, p, 'barge:0')
  for (const i of [1, 2, 3, 4, 6, 6]) walk(i)
  assert.equal(p.sunQuest, 3)
  checkpoint()
  assert.deepEqual(w.orsava.mirrors, [2, 0])
  for (const i of [7, 7, 8]) walk(i)
  assert.ok(mirrorsAligned(w))
  fight(1)
  for (const i of [5, 9, 11]) walk(i)
  fight(2)
  for (const i of [10, 1]) walk(i)
  assert.equal(p.sunQuest, 6)
  assert.ok(p.sunMantle)
  assert.ok(p.kills >= 8)
  const earned = profileOf(p)
  act(w, p, 'sun:1')
  assert.deepEqual(profileOf(p), earned)
  const before = join(createWorld(), 'copy', 'Sol', { ...earned, sunQuest: 5 })
  assert.equal(p.power, before.power + 6)
  walk(0)
  checkpoint()
  assert.ok(atScar(p))
  assert.equal(p.sunQuest, 6)
  assert.ok(p.sunMantle)
})

test('A reflected spell locks its lane, survives reload and cannot damage its caster twice or mint a kill', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Sol', { ...starter, sunQuest: 3 })
  actAt(w, p, 8)
  assert.equal(sunLord(w, 1), undefined)
  for (const i of [6, 6, 7, 7, 8]) actAt(w, p, i)
  const boss = sunLord(w, 1)
  boss.frozen = 20
  p.safe = 0
  p.x = KILN - 9
  step(w, { me: { cast: 1, auto: true } })
  seconds(w, 2.3)
  const s = w.orsava.kiln
  assert.ok(s.echo > 2)
  assert.equal(s.spell, 1)
  assert.equal(s.lane, 0)
  p.x = KILN + 9
  step(w, { me: { cast: 4, auto: true } })
  assert.equal(s.spell, 1)
  assert.equal(s.lane, 0)
  const checkpoint = saveWorld(w)
  const clone = loadWorld(checkpoint)
  assert.deepEqual(clone.orsava, w.orsava)
  p.x = KILN - 9
  for (const [world, hits] of [
    [w, 1],
    [clone, 0],
  ]) {
    const events = seconds(world, 3)
    assert.equal(events.filter((e) => e.type === 'hit' && e.id === 'me').length, hits)
    assert.equal(events.filter((e) => e.type === 'fire' && e.id === boss.id).length, 4)
    assert.equal(world.players.me.kills, 0)
    assert.ok(world.orsava.kiln.next > 0)
    assert.equal(world.drops.length, 0)
  }
})

test('Azra ignores damage through the cage, alternates anchors on failure and credits only living participants', () => {
  const w = createWorld()
  const add = (id) => join(w, id, id, { ...starter, sunQuest: 4 })
  const a = add('A'),
    b = add('B'),
    bystander = add('C')
  at(bystander, 11)
  actAt(w, a, 11)
  actAt(w, b, 13)
  assert.equal(b.tether, false)
  const boss = sunLord(w, 2)
  const s = w.orsava.court
  Object.assign(a, { x: COURT, z: -40 })
  step(w, { A: { cast: 2 } })
  assert.equal(boss.hp, boss.maxHp)
  assert.equal(boss.frozen, 0)
  assert.equal(a.sunRun, 0)
  actAt(w, b, 12)
  assert.equal(b.tether, true)
  const previous = structuredClone(b)
  leave(w, b.id)
  const fail = seconds(w, 7.1)
  assert.equal(s.anchor, 1)
  assert.equal(s.held, false)
  assert.equal(fail.filter((e) => e.type === 'hit' && e.id === a.id).length, 1)
  const ally = resumeHero(w, 'B', previous)
  assert.equal(ally.tether, false)
  actAt(w, ally, 13)
  ally.z += 4
  step(w)
  assert.equal(ally.tether, false)
  actAt(w, ally, 13)
  const fixed = [ally.x, ally.z]
  seconds(w, 7)
  assert.ok(s.open > 13)
  assert.deepEqual([ally.x, ally.z], fixed)
  assert.equal(ally.sunRun, -s.run)
  assert.equal(ally.tether, false)
  boss.hp = 1
  step(w, { A: { cast: 2 } })
  assert.equal(s.fighting, false)
  assert.equal(a.sunQuest, 5)
  assert.equal(ally.sunQuest, 5)
  assert.equal(bystander.sunQuest, 4)
  assert.equal(bystander.kills, 0)
  assert.equal(ally.kills, 1)
  assert.ok(!w.won && !w.completed)
  actAt(w, a, 11)
  assert.equal(s.fighting, false)
  seconds(w, 91)
  actAt(w, a, 11)
  assert.equal(s.fighting, true)
  assert.equal(s.run, 2)
  assert.notEqual(ally.sunRun, -s.run)
})

test('Both dungeons run at once, disconnect resets only the deserted fight and legacy saves adopt the new continent', () => {
  const w = createWorld()
  const a = join(w, 'me', 'Terra', { ...starter, sunQuest: 3 })
  const q = join(w, 'moon', 'Moon', { ...starter, sunQuest: 4 })
  for (const i of [6, 6, 7, 7, 8]) actAt(w, a, i)
  actAt(w, q, 11)
  assert.ok(sunLord(w, 1) && sunLord(w, 2))
  leave(w, q.id)
  a.safe = 60
  seconds(w, 46)
  assert.equal(sunLord(w, 2), undefined)
  assert.ok(sunLord(w, 1))
  assert.ok(loadWorld(saveWorld(w)))
  for (const mutate of [
    (s) => {
      s.mirrors[1] = -1
    },
    (s) => {
      s.kiln.fighting = false
    },
    (s) => {
      s.kiln.echo = 3.5
    },
    (s) => {
      s.court.turn = Infinity
    },
    (s) => {
      s.court.held = true
    },
    (s) => {
      s.renew = [1]
    },
  ]) {
    const snap = saveWorld(w)
    mutate(snap.world.orsava)
    assert.equal(loadWorld(snap), null)
  }
  const old = createWorld()
  join(old, 'me', 'Terra', { ...starter, eirnQuest: 3 })
  const legacy = saveWorld(old)
  delete legacy.world.orsava
  delete legacy.world.players.me.sunQuest
  const restored = loadWorld(legacy)
  assert.equal(restored.players.me.sunQuest, 0)
  assert.equal(restored.players.me.eirnQuest, 3)
  assert.ok(!restored.orsava.kiln.fighting && !restored.orsava.court.fighting)
})

test('Orsava effects and enemies stay in their own rooms, while compact clients share appearance only', () => {
  for (const count of [3, 70]) {
    const w = createWorld()
    const room = { world: w, byId: new Map() }
    const a = join(w, 'A', 'Silver', { ...starter, sunQuest: 3 })
    const b = join(w, 'B', 'Copper', { ...starter, sunQuest: 6 })
    b.darkElf = true
    const c = join(w, 'C', 'Tin', starter)
    for (let i = 3; i < count; i++) join(w, 'p' + i, 'Other')
    for (const id of Object.keys(w.players)) room.byId.set(id, { profile: { friends: [] } })
    const x = { id: a.id, packed: true },
      y = { id: b.id },
      z = { id: c.id }
    const next = (send, peer, before) => readState(before, JSON.parse(send(peer)), peer.id)
    const start = next(realmBroadcast(room, []), x)
    assert.equal(start.orsava, undefined)
    for (const i of [6, 6, 7, 7, 8]) actAt(w, a, i)
    actAt(w, b, 11)
    const events = step(w, { A: { cast: 0, auto: true } })
    const send = realmBroadcast(room, events)
    const kiln = next(send, x, start)
    assert.ok(sunLord(kiln, 1))
    assert.ok(!sunLord(kiln, 2))
    assert.equal(kiln.bolts.length, 1)
    assert.equal(kiln.orsava.court.turn, w.orsava.court.turn)
    const court = next(send, y)
    assert.ok(sunLord(court, 2))
    assert.ok(!sunLord(court, 1))
    assert.equal(court.bolts.length, 0)
    const vale = next(send, z)
    assert.equal(vale.orsava, undefined)
    assert.equal(vale.bolts.length, 0)
    assert.ok(!vale.enemies.some((e) => e.sunBoss))
    at(a, 11)
    const shared = next(realmBroadcast(room, []), x, kiln)
    assert.equal(shared.players.B.sunQuest, undefined)
    assert.equal(shared.players.B.sunMantle, true)
    assert.equal(shared.players.B.darkElf, true)
    assert.equal(shared.players.B.sunRun, undefined)
    Object.assign(a, { x: 0, z: 0 })
    const back = next(realmBroadcast(room, []), x, shared)
    assert.ok(!back.orsava)
    assert.ok(!back.enemies.some((e) => e.sunBoss))
  }
})
