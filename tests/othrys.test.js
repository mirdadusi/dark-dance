import { realmBroadcast } from '../src/server/realm-stream.js'
import { decodeEffects } from '../src/net/packed.js'
import { readState } from '../src/net/stream.js'
import {
  othrysAction,
  othrysCommand,
  othrysFight,
  othrysLord,
  othrysHazard,
  othrysRewards,
  atYewbridge,
  nearStation,
} from '../src/expeditions/othrys/othrys.js'
import { roots } from '../src/expeditions/mireth/mireth-plan.js'
import { lines } from '../src/expeditions/avara/avara-plan.js'
import { pathTo, walkGuide, followGuide } from '../src/world/paths.js'
import { horizons } from '../src/client/atlas/new-horizons.js'
const gap = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
const use = (w, p, i) => act(w, at(p, i), othrysCommand(w, i))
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
import { crossing } from '../src/expeditions/expedition-actions.js'
import {
  OTHRYS,
  FORGE,
  AXIS,
  chart,
  rail,
  stations,
  starfallAt,
  impactsAt,
  sheltered,
} from '../src/expeditions/othrys/othrys-plan.js'
const mage = { level: 61, talents: [20, 20, 20], weapons: [5], armors: [5], version: 2 }
const place = (p, { x, z }) => Object.assign(p, { x, z })
const at = (p, i) => place(p, stations[i])
const act = (w, p, action) => step(w, { [p.id]: { action } })
function seconds(w, n) {
  for (let i = 0; i < n; i++) step(w, {}, Math.min(1, n - i))
}
test('The cliff railway works for first visitors both ways and rejects remote, combat and forged crossings', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', mage)
  for (const a of ['rail:0', 'rail:1', ...[3, 4, 10, 11, 15, 16].map((i) => 'cog:' + i)]) {
    assert.ok(validAction(a), a)
    assert.ok(crossing(a), a)
  }
  for (const i of [1, 5, 8, 12, 17, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29]) {
    assert.ok(validAction('cog:' + i))
    assert.equal(crossing('cog:' + i), false)
  }
  for (const a of [
    'rail:2',
    'rail:01',
    'cog:0',
    'cog:2',
    'cog:9',
    'cog:18',
    'cog:30',
    'cog:6',
    'cog:6:01',
    'cog:7:1\n',
    'cog:1:1',
    'cog:13:9007199254740992',
  ])
    assert.ok(!validAction(a), a)
  const gold = p.gold
  act(w, p, 'rail:0')
  assert.equal(p.x, 0)
  place(p, rail).combat = 1
  act(w, p, 'rail:0')
  assert.equal(p.x, rail.x)
  seconds(w, 1)
  act(w, p, 'rail:0')
  assert.equal(p.x, OTHRYS)
  for (const i of [3, 5, 8, 10, 12, 15, 16, 17, 19]) {
    act(w, at(p, i), 'cog:' + i)
    assert.equal(p.x, stations[i].x)
  }
  act(w, at(p, 0), 'rail:1')
  assert.equal(p.x, rail.x)
  assert.equal(p.z, rail.z)
  assert.equal(p.gold, gold)
  assert.equal(p.mirethQuest, 0)
  assert.equal(p.othrysQuest, 0)
})

test('A solo mage walks the full 1,440 m through Chalkhaven and Redwatch, defeats both full-health bosses and takes the express car home', () => {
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
  const guards = () => w.enemies.some((e) => e.othrysPack != null && gap(e, p) < 11)
  function walk(i) {
    const goal = stations[i]
    const path = pathTo(p, goal, 1.5)
    assert.ok(path, 'No path to ' + goal.name + ' from ' + p.x + ', ' + p.z)
    for (const point of path) {
      for (let ticks = 0; gap(point, p) > 0.22; ticks++) {
        assert.ok(ticks < 2600, 'path blocked to ' + goal.name + ' at ' + p.x + ',' + p.z)
        const scale = Math.max(0.95, gap(point, p))
        input({ x: (point.x - p.x) / scale, z: (point.z - p.z) / scale, cast: guards() ? fire() : undefined })
      }
    }
    assert.ok(nearStation(p, i), goal.name)
    for (let n = 0; n < 150 && guards(); n++) input({ cast: fire() })
    if (crossing(othrysCommand(w, i))) seconds(w, 6)
    assert.ok(othrysAction(w, p, i), 'No interaction at ' + goal.name + ' during stage ' + p.othrysQuest)
    act(w, p, i === 2 ? 'cog:25' : i === 9 ? 'cog:28' : othrysCommand(w, i))
    if (i === 2) act(w, p, 'cog:26')
  }
  function fight(zone) {
    const boss = othrysLord(w, zone)
    assert.equal(boss.hp, boss.maxHp)
    const lever = zone === 1 ? 6 : 13
    walk(lever)
    checkpoint()
    for (let n = 0; n < 20 && othrysLord(w, zone); n++) {
      const s = othrysFight(w, zone)
      for (let j = 0; j < 6 && s.phase !== 'strike'; j++) {
        seconds(w, 0.65)
        walk(lever)
      }
      assert.equal(s.phase, 'strike')
      while (s.phase === 'strike') input({ cast: fire() })
    }
    assert.ok(!othrysLord(w, zone))
    assert.equal(p.othrysQuest, zone === 1 ? 3 : 6)
    assert.ok(!w.completed && !w.won)
  }
  place(p, rail)
  act(w, p, 'rail:0')
  for (const i of [1, 2, 3, 5]) walk(i)
  fight(1)
  for (const i of [4, 8, 9, 10, 12]) walk(i)
  fight(2)
  for (const i of [11, 17, 16, 0]) walk(i)
  checkpoint()
  assert.ok(atYewbridge(p))
  assert.equal(p.othrysQuest, 7)
  // No earlier chapter or shortcut is required to finish. Walk back along
  // both continents and lay the chart over the original in Halion.
  for (const [goal, action] of [
    [roots[0], 'rush:1'],
    [lines[0], 'kite:1'],
    [chart, 'cog:19'],
  ]) {
    const guide = walkGuide(p, goal, 1.65, goal.name)
    assert.ok(guide)
    for (let i = 0; i < 5000; i++) {
      const move = followGuide(p, guide, i * 50)
      if (!move) break
      input(move)
    }
    assert.ok(gap(p, goal) <= 1.65, goal.name + ' from ' + p.x + ', ' + p.z)
    seconds(w, 6)
    act(w, p, action)
  }
  assert.equal(p.othrysQuest, 8)
  assert.ok(!p.eirnQuest && !p.northQuest && !p.lethraQuest)
  assert.ok(p.kills >= 6)
})

test('Othrys handoffs only reach packed and legacy clients inside the correct room', () => {
  const world = createWorld()
  world.publicRealm = true
  const room = { world }
  const add = (id, i) => {
    const hero = join(world, id, id, { ...mage, othrysQuest: 6 })
    at(hero, i)
    return { hero, id, packed: true }
  }
  const forge = add('forge', 5),
    axis = add('axis', 12),
    road = add('road', 1)
  use(world, forge.hero, 5)
  use(world, axis.hero, 12)
  use(world, forge.hero, 6)
  use(world, axis.hero, 13)
  function receive(send, peer, legacy) {
    const packet = JSON.parse(send(peer, legacy))
    decodeEffects(packet)
    peer.view = readState(peer.view, packet, peer.id)
    return peer.view.othrys
  }
  for (const legacy of [false, true]) {
    const send = realmBroadcast(room, [])
    for (const peer of [forge, axis, road]) {
      const { forge: m, axis: v } = receive(send, peer, legacy)
      assert.equal(m.first, peer === forge ? 'forge' : '')
      assert.equal(v.first, peer === axis ? 'axis' : '')
      assert.equal(m.phase, peer === forge ? 'turn' : 'idle')
      assert.equal(v.phase, peer === axis ? 'lock' : 'idle')
    }
  }
  const traveller = add('traveller', 6)
  assert.equal(receive(realmBroadcast(room, []), traveller, false).forge.phase, 'turn')
  at(traveller.hero, 13)
  const frame = receive(realmBroadcast(room, []), traveller, false)
  assert.equal(frame.forge.first, '')
  assert.equal(frame.axis.first, 'axis')
})
test('Both scores match the Atlas and reject unauthorized, stale and repeated inputs at each handoff', () => {
  for (const zone of [1, 2]) {
    const plan = horizons[2].stops[zone * 2 - 1]
    const w = createWorld()
    const altar = zone === 1 ? 5 : 12
    const [a, b] = ['me', 'other'].map((id) => at(join(w, id, id, { ...mage, othrysQuest: 5 }), altar))
    use(w, a, altar)
    const s = othrysFight(w, zone)
    const boss = othrysLord(w, zone)
    assert.equal(boss.name, plan.boss)
    assert.ok(s.duo)
    step(w, { me: { cast: 4, auto: true } })
    assert.equal(boss.hp, boss.maxHp)
    for (const [index, cue] of plan.cues.entries()) {
      assert.equal(s.phase, plan.phases[index])
      assert.ok(Math.abs(s.remaining - cue.seconds) < 0.15)
      if (cue.slot === 2) break
      const station = altar + 2 - cue.slot
      const nonce = s.nonce
      const repeated = othrysCommand(w, station)
      const operator = index % 2 === 0 ? a : b
      if (index % 2 === 1) {
        use(w, a, station)
        assert.equal(s.nonce, nonce)
        assert.equal(s.first, a.id)
      }
      use(w, operator, station)
      assert.notEqual(s.nonce, nonce)
      const accepted = s.nonce
      act(w, operator, repeated)
      assert.equal(s.nonce, accepted)
    }
    assert.equal(s.phase, 'strike')
    assert.equal(s.first, '')
    at(a, altar - 1)
    at(b, altar - 1)
    seconds(w, 46)
    assert.equal(s.phase, 'idle')
    assert.ok(!othrysLord(w, zone))
  }
})

test('At the recommended levels a pair can react to every cue and survive several exchanges', () => {
  for (const [zone, level, altar, opener, partner] of [
    [1, 57, 5, 6, 7],
    [2, 61, 12, 13, 14],
  ]) {
    const w = createWorld()
    const gear = {
      ...mage,
      level,
      weapon: 5,
      armor: 5,
      talents: [level - 35, 17, 17],
      othrysQuest: zone === 1 ? 2 : 5,
    }
    const a = join(w, 'a', 'Rune', gear)
    const b = at(join(w, 'b', 'Reed', gear), partner)
    use(w, a, altar)
    at(a, opener)
    const fight = othrysFight(w, zone)
    const score = horizons[2].stops[zone * 2 - 1]
    let windows = 0,
      waiting = 0
    for (let i = 0; i < 1800 && fight.fighting; i++) {
      const inputs = {}
      const strike = fight.phase === 'strike'
      if (strike) {
        for (const p of [a, b])
          inputs[p.id] = {
            auto: true,
            cast: [4, 1, 0].find((k) => !p.cd[k] && p.mp >= [0, 19, 0, 14, 42][k]),
            action: p.hp < p.maxHp * 0.55 && !p.potionCd ? 'potion' : undefined,
          }
      } else if (++waiting === 13) {
        assert.ok(fight.duo)
        const lead = score.phases.indexOf(fight.phase) % 2 === 0
        inputs[lead ? 'a' : 'b'] = { action: othrysCommand(w, lead ? opener : partner) }
        waiting = 0
      }
      step(w, inputs, 0.05)
      if (!strike && fight.phase === 'strike') windows++
      assert.ok(a.hp > 0 && b.hp > 0)
    }
    assert.ok(windows >= 2 && !othrysLord(w, zone))
    for (const p of [a, b]) {
      assert.equal(p.othrysQuest, gear.othrysQuest + 1)
      assert.equal(p.kills, 1)
    }
  }
})

test('Each practice score teaches both positions without affecting an active time limit, XP or credit', () => {
  for (const [zone, altar, score] of [
    [1, 5, [20, 21, 20]],
    [2, 12, [22, 23, 22, 23, 22, 23]],
  ]) {
    const w = createWorld()
    const p = join(w, 'me', 'Rune', { ...mage, othrysQuest: 5 })
    const q = join(w, 'q', 'Quill', { ...mage, othrysQuest: 5 })
    const { gold, xp } = p
    use(w, q, altar)
    const s = othrysFight(w, zone)
    const nonce = s.nonce
    use(w, p, score[1])
    assert.equal(p.drill, 0)
    for (const [n, i] of score.entries()) {
      use(w, p, i)
      assert.equal(p.drill, (n + 1) % score.length)
    }
    assert.equal(p.xp, xp)
    assert.equal(p.gold, gold)
    assert.equal(s.nonce, nonce)
    assert.equal(p.othrysRun, 0)
  }
})

test('The two-dimensional warning shelters match the stone ribs and spoke gap. A missed handoff permits a solo recovery', () => {
  for (const [zone, altar, center] of [
    [1, 5, FORGE],
    [2, 12, AXIS],
  ]) {
    const w = createWorld()
    const a = join(w, 'me', 'Rune', { ...mage, othrysQuest: 5 })
    const b = at(join(w, 'b', 'Vale', { ...mage, othrysQuest: 5 }), altar + 2)
    const s = othrysFight(w, zone)
    use(w, a, altar)
    use(w, a, altar + 1)
    assert.equal(s.first, a.id)
    for (const u of [-12, -8, -4, 0, 3, 6, 9])
      for (const z of [-64, -61, -50, -36, -32, -22, -20]) {
        const expected =
          zone === 1 ? Math.abs(Math.abs(u) - 5) <= 2.5 && Math.abs(z + 37) <= 2 : Math.hypot(u, z + 34) <= 3
        assert.equal(sheltered(u, z, zone), expected)
        assert.equal(othrysHazard({ x: center + u, z }, zone), !expected)
      }
    place(a, { x: center + (zone === 1 ? -5 : 0), z: zone === 1 ? -37 : -34 })
    at(b, zone === 1 ? 7 : 14)
    a.safe = b.safe = 0
    seconds(w, zone === 1 ? 3.1 : 5.1)
    assert.equal(s.phase, 'warning')
    assert.equal(b.hp, b.maxHp)
    seconds(w, 2)
    assert.equal(s.phase, 'rest')
    assert.equal(a.hp, a.maxHp)
    assert.ok(b.hp < b.maxHp)
    seconds(w, 3)
    assert.equal(s.duo, false)
    for (let i = 0; i < zone * 3; i++) use(w, a, altar + 1)
    assert.equal(s.phase, 'strike')
    seconds(w, s.remaining + 0.1)
    assert.ok(s.duo)
  }
})

test('The pre-Othrys profile keeps its old unlocks. Only a participant returning in the same live run keeps credit', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', { ...mage, othrysQuest: 5, avaraQuest: 8 })
  const old = saveWorld(w)
  delete old.world.othrys
  for (const field of ['othrysQuest', 'weights', 'othrysRun']) delete old.world.players.me[field]
  const restored = loadWorld(old)
  assert.equal(restored.players.me.avaraQuest, 8)
  assert.equal(restored.players.me.othrysQuest, 0)
  assert.equal(restored.players.me.weights, 0)
  const s = w.othrys.axis
  use(w, p, 12)
  for (let i = 0; i < 5; i++) use(w, p, 13)
  const save = saveWorld(w)
  assert.equal(s.phase, 'lockInner')
  assert.deepEqual(loadWorld(save).othrys, w.othrys)
  assert.equal(loadWorld(save).players.me.othrysRun, -s.run)
  assert.ok(!('othrysRun' in profileOf(p)))
  for (const corrupt of [
    (x) => delete x.othrys,
    (x) => (x.othrys.axis.first = ''),
    (x) => (x.othrys.axis.remaining = 3.1),
    (x) => (x.othrys.axis.nonce = x.serial + 1),
    (x) => (x.othrys.axis.phase = 'turn'),
    (x) => (x.othrys.renew[0] = -1),
    (x) => (othrysLord(x, 2).x = FORGE),
    (x) => x.enemies.push({ ...othrysLord(x, 2) }),
  ]) {
    const bad = structuredClone(save)
    corrupt(bad.world)
    assert.equal(loadWorld(bad), null, corrupt.toString())
  }
  leave(w, p.id)
  assert.equal(resumeHero(w, p.id, p).othrysRun, -s.run)
  leave(w, p.id)
  s.run++
  assert.equal(resumeHero(w, p.id, p).othrysRun, 0)
})

test('The two stones persist independently. A badly aligned wheel can be retried without another chapter payment', () => {
  assert.deepEqual(othrysRewards, [
    [285, 209236],
    [555, 555161],
    [460, 374132],
    [980, 1674891],
  ])
  for (const [first, last, flag] of [
    [25, 26, 2],
    [26, 25, 4],
  ]) {
    const w = createWorld()
    const a = join(w, 'me', 'Rune', mage),
      b = join(w, 'b', 'Vale', mage)
    const gold = a.gold
    use(w, a, 1)
    use(w, b, 1)
    act(w, a, 'cog:' + first)
    assert.equal(a.weights, 0, 'no remote additions')
    act(w, at(a, 2), 'cog:24')
    act(w, a, 'cog:' + first)
    act(w, a, 'cog:' + last)
    assert.equal(a.weights, 7)
    assert.equal(a.othrysQuest, 1)
    act(w, a, 'cog:' + last)
    act(w, a, 'cog:24')
    assert.equal(a.weights, flag)
    assert.equal(b.weights, 0)
    leave(w, b.id)
    const loaded = loadWorld(saveWorld(w))
    const p = loaded.players.me
    assert.equal(profileOf(p).weights, flag)
    for (let i = 0; i < 2; i++) act(loaded, p, 'cog:' + last)
    assert.equal(p.othrysQuest, 2)
    assert.equal(p.gold, gold + 285)
    assert.equal(p.weights, 0)
    p.othrysQuest = 3
    use(loaded, p, 8)
    use(loaded, p, 16)
    assert.ok(nearStation(p, 15))
    act(loaded, p, 'cog:28')
    assert.equal(p.othrysQuest, 4)
    for (const i of [27, 29]) {
      act(loaded, at(p, 9), 'cog:' + i)
      assert.equal(p.othrysQuest, 4)
    }
    for (let i = 0; i < 2; i++) act(loaded, p, 'cog:28')
    assert.equal(p.othrysQuest, 5)
    assert.equal(p.gold, gold + 745)
    use(loaded, p, 17)
    assert.equal(p.othrysQuest, 5)
    p.othrysQuest = 6
    use(loaded, p, 19)
    assert.equal(p.othrysQuest, 6)
    use(loaded, p, 17)
    act(loaded, at(p, 0), 'cog:19')
    assert.equal(p.othrysQuest, 7)
    const accepted = use(loaded, p, 19)
    assert.ok(accepted.some((e) => e.name === 'A Nail for the Sky · complete'))
    assert.ok(use(loaded, p, 19).every((e) => e.type !== 'quest'))
    assert.equal(p.othrysQuest, 8)
    assert.equal(p.gold, gold + 745)
  }
})

test('Only living contributors present at defeat receive Kharon credit, and a second battle still drops ordinary loot', () => {
  const w = createWorld()
  const [a, b, c, dead, gone] = ['a', 'b', 'c', 'dead', 'gone'].map((id) =>
    at(join(w, id, id, { ...mage, othrysQuest: 5 }), 12),
  )
  function clear() {
    othrysLord(w, 2).hp = 1
    a.cd[4] = 0
    return step(w, { a: { cast: 4, auto: true } })
  }
  function solve(operators) {
    use(w, a, 12)
    for (const operator of operators) {
      use(w, operator, 13)
      use(w, b, 14)
    }
  }
  solve([dead, gone, dead])
  at(gone, 11)
  dead.hp = 0
  const chapter = (events) => events.filter((e) => e.name === 'The Last Turn · complete')
  const paid = clear()
  assert.deepEqual(
    [a, b, c, dead, gone].map((p) => p.othrysQuest),
    [6, 6, 5, 5, 5],
  )
  assert.deepEqual(
    [a, b, c, dead, gone].map((p) => p.kills),
    [1, 1, 0, 0, 0],
  )
  assert.deepEqual(
    chapter(paid).map((e) => e.id),
    [a.id, b.id],
  )
  use(w, a, 12)
  assert.ok(!othrysLord(w, 2))
  w.time = w.othrys.axis.until
  solve([a, a, a])
  assert.equal(chapter(clear()).length, 0)
  assert.equal(b.kills, 2)
  assert.ok(!w.completed && !w.won)
})

test('Inara keeps the press imprint across a reload and the stone ribs shield a second mage from the same falling blow', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', { ...mage, othrysQuest: 2 })
  use(w, p, 5)
  use(w, p, 6)
  use(w, p, 6)
  at(p, 6).z = -33.75
  act(w, p, othrysCommand(w, 6))
  const shot = saveWorld(w)
  const loaded = loadWorld(shot)
  const actor = loaded.players.me
  const boss = othrysLord(loaded, 1)
  assert.deepEqual(boss.pressMark, { x: FORGE - 4, z: -33.75 })
  othrysLord(shot.world, 1).pressMark.z = -25
  assert.equal(loadWorld(shot), null)
  const bait = join(loaded, 'b', 'Vale', { ...mage, othrysQuest: 2 })
  place(bait, boss.pressMark)
  actor.z = -35.5
  actor.safe = bait.safe = 0
  seconds(loaded, 0.8)
  assert.ok(boss.windup > 0)
  assert.equal(boss.tx, bait.x)
  assert.equal(boss.tz, bait.z)
  assert.ok(gap(actor, { x: boss.tx, z: boss.tz }) < boss.radius)
  assert.equal(bait.hp, bait.maxHp)
  seconds(loaded, 1.1)
  assert.equal(actor.hp, actor.maxHp)
  assert.ok(bait.hp < bait.maxHp)
  assert.ok(!boss.pressMark)
})

test('Kharon sweeps all three rings. Both strengths of the spoke leave a passable break', () => {
  for (const strength of [1, 0.4]) {
    const w = createWorld()
    const p = join(w, 'me', 'Rune', { ...mage, othrysQuest: 5 })
    use(w, p, 12)
    for (let i = 0; i < 6; i++) use(w, p, 13)
    const boss = othrysLord(w, 2)
    boss.hp *= strength
    place(p, { x: AXIS, z: -34 })
    const bait = join(w, 'b', 'Vale', { ...mage, othrysQuest: 5 })
    const a = ((2 * Math.PI) / (strength === 1 ? 20 : 26)) * 3
    place(bait, { x: AXIS + 8 * Math.sin(a), z: -42 + 8 * Math.cos(a) })
    p.safe = bait.safe = 0
    seconds(w, 1.4)
    const spokes = w.bolts.filter((b) => b.owner === boss.id)
    assert.ok(spokes.length >= 15)
    assert.ok(spokes.every((b) => b.vz / 11 <= 0.88))
    seconds(w, 0.8)
    assert.equal(p.hp, p.maxHp)
    assert.ok(bait.hp < bait.maxHp)
  }
})

test('The clock warns for 12 seconds and every falling star avoids the gallery, settlements and stops', () => {
  for (const [t, warning, falling, remaining] of [
    [0, false, false, 132],
    [132, true, false, 12],
    [144, false, true, 36],
    [179, false, true, 1],
    [180, false, false, 132],
  ]) {
    const sky = starfallAt(t)
    assert.deepEqual([sky.warning, sky.falling, sky.remaining], [warning, falling, remaining])
  }
  const surface = stations.filter((r) => !r.zone)
  let samples = 0
  for (let t = 132; t < 540; t += 0.25)
    for (const m of impactsAt(t)) {
      assert.ok(starfallAt(t).falling)
      assert.ok(m.remaining > 0 && m.remaining <= 3)
      assert.ok(m.x - m.r >= OTHRYS - 8)
      assert.ok(
        !(
          m.z + m.r > 610 ||
          m.z - m.r < -681 ||
          (m.z - m.r < -235 && m.z + m.r > -376) ||
          (m.z - m.r < 284 && m.z + m.r > 216)
        ),
      )
      assert.ok(surface.every((stop) => gap(m, stop) > m.r + 4))
      samples++
    }
  assert.ok(samples > 2000)
})

test('A star lands once at the marked position even on a split tick and reload, leaving the gallery clear', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', mage)
  w.time = 144
  const m = impactsAt(w.time)[0]
  assert.equal(m.remaining, 3)
  place(p, m).safe = 0
  seconds(w, 2.96)
  const restored = loadWorld(saveWorld(w))
  const a = restored.players.me
  const b = join(restored, 'b', 'Vale', mage)
  place(b, { x: OTHRYS - 12, z: m.z }).safe = 0
  assert.equal(a.hp, a.maxHp)
  const hits = step(restored, {}, 0.17)
  assert.equal(
    hits.filter((e) => e.type === 'slam' && e.id === 'starfall' && e.x === m.x && e.z === m.z).length,
    1,
  )
  assert.ok(a.hp < a.maxHp)
  assert.equal(b.hp, b.maxHp)
  assert.equal(step(restored, {}, 0.1).filter((e) => e.type === 'hit' && e.id === a.id).length, 0)
})
test('A first visitor can walk the west gallery during starfall to both cities and the crater without drawing a weapon', () => {
  const w = createWorld()
  w.time = 137
  const p = join(w, 'me', 'Rune')
  place(p, rail)
  act(w, p, 'rail:0')
  let sawImpact = false
  for (const i of [18, 8, 18, 10]) {
    const goal = stations[i],
      guide = walkGuide(p, goal, 1.65, goal.name)
    assert.ok(guide)
    for (let n = 0; n < 6000; n++) {
      const motion = followGuide(p, guide, n * 50)
      if (!motion) break
      const events = step(w, { me: motion }, 0.05)
      if (events.some((e) => e.id === 'starfall')) sawImpact = true
      if ((p.z > 284 && p.z < 610) || (p.z > -235 && p.z < 216) || (p.z > -681 && p.z < -376))
        assert.ok(p.x < OTHRYS - 8, 'left the covered route at ' + p.x + ', ' + p.z)
    }
    assert.ok(gap(p, goal) <= 1.65, 'stalled before ' + goal.name + ' at ' + p.x + ', ' + p.z)
  }
  assert.ok(sawImpact)
  assert.equal(p.hp, p.maxHp)
  assert.equal(p.othrysQuest, 0)
  assert.equal(p.kills, 0)
})
