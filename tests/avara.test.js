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
import {
  avaraAction,
  avaraCommand,
  avaraFight,
  avaraHazard,
  avaraLord,
  avaraRewards,
  atHalion,
  nearLine,
} from '../src/expeditions/avara/avara.js'
import {
  AVARA,
  GAOL,
  BASILICA,
  RIDE_SECONDS,
  windAt,
  airLift,
  ferry,
  lines,
} from '../src/expeditions/avara/avara-plan.js'
import { pathTo, walkGuide, followGuide } from '../src/world/paths.js'
import { skiff } from '../src/expeditions/lethra/lethra-plan.js'
import { horizons } from '../src/client/atlas/new-horizons.js'

const mage = { level: 49, talents: [16, 16, 16], weapons: [5], armors: [5], version: 2 }
const gap = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
const act = (w, p, action) => step(w, { [p.id]: { action } })
const place = (p, { x, z }) => Object.assign(p, { x, z })
const at = (p, i) => place(p, lines[i])
const use = (w, p, i) => act(w, at(p, i), avaraCommand(w, i))
function seconds(w, n) {
  for (let i = 0; i < n; i++) step(w, {}, Math.min(1, n - i))
}

test('A solo mage walks the full 1,340 m road through Kestrel Rise and Tarnholt, defeats both full-health bosses and takes the sail car home', () => {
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
  const guards = () => w.enemies.some((e) => e.avaraPack != null && gap(e, p) < 11)
  function walk(i) {
    const goal = lines[i]
    const path = pathTo(p, goal, 1.5)
    assert.ok(path, 'No path to ' + goal.name + ' from ' + p.x + ', ' + p.z)
    for (const point of path) {
      for (let ticks = 0; gap(point, p) > 0.22; ticks++) {
        assert.ok(ticks < 2600, 'path blocked to ' + goal.name + ' at ' + p.x + ',' + p.z)
        const scale = Math.max(0.95, gap(point, p))
        input({ x: (point.x - p.x) / scale, z: (point.z - p.z) / scale, cast: guards() ? fire() : undefined })
      }
    }
    assert.ok(nearLine(p, i), goal.name)
    for (let n = 0; n < 150 && guards(); n++) input({ cast: fire() })
    if (crossing(avaraCommand(w, i))) seconds(w, 6)
    assert.ok(avaraAction(w, p, i), 'No interaction at ' + goal.name + ' during stage ' + p.avaraQuest)
    if (i === 2) act(w, p, 'line:26')
    else if (i === 9) {
      for (const choice of [28, 29, 30]) act(w, p, 'line:' + choice)
    } else act(w, p, avaraCommand(w, i))
  }
  function fight(zone) {
    const boss = avaraLord(w, zone)
    assert.equal(boss.hp, boss.maxHp)
    const lever = zone === 1 ? 6 : 14
    walk(lever)
    checkpoint()
    for (let n = 0; n < 20 && avaraLord(w, zone); n++) {
      const s = avaraFight(w, zone)
      for (let j = 0; j < 4 && s.phase !== 'strike'; j++) walk(lever)
      assert.equal(s.phase, 'strike')
      while (s.phase === 'strike') input({ cast: fire() })
    }
    assert.ok(!avaraLord(w, zone))
    assert.equal(p.avaraQuest, zone === 1 ? 3 : 6)
    assert.ok(!w.completed && !w.won)
  }
  place(p, ferry)
  act(w, p, 'kite:0')
  for (const i of [1, 2, 3, 5]) walk(i)
  fight(1)
  for (const i of [4, 8, 9, 10, 12]) walk(i)
  fight(2)
  for (const i of [11, 17, 8, 16, 0]) walk(i)
  checkpoint()
  assert.ok(atHalion(p))
  assert.equal(p.avaraQuest, 8)
  assert.ok(!p.eirnQuest && !p.northQuest && !p.lethraQuest)
  assert.ok(p.kills >= 6)
})

test('Kite ferry and lines enforce exact commands, quest stage, berth and combat clock', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', mage)
  for (const a of ['kite:0', 'kite:1', ...[3, 4, 10, 11, 15, 16, 18, 19].map((i) => 'line:' + i)]) {
    assert.ok(validAction(a), a)
    assert.ok(crossing(a), a)
  }
  for (const a of [
    ...[17, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30].map((i) => 'line:' + i),
    ...[6, 7, 13, 14].map((i) => 'line:' + i + ':412'),
  ]) {
    assert.ok(validAction(a), a)
    assert.ok(!crossing(a), a)
  }
  for (const a of [
    'kite:01',
    'kite:2',
    'line:0',
    'line:9',
    'line:2',
    'line:31',
    'line:3:7',
    'line:06:2',
    'line:6:1\n',
    'line:7',
    'line:6:0',
    'line:13:01',
    'line:14:2:1',
    'line:6:9007199254740992',
  ])
    assert.ok(!validAction(a), a)
  act(w, p, 'kite:0')
  assert.equal(p.x, 0)
  place(p, ferry).combat = 1
  act(w, p, 'kite:0')
  assert.ok(atHalion(p))
  seconds(w, 1)
  act(w, p, 'kite:0')
  assert.ok(nearLine(p, 0))
  act(w, p, 'line:1')
  for (const i of [2, 3, 5, 8, 10, 12, 15, 16]) {
    use(w, p, i)
    assert.ok(nearLine(p, i))
  }
  act(w, at(p, 9), 'line:28')
  assert.equal(p.knots, 0)
  assert.equal(p.avaraQuest, 0)
  assert.ok(!avaraLord(w, 1) && !avaraLord(w, 2))
  use(w, p, 0)
  assert.ok(atHalion(p))
  assert.equal(p.avaraQuest, 0)
})

test('Avara handoffs only reach packed and legacy clients inside the correct room', () => {
  const world = createWorld()
  world.publicRealm = true
  const room = { world }
  const add = (id, i) => {
    const hero = join(world, id, id, { ...mage, avaraQuest: 6 })
    at(hero, i)
    return { hero, id, packed: true }
  }
  const gaol = add('gaol', 5),
    basilica = add('basilica', 12),
    road = add('road', 1)
  use(world, gaol.hero, 5)
  use(world, basilica.hero, 12)
  use(world, gaol.hero, 6)
  use(world, basilica.hero, 14)
  function receive(send, peer, legacy) {
    const packet = JSON.parse(send(peer, legacy))
    decodeEffects(packet)
    peer.view = readState(peer.view, packet, peer.id)
    return peer.view.avara
  }
  for (const legacy of [false, true]) {
    const send = realmBroadcast(room, [])
    for (const peer of [gaol, basilica, road]) {
      const { gaol: m, basilica: v } = receive(send, peer, legacy)
      assert.equal(m.first, peer === gaol ? 'gaol' : '')
      assert.equal(v.first, peer === basilica ? 'basilica' : '')
      assert.equal(m.phase, peer === gaol ? 'brake' : 'idle')
      assert.equal(v.phase, peer === basilica ? 'port' : 'idle')
    }
  }
  const traveller = add('traveller', 6)
  assert.equal(receive(realmBroadcast(room, []), traveller, false).gaol.phase, 'brake')
  at(traveller.hero, 14)
  const frame = receive(realmBroadcast(room, []), traveller, false)
  assert.equal(frame.gaol.first, '')
  assert.equal(frame.basilica.first, 'basilica')
})
test('Both scores match the Atlas and reject unauthorized, stale and repeated inputs at each handoff', () => {
  for (const zone of [1, 2]) {
    const plan = horizons[0].stops[zone * 2 - 1]
    const w = createWorld()
    const altar = zone === 1 ? 5 : 12
    const [a, b] = ['me', 'other'].map((id) => at(join(w, id, id, { ...mage, avaraQuest: 5 }), altar))
    use(w, a, altar)
    const s = avaraFight(w, zone)
    const boss = avaraLord(w, zone)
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
      const repeated = avaraCommand(w, station)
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
    assert.ok(!avaraLord(w, zone))
  }
})

test('A missed reply signals the correct shelter and grants one unassisted retry, including Vesper’s second handoff', () => {
  for (const zone of [1, 2]) {
    const w = createWorld()
    const add = (id) => join(w, id, id, { ...mage, avaraQuest: 5 })
    const a = add('me'),
      b = add('guest')
    const [altar, opener, partner, center, limit] =
      zone === 1 ? [5, 6, 7, GAOL, 4] : [12, 14, 13, BASILICA, 3]
    at(b, partner)
    use(w, a, altar)
    use(w, a, opener)
    if (zone === 2) {
      use(w, b, partner)
      use(w, a, opener)
    }
    const s = avaraFight(w, zone)
    assert.equal(s.first, a.id)
    for (const offset of [-4, -3, -2, -1, 0, 1, 2, 3, 4]) {
      assert.equal(
        avaraHazard({ x: center + offset, z: -32 }, zone),
        zone === 1 ? Math.abs(offset) < 2 : Math.abs(offset) > 2,
      )
    }
    at(a, zone === 1 ? altar : opener).safe = 0
    at(b, zone === 1 ? partner : altar).safe = 0
    seconds(w, limit + 0.1)
    assert.equal(s.phase, 'warning')
    assert.equal(a.hp, a.maxHp)
    seconds(w, 2)
    assert.equal(s.phase, 'rest')
    assert.ok(a.hp < a.maxHp)
    assert.equal(b.hp, b.maxHp)
    seconds(w, 3)
    assert.equal(s.duo, false)
    for (let i = 0; i < zone * 2; i++) use(w, a, opener)
    assert.equal(s.phase, 'strike')
    seconds(w, 5.1)
    assert.equal(s.duo, true)
  }
})

test('A pre-Avara save migrates cleanly and both handoffs survive a restart without allowing a forged operator', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', { ...mage, avaraQuest: 5, lethraQuest: 7 })
  const before = saveWorld(w)
  delete before.world.avara
  for (const field of ['avaraQuest', 'knots', 'avaraRun', 'drill', 'gust'])
    delete before.world.players.me[field]
  const migrated = loadWorld(before)
  assert.equal(migrated.players.me.avaraQuest, 0)
  assert.equal(migrated.players.me.lethraQuest, 7)
  assert.equal(migrated.avara.gaol.phase, 'idle')
  use(w, p, 12)
  use(w, p, 14)
  const current = w.avara.basilica
  assert.deepEqual(loadWorld(saveWorld(w)).avara.basilica, current)
  use(w, p, 14)
  use(w, p, 14)
  assert.equal(current.phase, 'portAgain')
  const saved = saveWorld(w)
  const loaded = loadWorld(saved)
  assert.deepEqual(loaded.avara, w.avara)
  assert.equal(loaded.players.me.avaraRun, -current.run)
  assert.ok(!('avaraRun' in profileOf(p)))
  for (const edit of [
    (s) => delete s.avara,
    (s) => (s.avara.basilica.nonce = s.serial + 1),
    (s) => (s.avara.basilica.remaining = 3.5),
    (s) => (s.avara.basilica.phase = 'brake'),
    (s) => (s.avara.basilica.first = ''),
    (s) => (s.avara.gaol.fighting = true),
    (s) => (s.avara.renew = [0, 0, -1]),
    (s) => (avaraLord(s, 2).x = GAOL),
    (s) => s.enemies.push({ ...avaraLord(s, 2) }),
  ]) {
    const snapshot = structuredClone(saved)
    edit(snapshot.world)
    assert.equal(loadWorld(snapshot), null, edit.toString())
  }
  leave(w, p.id)
  assert.equal(resumeHero(w, p.id, p).avaraRun, -current.run)
  leave(w, p.id)
  current.run++
  assert.equal(resumeHero(w, p.id, p).avaraRun, 0)
})

test('Vesper rewards living contributors, excludes spectators and pays the chapter once across repeated battles', () => {
  const w = createWorld()
  const [a, b, c, d, gone] = ['a', 'b', 'c', 'd', 'gone'].map((id) =>
    at(join(w, id, id, { ...mage, avaraQuest: 5 }), 12),
  )
  function clear() {
    avaraLord(w, 2).hp = 1
    a.cd[4] = 0
    return step(w, { a: { cast: 4, auto: true } })
  }
  function solve(east) {
    use(w, a, 12)
    for (let i = 0; i < 2; i++) {
      use(w, i === 1 && east === d ? gone : east, 14)
      use(w, b, 13)
    }
  }
  solve(d)
  at(gone, 11)
  d.hp = 0
  const paid = clear()
  assert.deepEqual(
    [a, b, c, d, gone].map((p) => p.avaraQuest),
    [6, 6, 5, 5, 5],
  )
  assert.deepEqual(
    [a, b, c, d, gone].map((p) => p.kills),
    [1, 1, 0, 0, 0],
  )
  const chapter = (events) => events.filter((e) => e.name === 'Basilica of Sails · complete')
  assert.deepEqual(
    chapter(paid).map((e) => e.id),
    [a.id, b.id],
  )
  use(w, a, 12)
  assert.ok(!avaraLord(w, 2))
  w.time = w.avara.basilica.until
  solve(a)
  assert.equal(chapter(clear()).length, 0)
  assert.equal(b.kills, 2)
  assert.ok(!w.completed && !w.won)
})

test('The contrary line and knot order are personal, resumable and payable once in any wind', () => {
  assert.deepEqual(avaraRewards, [
    [225, 46886],
    [425, 126238],
    [345, 87462],
    [790, 267830],
  ])
  for (const time of [0, 80, 90, 119.97]) {
    const w = createWorld()
    w.time = time
    const a = join(w, 'me', 'Rune', mage)
    const b = join(w, 'ally', 'Ally', { ...mage, avaraQuest: 4 })
    const start = a.gold
    use(w, a, 1)
    act(w, a, 'line:26')
    assert.equal(a.avaraQuest, 1)
    at(a, 2)
    for (const i of [24, 25, 27]) {
      act(w, a, 'line:' + i)
      assert.equal(a.gold, start)
      assert.equal(a.avaraQuest, 1)
    }
    for (let i = 0; i < 2; i++) act(w, a, 'line:26')
    assert.equal(a.avaraQuest, 2)
    assert.equal(a.xp, 46886)
    assert.equal(a.gold, start + 225)
    act(w, at(b, 8), 'line:28')
    assert.equal(b.knots, 0)
    at(b, 9)
    for (const i of [28, 30]) act(w, b, 'line:' + i)
    assert.equal(b.knots, 0)
    assert.equal(b.gold, start)
    for (const i of [28, 29]) act(w, b, 'line:' + i)
    assert.equal(profileOf(b).knots, 2)
    leave(w, b.id)
    const q = resumeHero(w, b.id, b)
    for (const i of [30, 30]) act(w, q, 'line:' + i)
    assert.equal(q.avaraQuest, 5)
    assert.equal(q.xp, 87462)
    assert.equal(q.gold, start + 345)
    assert.equal(q.knots, 0)
    assert.equal(a.knots, 0)
    assert.ok(w.time - time < 0.25)
  }
})
test('Both entry decks teach their own score without summoning, progressing or awarding credit', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', { ...mage, avaraQuest: 5 })
  const original = structuredClone(w.avara)
  const gold = p.gold
  for (const score of [
    [20, 21],
    [23, 22, 23, 22],
  ]) {
    use(w, p, score[1])
    assert.equal(p.drill, 0)
    for (const [k, i] of score.entries()) {
      use(w, p, i)
      assert.equal(p.drill, (k + 1) % score.length)
    }
  }
  assert.equal(p.avaraQuest, 5)
  assert.equal(p.avaraRun, 0)
  assert.equal(p.gold, gold)
  assert.deepEqual(w.avara, original)
})

test('Ten seconds of warning precede a thirty second gust. Both rides finish after the wind drops', () => {
  assert.equal(horizons[0].cycle, 120)
  for (const cycle of [0, 120, 240]) {
    for (const [t, warning, gust, remaining] of [
      [0, false, false, 80],
      [80, true, false, 10],
      [89, true, false, 1],
      [90, false, true, 30],
      [119, false, true, 1],
      [120, false, false, 80],
    ]) {
      const wind = windAt(cycle + t)
      assert.deepEqual([wind.warning, wind.gust, wind.remaining], [warning, gust, remaining])
    }
  }
  for (const [from, to, sign] of [
    [18, 19, 1],
    [19, 18, -1],
  ]) {
    const w = createWorld()
    const p = join(w, 'me', 'Rune', mage)
    p.scrolls[0] = 1
    w.time = 89.8
    use(w, p, from)
    assert.equal(p.gust, 0)
    w.time = 90
    p.combat = 1
    use(w, p, from)
    assert.equal(p.gust, 0)
    p.combat = 0
    w.time = 119.8
    step(w, { me: { action: 'line:' + from, x: 1, cast: 4 } }, 0.1)
    assert.equal(Math.sign(p.gust), sign)
    for (let i = 0; i < 29; i++) step(w, { me: { action: 'scroll:0', x: -1, z: 1, cast: 4 } }, 0.1)
    assert.equal(windAt(w.time).gust, false)
    assert.ok(Math.abs(p.gust - (sign * RIDE_SECONDS) / 2) < 1e-7)
    assert.ok(Math.abs(airLift(p) - 22) < 1e-6)
    assert.ok(Math.abs(p.z + 20) < 1e-6)
    assert.equal(p.x, AVARA)
    assert.equal(p.cd[4], 0)
    assert.equal(p.scrolls[0], 1)
    assert.ok(!profileOf(p).gust)
    const invalid = saveWorld(w)
    invalid.world.players.me.z += 6
    assert.equal(loadWorld(invalid), null)
    const restored = loadWorld(saveWorld(w))
    const rider = restored.players.me
    assert.equal(rider.gust, p.gust)
    seconds(restored, RIDE_SECONDS / 2)
    assert.equal(rider.gust, 0)
    assert.equal(airLift(rider), 0)
    assert.equal(rider.z, lines[to].z)
    step(restored, { me: { x: 1 } })
    assert.ok(rider.x > AVARA)
  }
})

test('Midair joins see the rider in both stream formats and the next delta clears the clock on landing', () => {
  const world = createWorld()
  world.publicRealm = true
  world.time = 100
  const room = { world }
  const add = (id, packed) => ({ id, packed, hero: at(join(world, id, id, mage), 19) })
  const owner = add('rider', true)
  const viewers = [add('guest', true), add('other', false)]
  const receive = (send, peer) => {
    const packet = JSON.parse(send(peer, false))
    decodeEffects(packet)
    peer.view = readState(peer.view, packet, peer.id)
    const replica = peer.view.players.rider
    assert.ok(Math.abs((replica.gust ?? 0) - owner.hero.gust) < 0.006)
    if (peer !== owner) {
      assert.equal(replica.knots, undefined)
      assert.equal(replica.avaraQuest, undefined)
    }
    return packet.hero
  }
  receive(realmBroadcast(room, []), owner)
  step(world, { rider: { action: 'line:19' } }, 0.1)
  for (const dt of [0, 1, 1, 1, 1, 1, 0.9]) {
    seconds(world, dt)
    for (const peer of viewers) place(peer.hero, owner.hero)
    const send = realmBroadcast(room, [])
    const delta = receive(send, owner)
    assert.equal(delta.gust, owner.hero.gust)
    assert.equal(delta.weapons, undefined)
    for (const peer of viewers) receive(send, peer)
  }
  assert.equal(owner.hero.gust, 0)
  assert.equal(receive(realmBroadcast(room, []), owner).gust, undefined)
})

test('Early departures preserve the clapper, tracing and registration with a free route back', () => {
  for (const [stage, next, objective] of [
    [3, 4, 8],
    [6, 7, 17],
    [7, 8, 8],
  ]) {
    const w = createWorld()
    const p = join(w, 'me', 'Rune', { ...mage, avaraQuest: stage })
    use(w, p, 0)
    assert.ok(atHalion(p))
    const restored = loadWorld(saveWorld(w))
    const q = restored.players.me
    act(restored, q, 'kite:0')
    assert.ok(nearLine(q, 0))
    assert.equal(q.avaraQuest, stage)
    use(restored, q, 15)
    assert.ok(nearLine(q, stage < 4 ? 15 : 16))
    use(restored, q, objective)
    assert.equal(q.avaraQuest, next)
    assert.equal(p.gold, q.gold)
  }
})

test('Varro’s links hold their locked lane while Vesper’s converging spray stops just before the keel', () => {
  for (const zone of [1, 2]) {
    for (const evade of [false, true]) {
      const w = createWorld()
      const p = join(w, 'me', 'Rune', { ...mage, avaraQuest: 5 })
      use(w, p, zone === 1 ? 5 : 12)
      for (let i = 0; i < zone * 2; i++) use(w, p, zone === 1 ? 6 : 14)
      const boss = avaraLord(w, zone)
      // Select the volley instead of the ordinary opening slam. Aim,
      // release, travel and collisions all run through normal simulation.
      boss.attacks = 1
      p.safe = 0
      seconds(w, 0.7)
      assert.ok(boss.windup > 0 && boss.radius === 0)
      if (evade) p.x = zone === 1 ? GAOL : BASILICA + 2
      seconds(w, 0.65)
      const shots = w.bolts.filter((b) => b.owner === boss.id)
      assert.equal(shots.length, zone === 1 ? 3 : 14)
      if (zone === 1) assert.ok(shots.every((b) => b.vx < 0 && b.vz > 0))
      else assert.ok(shots.every((b) => (b.x - BASILICA) * b.vx < 0 && b.vz === 0))
      seconds(w, 1.8)
      assert.equal(p.hp === p.maxHp, evade)
    }
  }
})

test('At the recommended levels a pair can react to every cue and survive several exchanges', () => {
  for (const [zone, level, altar, opener, partner] of [
    [1, 45, 5, 6, 7],
    [2, 49, 12, 14, 13],
  ]) {
    const w = createWorld()
    const gear = {
      ...mage,
      level,
      weapon: 5,
      armor: 5,
      talents: [16, 14, 14],
      avaraQuest: zone === 1 ? 2 : 5,
    }
    const a = join(w, 'a', 'Rune', gear)
    const b = at(join(w, 'b', 'Reed', gear), partner)
    use(w, a, altar)
    at(a, opener)
    const fight = avaraFight(w, zone)
    const score = horizons[0].stops[zone * 2 - 1]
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
        inputs[lead ? 'a' : 'b'] = { action: avaraCommand(w, lead ? opener : partner) }
        waiting = 0
      }
      step(w, inputs, 0.05)
      if (!strike && fight.phase === 'strike') windows++
      assert.ok(a.hp > 0 && b.hp > 0)
    }
    assert.ok(windows >= 2 && !avaraLord(w, zone))
    for (const p of [a, b]) {
      assert.equal(p.avaraQuest, gear.avaraQuest + 1)
      assert.equal(p.kills, 1)
    }
  }
})

test('A level-one visitor can follow the guide from Skallvik to Halion and on to Tarnholt without solving a chapter', () => {
  const w = createWorld()
  const p = place(join(w, 'me', 'Rune'), skiff)
  for (const [command, dest] of [
    ['skiff:0', ferry],
    ['kite:0', lines[8]],
  ]) {
    act(w, p, command)
    const guide = walkGuide(p, dest, 1.65, dest.name)
    assert.ok(guide)
    for (let i = 0; i < 4000; i++) {
      const motion = followGuide(p, guide, i * 50)
      if (!motion) break
      step(w, { me: motion }, 0.05)
    }
    assert.ok(gap(p, dest) <= 1.65)
  }
  assert.ok(p.hp > 0)
  assert.equal(p.kills, 0)
  assert.equal(p.lethraQuest, 0)
  assert.equal(p.avaraQuest, 0)
})
