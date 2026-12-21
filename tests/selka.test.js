import { realmBroadcast } from '../src/server/realm-stream.js'
import { decodeEffects } from '../src/net/packed.js'
import { readState } from '../src/net/stream.js'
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
import { crossing } from '../src/expeditions/expedition-actions.js'
import { expeditionSpeed } from '../src/expeditions/expedition-state.js'
import {
  selkaAction,
  selkaCommand,
  selkaFight,
  selkaLord,
  selkaRewards,
  atGullwatch,
  nearReed,
} from '../src/expeditions/selka/selka.js'
import { SELKA, MILL, ROOT, cutter, reeds, waterPhase } from '../src/expeditions/selka/selka-plan.js'
import { pathTo } from '../src/world/paths.js'
import { shores } from '../src/client/atlas/far-shores.js'

const mage = { level: 29, talents: [9, 10, 9], weapons: [5], armors: [5], version: 2 }
const gap = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
const act = (w, p, action) => step(w, { [p.id]: { action } })
const place = (p, { x, z }) => Object.assign(p, { x, z })
const at = (p, i) => place(p, reeds[i])
const use = (w, p, i) => act(w, at(p, i), selkaCommand(w, i))
function seconds(w, n) {
  for (let i = 0; i < n; i++) step(w, {}, Math.min(1, n - i))
}

test('Both cutter berths, four dungeon doors and two lift platforms enforce travel and quest checks', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune')
  for (const a of ['river:0', 'river:1', ...[3, 4, 10, 11, 15, 16].map((i) => 'reed:' + i)]) {
    assert.ok(validAction(a), a)
    assert.ok(crossing(a), a)
  }
  for (const a of [
    'river:01',
    'river:2',
    'reed:-1',
    'reed:01',
    'reed:17',
    'reed:0',
    'reed:3:7',
    'reed:6',
    'reed:13:00',
    'reed:14:2:1',
  ]) {
    assert.ok(!validAction(a), a)
  }
  act(w, p, 'river:0')
  assert.equal(p.x, 0)
  place(p, cutter).combat = 1
  act(w, p, 'river:0')
  assert.ok(atGullwatch(p))
  seconds(w, 2)
  act(w, p, 'river:0')
  assert.ok(nearReed(p, 0))
  act(w, p, 'reed:1')
  assert.equal(p.selkaQuest, 0)
  for (const i of [2, 3, 5, 8, 9, 10, 12, 15, 16]) {
    use(w, p, i)
    assert.ok(nearReed(p, i))
  }
  assert.equal(p.selkaQuest, 0)
  assert.ok(!selkaLord(w, 1) && !selkaLord(w, 2))
  act(w, at(p, 0), 'river:1')
  assert.ok(atGullwatch(p))
  assert.equal(p.scrolls[0], 2)
})

test('Rising water slows lower paths during flood, never the main trail or dungeon floor', () => {
  const path = { x: SELKA + 16, z: 0 }
  assert.deepEqual([0, 74.9, 75, 89.9, 90, 119.9, 120].map(waterPhase), [
    'low',
    'low',
    'rising',
    'rising',
    'flood',
    'flood',
    'low',
  ])
  const speed = expeditionSpeed({ x: SELKA, z: 0 }, 0)
  assert.ok(expeditionSpeed(path, 104) < speed)
  assert.equal(expeditionSpeed({ x: SELKA, z: 0 }, 104), speed)
  assert.equal(expeditionSpeed({ x: MILL, z: 0 }, 104), speed)
})

test('Different mages must take the first two cues, expired handoffs recover solo and old taps cannot drain a fresh pit', () => {
  const w = createWorld()
  const a = join(w, 'me', 'Rune', { ...mage, selkaQuest: 2 })
  const b = join(w, 'b', 'Reed', { ...mage, selkaQuest: 2 })
  at(b, 7)
  use(w, a, 5)
  const s = selkaFight(w, 1)
  assert.ok(s.duo)
  const first = selkaCommand(w, 6)
  use(w, a, 6)
  const drain = selkaCommand(w, 7)
  assert.equal(s.phase, 'drain')
  use(w, a, 7)
  assert.equal(s.phase, 'drain')
  leave(w, b.id)
  at(a, 5)
  const hp = a.hp
  seconds(w, 4.1)
  assert.equal(s.phase, 'warning')
  assert.equal(a.hp, hp)
  seconds(w, 2)
  assert.ok(a.hp < hp)
  assert.equal(s.phase, 'rest')
  seconds(w, 3)
  assert.equal(s.phase, 'inlet')
  assert.ok(!s.duo)
  act(w, at(a, 6), first)
  assert.equal(s.phase, 'inlet')
  use(w, a, 6)
  act(w, at(a, 7), drain)
  assert.equal(s.phase, 'drain')
  // An extra solo lever operates the opposite wheel at the inlet.
  use(w, a, 6)
  assert.equal(s.phase, 'strike')
  const boss = selkaLord(w, 1)
  step(w, { me: { cast: 4, auto: true } })
  assert.ok(boss.hp < boss.maxHp)
  at(a, 4)
  seconds(w, 46)
  assert.ok(!selkaLord(w, 1))
  assert.equal(s.phase, 'idle')
})

test('An idle spectator cannot block the next attempt after a failed handoff', () => {
  const w = createWorld()
  const a = join(w, 'me', 'Rune', { ...mage, selkaQuest: 2 })
  const b = join(w, 'b', 'Reed', { ...mage, selkaQuest: 2 })
  at(b, 7)
  use(w, a, 5)
  const s = selkaFight(w, 1)
  use(w, a, 6)
  assert.ok(s.duo && s.phase === 'drain')
  seconds(w, 9.1)
  assert.equal(s.phase, 'inlet')
  assert.equal(s.duo, false)
  use(w, a, 6)
  use(w, a, 6)
  assert.equal(s.phase, 'strike')
  seconds(w, 5.1)
  assert.ok(s.duo)
})

test('Both openings follow the Atlas score, charge no mana for controls and ignore protected hits', () => {
  for (const zone of [1, 2]) {
    const plan = shores[0].stops[2 * zone - 1]
    const w = createWorld()
    const p = join(w, 'me', 'Rune', { ...mage, selkaQuest: 6 })
    const start = zone === 1 ? 5 : 12
    use(w, p, start)
    const s = selkaFight(w, zone)
    const boss = selkaLord(w, zone)
    assert.equal(boss.name, plan.boss)
    step(w, { me: { cast: 4, auto: true } })
    assert.equal(boss.hp, boss.maxHp)
    const mp = p.mp
    for (const cue of plan.cues) {
      assert.ok(Math.abs(s.remaining - cue.seconds) < 0.1)
      if (cue.slot === 2) break
      use(w, p, start + 1)
    }
    assert.ok(p.mp >= mp)
    assert.equal(s.phase, 'strike')
    assert.equal(w.enemies.filter((e) => e.selkaBoss).length, 1)
  }
})

test('A solo mage walks Reedcross and Highweir, defeats both full-health bosses and rides the restored shortcut home', () => {
  let w = createWorld()
  let p = join(w, 'me', 'Rune', mage)
  const input = (data) => {
    const action = p.hp < p.maxHp * 0.65 && !p.potionCd ? 'potion' : undefined
    step(w, { me: { auto: true, action, ...data } }, 0.05)
    assert.ok(p.hp > 0, 'fell at ' + p.x + ', ' + p.z)
  }
  const fire = () => [4, 1, 0].find((i) => !p.cd[i] && p.mp >= [0, 19, 0, 14, 42][i])
  const checkpoint = () => {
    w = loadWorld(saveWorld(w))
    assert.ok(w)
    p = w.players.me
  }
  const guards = () => w.enemies.some((e) => e.selkaPack != null && gap(e, p) < 11)
  function walk(i) {
    const goal = reeds[i]
    const path = pathTo(p, goal, 1.5)
    assert.ok(path, 'No path to ' + goal.name + ' from ' + p.x + ', ' + p.z)
    for (const point of path) {
      for (let ticks = 0; gap(point, p) > 0.22; ticks++) {
        assert.ok(ticks < 1200, 'path blocked to ' + goal.name + ' at ' + p.x + ',' + p.z)
        const scale = Math.max(0.95, gap(point, p))
        input({ x: (point.x - p.x) / scale, z: (point.z - p.z) / scale, cast: guards() ? fire() : undefined })
      }
    }
    assert.ok(nearReed(p, i), goal.name)
    for (let n = 0; n < 150 && guards(); n++) input({ cast: fire() })
    if (crossing(selkaCommand(w, i))) seconds(w, 6)
    assert.ok(selkaAction(w, p, i), 'No interaction at ' + goal.name + ' during stage ' + p.selkaQuest)
    act(w, p, selkaCommand(w, i))
  }
  function fight(zone) {
    const boss = selkaLord(w, zone)
    assert.equal(boss.hp, boss.maxHp)
    const wheel = zone === 1 ? 6 : 13
    walk(wheel)
    checkpoint()
    for (let n = 0; n < 20 && selkaLord(w, zone); n++) {
      const s = selkaFight(w, zone)
      for (let j = 0; j < 3 && s.phase !== 'strike'; j++) walk(wheel)
      assert.equal(s.phase, 'strike')
      while (s.phase === 'strike') input({ cast: fire() })
    }
    assert.ok(!selkaLord(w, zone))
    assert.equal(p.selkaQuest, zone === 1 ? 3 : 6)
    assert.ok(!w.completed && !w.won)
  }
  place(p, cutter)
  act(w, p, 'river:0')
  for (const i of [1, 2, 3, 5]) walk(i)
  fight(1)
  for (const i of [4, 8, 9, 10, 12]) walk(i)
  fight(2)
  for (const i of [11, 16, 0]) walk(i)
  checkpoint()
  assert.ok(atGullwatch(p))
  assert.equal(p.selkaQuest, 6)
  assert.ok(!p.eirnQuest && !p.northQuest)
  assert.ok(p.kills >= 6)
})

test('Legacy saves, validated encounter timers and durable quest credit survive reload', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', { ...mage, northQuest: 6, selkaQuest: 2 })
  const prior = saveWorld(w)
  delete prior.world.selka
  delete prior.world.players.me.selkaQuest
  const loaded = loadWorld(prior)
  assert.equal(loaded.players.me.selkaQuest, 0)
  assert.ok(loaded.players.me.starMantle)
  assert.equal(loaded.selka.vault.phase, 'idle')
  use(w, p, 5)
  use(w, p, 6)
  const next = loadWorld(saveWorld(w))
  assert.deepEqual(next.selka, w.selka)
  assert.equal(next.players.me.selkaRun, w.selka.mill.run)
  const profile = profileOf(p)
  assert.equal(profile.selkaQuest, 2)
  assert.ok(!('selkaRun' in profile))
  leave(w, p.id)
  assert.equal(resumeHero(w, p.id, p).selkaRun, w.selka.mill.run)
  for (const edit of [
    (s) => delete s.selka,
    (s) => (s.selka.mill.nonce = 0),
    (s) => (s.selka.mill.remaining = 5),
    (s) => (s.selka.mill.phase = 'gate'),
    (s) => (s.selka.mill.first = ''),
    (s) => (s.selka.vault.fighting = true),
    (s) => (s.selka.renew = [0, 0, -1]),
    (s) => (selkaLord(s, 1).x = ROOT),
    (s) => s.enemies.push({ ...selkaLord(s, 1) }),
  ]) {
    const save = saveWorld(w)
    edit(save.world)
    assert.equal(loadWorld(save), null, edit.toString())
  }
})

test('A control alone earns quest credit. Spectators, dead mages and repeat clears cannot collect a first reward', () => {
  const w = createWorld()
  const add = (id) => join(w, id, id, { ...mage, selkaQuest: 2 })
  const a = add('a'),
    b = add('b'),
    c = add('c'),
    d = add('d')
  at(b, 7)
  at(c, 5)
  at(d, 6)
  use(w, a, 5)
  use(w, d, 6)
  use(w, b, 7)
  d.hp = 0
  selkaLord(w, 1).hp = 1
  step(w, { a: { cast: 4, auto: true } })
  assert.deepEqual(
    [a, b, c, d].map((p) => p.selkaQuest),
    [3, 3, 2, 2],
  )
  assert.deepEqual(
    [a, b, c, d].map((p) => p.kills),
    [1, 1, 0, 0],
  )
  assert.ok(!selkaAction(w, a, 5))
  const gold = a.gold
  use(w, a, 5)
  assert.equal(a.gold, gold)
  w.time = w.selka.mill.until
  use(w, a, 5)
  use(w, a, 6)
  use(w, b, 7)
  b.cd[4] = 0
  selkaLord(w, 1).hp = 1
  const events = step(w, { b: { cast: 4, auto: true } })
  assert.equal(a.kills, 2)
  assert.ok(a.gold > gold)
  assert.ok(!events.some((e) => e.name === 'The Drowned Mill · complete'))
  assert.ok(!w.completed && !w.won)
  assert.equal(selkaRewards.length, 4)
})

test('Packed and legacy clients only receive the active handoff for their room', () => {
  const world = createWorld()
  world.publicRealm = true
  const room = { world }
  const add = (id, i) => {
    const hero = join(world, id, id, { ...mage, selkaQuest: 6 })
    at(hero, i)
    return { hero, id, packed: true }
  }
  const mill = add('mill', 5),
    vault = add('vault', 12),
    road = add('road', 1)
  use(world, mill.hero, 5)
  use(world, vault.hero, 12)
  use(world, mill.hero, 6)
  use(world, vault.hero, 13)
  function receive(send, peer, legacy) {
    const packet = JSON.parse(send(peer, legacy))
    decodeEffects(packet)
    peer.view = readState(peer.view, packet, peer.id)
    return peer.view.selka
  }
  for (const legacy of [false, true]) {
    const send = realmBroadcast(room, [])
    for (const peer of [mill, vault, road]) {
      const { mill: m, vault: v } = receive(send, peer, legacy)
      assert.equal(m.first, peer === mill ? 'mill' : '')
      assert.equal(v.first, peer === vault ? 'vault' : '')
      assert.equal(m.phase, peer === mill ? 'drain' : 'idle')
      assert.equal(v.phase, peer === vault ? 'gate' : 'idle')
    }
  }
  const traveller = add('traveller', 6)
  assert.equal(receive(realmBroadcast(room, []), traveller, false).mill.phase, 'drain')
  at(traveller.hero, 14)
  const frame = receive(realmBroadcast(room, []), traveller, false)
  assert.equal(frame.mill.first, '')
  assert.equal(frame.vault.first, 'vault')
})
