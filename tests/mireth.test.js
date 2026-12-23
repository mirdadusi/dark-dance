import { realmBroadcast, publicEnemy, publicBolt } from '../src/server/realm-stream.js'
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
import {
  mirethAction,
  mirethCommand,
  mirethFight,
  mirethHazard,
  mirethLord,
  mirethRewards,
  atTarnholt,
  nearRoot,
} from '../src/expeditions/mireth/mireth.js'
import {
  MIRETH,
  GROVE,
  NURSERY,
  fogAt,
  sheltered,
  barge,
  roots,
} from '../src/expeditions/mireth/mireth-plan.js'
import { pathTo, walkGuide, followGuide } from '../src/world/paths.js'
import { lines } from '../src/expeditions/avara/avara-plan.js'
import { horizons } from '../src/client/atlas/new-horizons.js'

const mage = { level: 55, talents: [18, 18, 18], weapons: [5], armors: [5], version: 2 }
const gap = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
const act = (w, p, action) => step(w, { [p.id]: { action } })
const place = (p, { x, z }) => Object.assign(p, { x, z })
const at = (p, i) => place(p, roots[i])
const use = (w, p, i) => act(w, at(p, i), mirethCommand(w, i))
function seconds(w, n) {
  for (let i = 0; i < n; i++) step(w, {}, Math.min(1, n - i))
}

test('A solo mage walks the full 1,300 m through Iverfen and Yewbridge, defeats both full-health bosses and takes the hand ferry home', () => {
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
  const guards = () => w.enemies.some((e) => e.mirethPack != null && gap(e, p) < 11)
  function walk(i) {
    const goal = roots[i]
    const path = pathTo(p, goal, 1.5)
    assert.ok(path, 'No path to ' + goal.name + ' from ' + p.x + ', ' + p.z)
    for (const point of path) {
      for (let ticks = 0; gap(point, p) > 0.22; ticks++) {
        assert.ok(ticks < 2600, 'path blocked to ' + goal.name + ' at ' + p.x + ',' + p.z)
        const scale = Math.max(0.95, gap(point, p))
        input({ x: (point.x - p.x) / scale, z: (point.z - p.z) / scale, cast: guards() ? fire() : undefined })
      }
    }
    assert.ok(nearRoot(p, i), goal.name)
    for (let n = 0; n < 150 && guards(); n++) input({ cast: fire() })
    if (crossing(mirethCommand(w, i))) seconds(w, 6)
    assert.ok(mirethAction(w, p, i), 'No interaction at ' + goal.name + ' during stage ' + p.mirethQuest)
    act(w, p, i === 9 ? 'root:27' : mirethCommand(w, i))
  }
  function fight(zone) {
    const boss = mirethLord(w, zone)
    assert.equal(boss.hp, boss.maxHp)
    const lever = zone === 1 ? 6 : 13
    walk(lever)
    checkpoint()
    for (let n = 0; n < 20 && mirethLord(w, zone); n++) {
      const s = mirethFight(w, zone)
      for (let j = 0; j < 4 && s.phase !== 'strike'; j++) walk(lever)
      assert.equal(s.phase, 'strike')
      while (s.phase === 'strike') input({ cast: fire() })
    }
    assert.ok(!mirethLord(w, zone))
    assert.equal(p.mirethQuest, zone === 1 ? 3 : 6)
    assert.ok(!w.completed && !w.won)
  }
  place(p, barge)
  act(w, p, 'rush:0')
  for (const i of [1, 18, 2, 3, 5]) walk(i)
  fight(1)
  for (const i of [4, 8, 9, 10, 12]) walk(i)
  fight(2)
  for (const i of [11, 17, 19, 16, 0]) walk(i)
  checkpoint()
  assert.ok(atTarnholt(p))
  assert.equal(p.mirethQuest, 8)
  assert.ok(!p.eirnQuest && !p.northQuest && !p.lethraQuest)
  assert.ok(p.kills >= 6)
})

test('Mireth handoffs only reach packed and legacy clients inside the correct room', () => {
  const world = createWorld()
  world.publicRealm = true
  const room = { world }
  const add = (id, i) => {
    const hero = join(world, id, id, { ...mage, mirethQuest: 6 })
    at(hero, i)
    return { hero, id, packed: true }
  }
  const grove = add('grove', 5),
    nursery = add('nursery', 12),
    road = add('road', 1)
  use(world, grove.hero, 5)
  use(world, nursery.hero, 12)
  use(world, grove.hero, 6)
  use(world, nursery.hero, 13)
  function receive(send, peer, legacy) {
    const packet = JSON.parse(send(peer, legacy))
    decodeEffects(packet)
    peer.view = readState(peer.view, packet, peer.id)
    return peer.view.mireth
  }
  for (const legacy of [false, true]) {
    const send = realmBroadcast(room, [])
    for (const peer of [grove, nursery, road]) {
      const { grove: m, nursery: v } = receive(send, peer, legacy)
      assert.equal(m.first, peer === grove ? 'grove' : '')
      assert.equal(v.first, peer === nursery ? 'nursery' : '')
      assert.equal(m.phase, peer === grove ? 'veil' : 'idle')
      assert.equal(v.phase, peer === nursery ? 'bind' : 'idle')
    }
  }
  const traveller = add('traveller', 6)
  assert.equal(receive(realmBroadcast(room, []), traveller, false).grove.phase, 'veil')
  at(traveller.hero, 13)
  const frame = receive(realmBroadcast(room, []), traveller, false)
  assert.equal(frame.grove.first, '')
  assert.equal(frame.nursery.first, 'nursery')
})
test('Both scores match the Atlas and reject unauthorized, stale and repeated inputs at each handoff', () => {
  for (const zone of [1, 2]) {
    const plan = horizons[1].stops[zone * 2 - 1]
    const w = createWorld()
    const altar = zone === 1 ? 5 : 12
    const [a, b] = ['me', 'other'].map((id) => at(join(w, id, id, { ...mage, mirethQuest: 5 }), altar))
    use(w, a, altar)
    const s = mirethFight(w, zone)
    const boss = mirethLord(w, zone)
    assert.equal(boss.name, plan.boss)
    assert.ok(s.duo)
    step(w, { me: { cast: 4, auto: true } })
    assert.equal(boss.hp, boss.maxHp)
    for (const [index, cue] of plan.cues.entries()) {
      assert.equal(s.phase, plan.phases[index])
      assert.ok(Math.abs(s.remaining - cue.seconds) < 0.15)
      if (cue.slot === 2) break
      const station = altar + 1 + cue.slot
      const nonce = s.nonce
      const repeated = mirethCommand(w, station)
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
    assert.ok(!mirethLord(w, zone))
  }
})

test('At the recommended levels a pair can react to every cue and survive several exchanges', () => {
  for (const [zone, level, altar, opener, partner] of [
    [1, 51, 5, 6, 7],
    [2, 55, 12, 13, 14],
  ]) {
    const w = createWorld()
    const gear = {
      ...mage,
      level,
      weapon: 5,
      armor: 5,
      talents: [level - 35, 17, 17],
      mirethQuest: zone === 1 ? 2 : 5,
    }
    const a = join(w, 'a', 'Rune', gear)
    const b = at(join(w, 'b', 'Reed', gear), partner)
    use(w, a, altar)
    at(a, opener)
    const fight = mirethFight(w, zone)
    const score = horizons[1].stops[zone * 2 - 1]
    let windows = 0,
      waiting = 0
    for (let i = 0; i < 1200 && fight.fighting; i++) {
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
        inputs[lead ? 'a' : 'b'] = { action: mirethCommand(w, lead ? opener : partner) }
        waiting = 0
      }
      step(w, inputs, 0.05)
      if (!strike && fight.phase === 'strike') windows++
      assert.ok(a.hp > 0 && b.hp > 0)
    }
    assert.ok(windows >= 2 && !mirethLord(w, zone))
    for (const p of [a, b]) {
      assert.equal(p.mirethQuest, gear.mirethQuest + 1)
      assert.equal(p.kills, 1)
    }
  }
})

test('The barge is free in both directions. Combat, forged commands and missing chapters cannot bypass the gates', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', mage)
  for (const a of ['rush:0', 'rush:1', ...[3, 4, 10, 11, 15, 16].map((i) => 'root:' + i)]) {
    assert.ok(validAction(a), a)
    assert.ok(crossing(a), a)
  }
  for (const i of [1, 2, 5, 8, 12, 17, 18, 19, 20, 21, 22, 23, 26, 27, 28]) {
    assert.ok(validAction('root:' + i))
    assert.equal(crossing('root:' + i), false)
  }
  for (const a of [
    'rush:2',
    'rush:01',
    'root:0',
    'root:9',
    'root:24',
    'root:25',
    'root:29',
    'root:6',
    'root:6:01',
    'root:14:0',
    'root:1:123',
    'root:7:1\n',
    'root:13:9007199254740992',
  ])
    assert.ok(!validAction(a), a)
  act(w, p, 'rush:0')
  assert.equal(p.x, 0)
  place(p, barge).combat = 1
  act(w, p, 'rush:0')
  assert.ok(atTarnholt(p))
  seconds(w, 1)
  act(w, p, 'rush:0')
  assert.ok(nearRoot(p, 0))
  const gold = p.gold
  for (const i of [2, 3, 5, 8, 10, 12, 15, 16, 17, 18, 19]) {
    use(w, p, i)
    assert.ok(nearRoot(p, i))
  }
  act(w, at(p, 9), 'root:27')
  assert.equal(p.mirethQuest, 0)
  assert.ok(!mirethLord(w, 1) && !mirethLord(w, 2))
  use(w, p, 0)
  assert.equal(p.gold, gold)
  assert.ok(atTarnholt(p))
})

test('Street lamps persist independently in both orders. The triangular scar and the switch commit only once', () => {
  assert.deepEqual(mirethRewards, [
    [255, 107419],
    [490, 286868],
    [390, 195718],
    [880, 787819],
  ])
  for (const [first, last, flag] of [
    [2, 18, 1],
    [18, 2, 2],
  ]) {
    const w = createWorld()
    const a = join(w, 'me', 'Rune', mage)
    const b = join(w, 'b', 'Vale', mage)
    const gold = a.gold
    use(w, a, 1)
    use(w, b, 1)
    use(w, a, first)
    use(w, a, first)
    assert.equal(a.mirethQuest, 1)
    assert.equal(a.lamps, flag)
    assert.equal(b.lamps, 0)
    assert.equal(a.gold, gold)
    leave(w, b.id)
    const restored = loadWorld(saveWorld(w))
    const p = restored.players.me
    assert.equal(profileOf(p).lamps, flag)
    use(restored, p, last)
    use(restored, p, last)
    assert.equal(p.mirethQuest, 2)
    assert.equal(p.lamps, 3)
    assert.equal(p.gold, gold + 255)
    p.mirethQuest = 3
    use(restored, p, 8)
    use(restored, p, 16)
    assert.ok(nearRoot(p, 15))
    at(p, 9)
    for (const choice of [26, 28]) {
      act(restored, p, 'root:' + choice)
      assert.equal(p.mirethQuest, 4)
    }
    for (let n = 0; n < 2; n++) act(restored, p, 'root:27')
    assert.equal(p.mirethQuest, 5)
    assert.equal(p.gold, gold + 645)
    use(restored, p, 17)
    assert.equal(p.mirethQuest, 5)
    p.mirethQuest = 6
    use(restored, p, 19)
    assert.equal(p.mirethQuest, 6)
    use(restored, p, 17)
    use(restored, p, 19)
    use(restored, p, 19)
    assert.equal(p.mirethQuest, 8)
    assert.equal(p.gold, gold + 645)
  }
})

test('Each practice score teaches both positions without affecting an active time limit, XP or credit', () => {
  for (const [zone, altar, score] of [
    [1, 5, [20, 21, 20]],
    [2, 12, [22, 23, 22, 23]],
  ]) {
    const w = createWorld()
    const p = join(w, 'me', 'Rune', { ...mage, mirethQuest: 5 })
    const q = join(w, 'q', 'Quill', { ...mage, mirethQuest: 5 })
    const { gold, xp } = p
    use(w, q, altar)
    const s = mirethFight(w, zone)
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
    assert.equal(p.mirethRun, 0)
  }
})

test('The two-dimensional warning shelters match the pool and raised beds. A missed handoff permits a solo recovery', () => {
  for (const [zone, altar, center] of [
    [1, 5, GROVE],
    [2, 12, NURSERY],
  ]) {
    const w = createWorld()
    const a = join(w, 'me', 'Rune', { ...mage, mirethQuest: 5 })
    const b = at(join(w, 'b', 'Vale', { ...mage, mirethQuest: 5 }), altar + 2)
    const s = mirethFight(w, zone)
    use(w, a, altar)
    use(w, a, altar + 1)
    assert.equal(s.first, a.id)
    for (const u of [-12, -8, -4, 0, 3, 6, 9])
      for (const z of [-64, -61, -50, -36, -32, -22, -20]) {
        const expected =
          zone === 1
            ? Math.hypot(u + 4, z + 32) <= 4
            : Math.abs(u) >= 2 && Math.abs(u) <= 8 && z >= -61 && z <= -23
        assert.equal(sheltered(u, z, zone), expected)
        assert.equal(mirethHazard({ x: center + u, z }, zone), !expected)
      }
    at(b, zone === 1 ? 7 : 12)
    a.safe = b.safe = 0
    seconds(w, 4.1)
    assert.equal(s.phase, 'warning')
    assert.equal(b.hp, b.maxHp)
    seconds(w, 2)
    assert.equal(s.phase, 'rest')
    assert.equal(a.hp, a.maxHp)
    assert.ok(b.hp < b.maxHp)
    seconds(w, 3)
    assert.equal(s.duo, false)
    for (let i = 0; i < zone + 2; i++) use(w, a, altar + 1)
    assert.equal(s.phase, 'strike')
    seconds(w, s.remaining + 0.1)
    assert.ok(s.duo)
  }
})

test('The pre-Mireth profile keeps its old unlocks. Only a participant returning in the same live run keeps credit', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', { ...mage, mirethQuest: 5, avaraQuest: 8 })
  const old = saveWorld(w)
  delete old.world.mireth
  for (const field of ['mirethQuest', 'lamps', 'mirethRun']) delete old.world.players.me[field]
  const restored = loadWorld(old)
  assert.equal(restored.players.me.avaraQuest, 8)
  assert.equal(restored.players.me.mirethQuest, 0)
  assert.equal(restored.players.me.lamps, 0)
  const s = w.mireth.nursery
  use(w, p, 12)
  for (let i = 0; i < 3; i++) use(w, p, 13)
  const save = saveWorld(w)
  assert.equal(s.phase, 'bindAgain')
  assert.deepEqual(loadWorld(save).mireth, w.mireth)
  assert.equal(loadWorld(save).players.me.mirethRun, -s.run)
  assert.ok(!('mirethRun' in profileOf(p)))
  for (const corrupt of [
    (x) => delete x.mireth,
    (x) => (x.mireth.nursery.first = ''),
    (x) => (x.mireth.nursery.remaining = 3.1),
    (x) => (x.mireth.nursery.nonce = x.serial + 1),
    (x) => (x.mireth.nursery.phase = 'veil'),
    (x) => (x.mireth.renew[0] = -1),
    (x) => (mirethLord(x, 2).x = GROVE),
    (x) => x.enemies.push({ ...mirethLord(x, 2) }),
  ]) {
    const bad = structuredClone(save)
    corrupt(bad.world)
    assert.equal(loadWorld(bad), null, corrupt.toString())
  }
  leave(w, p.id)
  assert.equal(resumeHero(w, p.id, p).mirethRun, -s.run)
  leave(w, p.id)
  s.run++
  assert.equal(resumeHero(w, p.id, p).mirethRun, 0)
})

test('Liora records a bounded curve during the wind-up. The reflected bolt follows the old turn after the target steps aside', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', { ...mage, mirethQuest: 2 })
  use(w, p, 5)
  for (let i = 0; i < 3; i++) use(w, p, 6)
  const boss = mirethLord(w, 1)
  seconds(w, 0.7)
  assert.ok(boss.windup > 0 && boss.radius === 0)
  for (let j = 0; j < 5; j++) {
    p.x += 0.6
    seconds(w, 0.1)
  }
  assert.equal(boss.mirrorTrace.mage, p.id)
  const trace = structuredClone(boss.mirrorTrace.trail)
  assert.ok(trace.length >= 5)
  const before = saveWorld(w)
  assert.deepEqual(mirethLord(loadWorld(before), 1).mirrorTrace, boss.mirrorTrace)
  const empty = structuredClone(before)
  mirethLord(empty.world, 1).mirrorTrace.trail = []
  assert.equal(loadWorld(empty), null)
  mirethLord(before.world, 1).mirrorTrace.trail[0].x = NURSERY
  assert.equal(loadWorld(before), null)
  seconds(w, 0.15)
  const b = w.bolts.find((b) => b.owner === boss.id)
  assert.ok(b && b.reflections.length >= 5)
  assert.deepEqual(publicEnemy(boss).mirrorTrace, { trail: trace })
  assert.equal(publicBolt(b).reflections, undefined)
  const after = saveWorld(w)
  assert.ok(loadWorld(after))
  after.world.bolts.find((b) => b.owner === boss.id).reflections.push(null)
  assert.equal(loadWorld(after), null)
  p.z = -27
  p.safe = 0
  let turned = false
  for (let i = 0; i < 40; i++) {
    step(w, {}, 0.05)
    if (b.vx > 9 && Math.abs(b.z + 32) < 0.45) turned = true
  }
  assert.ok(turned)
  assert.equal(boss.mirrorTrace, undefined)
  assert.equal(p.hp, p.maxHp)
})

test('Orren drains both outer channels and the central furrow while keeping the raised beds clear', () => {
  for (const lane of [-4, 0, 4]) {
    const w = createWorld()
    const p = join(w, 'me', 'Rune', { ...mage, mirethQuest: 5 })
    use(w, p, 12)
    for (let i = 0; i < 4; i++) use(w, p, 13)
    const boss = mirethLord(w, 2)
    boss.hp *= 0.4
    p.x = NURSERY + lane
    p.safe = 0
    seconds(w, 1.4)
    const shots = w.bolts.filter((b) => b.owner === boss.id)
    assert.equal(shots.length, 9)
    assert.ok(shots.every((b) => b.vx === 0 && b.vz > 0 && !sheltered(b.x - NURSERY, b.z, 2)))
    seconds(w, 1.3)
    assert.equal(p.hp === p.maxHp, lane !== 0)
  }
})

test('Spore fog follows the shared 150 second clock and every route remains reachable by a new visitor', () => {
  for (const [t, warning, fog, remaining] of [
    [0, false, false, 95],
    [95, true, false, 10],
    [104, true, false, 1],
    [105, false, true, 45],
    [149, false, true, 1],
    [150, false, false, 95],
  ]) {
    const air = fogAt(t)
    assert.deepEqual([air.warning, air.fog, air.remaining], [warning, fog, remaining])
  }
  const w = createWorld()
  const p = place(join(w, 'me', 'Rune'), lines[0])
  const walk = (dest) => {
    const guide = walkGuide(p, dest, 1.65, dest.name)
    assert.ok(guide, dest.name)
    for (let i = 0; i < 4800; i++) {
      const motion = followGuide(p, guide, i * 50)
      if (!motion) break
      step(w, { me: motion }, 0.05)
    }
    assert.ok(gap(p, dest) <= 1.65, dest.name + ' stops at ' + p.x + ', ' + p.z)
  }
  walk(barge)
  seconds(w, 6)
  act(w, p, 'rush:0')
  assert.equal(p.x, MIRETH)
  for (const i of [24, 8]) walk(roots[i])
  assert.ok(p.hp > 0)
  assert.equal(p.kills, 0)
  assert.equal(p.avaraQuest, 0)
  assert.equal(p.mirethQuest, 0)
})
