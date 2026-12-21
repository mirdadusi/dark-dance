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
  dhoramAction,
  dhoramCommand,
  dhoramFight,
  dhoramHazard,
  dhoramLord,
  dhoramRewards,
  atVeyra,
  nearBell,
} from '../src/expeditions/dhoram/dhoram.js'
import {
  DHORAM,
  CHOIR,
  CRUCIBLE,
  cage,
  bells,
  stormAt,
  stormSpans,
  exposed,
  flashTimes,
} from '../src/expeditions/dhoram/dhoram-plan.js'
import { pathTo } from '../src/world/paths.js'
import { shores } from '../src/client/atlas/far-shores.js'

const mage = { level: 36, talents: [12, 12, 11], weapons: [5], armors: [5], version: 2 }
const gap = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
const act = (w, p, action) => step(w, { [p.id]: { action } })
const place = (p, { x, z }) => Object.assign(p, { x, z })
const at = (p, i) => place(p, bells[i])
const use = (w, p, i) => act(w, at(p, i), dhoramCommand(w, i))
function seconds(w, n) {
  for (let i = 0; i < n; i++) step(w, {}, Math.min(1, n - i))
}

test('A solo mage walks Karstwatch and Garn Hold, defeats both full-health bosses and rides the restored shortcut home', () => {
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
  const guards = () => w.enemies.some((e) => e.dhoramPack != null && gap(e, p) < 11)
  function walk(i) {
    const goal = bells[i]
    const path = pathTo(p, goal, 1.5)
    assert.ok(path, 'No path to ' + goal.name + ' from ' + p.x + ', ' + p.z)
    for (const point of path) {
      for (let ticks = 0; gap(point, p) > 0.22; ticks++) {
        assert.ok(ticks < 1200, 'path blocked to ' + goal.name + ' at ' + p.x + ',' + p.z)
        const scale = Math.max(0.95, gap(point, p))
        input({ x: (point.x - p.x) / scale, z: (point.z - p.z) / scale, cast: guards() ? fire() : undefined })
      }
    }
    assert.ok(nearBell(p, i), goal.name)
    for (let n = 0; n < 150 && guards(); n++) input({ cast: fire() })
    if (crossing(dhoramCommand(w, i))) seconds(w, 6)
    assert.ok(dhoramAction(w, p, i), 'No interaction at ' + goal.name + ' during stage ' + p.dhoramQuest)
    if (i === 9) {
      for (const note of [17, 18, 17]) act(w, p, 'bell:' + note)
    } else act(w, p, dhoramCommand(w, i))
  }
  function fight(zone) {
    const boss = dhoramLord(w, zone)
    assert.equal(boss.hp, boss.maxHp)
    const wheel = zone === 1 ? 6 : 14
    walk(wheel)
    checkpoint()
    for (let n = 0; n < 20 && dhoramLord(w, zone); n++) {
      const s = dhoramFight(w, zone)
      for (let j = 0; j < 3 && s.phase !== 'strike'; j++) walk(wheel)
      assert.equal(s.phase, 'strike')
      while (s.phase === 'strike') input({ cast: fire() })
    }
    assert.ok(!dhoramLord(w, zone))
    assert.equal(p.dhoramQuest, zone === 1 ? 3 : 6)
    assert.ok(!w.completed && !w.won)
  }
  place(p, cage)
  act(w, p, 'cage:0')
  for (const i of [1, 2, 3, 5]) walk(i)
  fight(1)
  for (const i of [4, 8, 9, 10, 12]) walk(i)
  fight(2)
  for (const i of [11, 16, 0]) walk(i)
  checkpoint()
  assert.ok(atVeyra(p))
  assert.equal(p.dhoramQuest, 7)
  assert.ok(!p.eirnQuest && !p.northQuest)
  assert.ok(p.kills >= 6)
})

test('Only canonical commands enter the game. Travel checks the stage, berth and combat clock', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', mage)
  for (const a of ['cage:0', 'cage:1', ...[3, 4, 10, 11, 15, 16].map((i) => 'bell:' + i)]) {
    assert.ok(validAction(a), a)
    assert.ok(crossing(a), a)
  }
  for (const a of ['bell:17', 'bell:18', ...[6, 7, 13, 14].map((i) => 'bell:' + i + ':412')]) {
    assert.ok(validAction(a), a)
    assert.ok(!crossing(a), a)
  }
  for (const a of [
    'cage:01',
    'cage:2',
    'bell:0',
    'bell:9',
    'bell:19',
    'bell:3:7',
    'bell:06:2',
    'bell:7',
    'bell:6:0',
    'bell:13:01',
    'bell:14:2:1',
    'bell:6:9007199254740992',
  ])
    assert.ok(!validAction(a), a)
  act(w, p, 'cage:0')
  assert.equal(p.x, 0)
  place(p, cage).combat = 1
  act(w, p, 'cage:0')
  assert.ok(atVeyra(p))
  seconds(w, 1)
  act(w, p, 'cage:0')
  assert.ok(nearBell(p, 0))
  act(w, p, 'bell:1')
  for (const i of [2, 3, 5, 8, 10, 12, 15, 16]) {
    use(w, p, i)
    assert.ok(nearBell(p, i))
  }
  act(w, at(p, 9), 'bell:17')
  assert.equal(p.tuning, 0)
  assert.equal(p.dhoramQuest, 0)
  assert.ok(!dhoramLord(w, 1) && !dhoramLord(w, 2))
  use(w, p, 0)
  assert.ok(atVeyra(p))
  assert.equal(p.dhoramQuest, 0)
})

test('Two partial melodies are personal, survive a save and award the tuning chapter only once', () => {
  let w = createWorld()
  const a = at(join(w, 'me', 'Rune', { ...mage, dhoramQuest: 4 }), 9)
  const b = at(join(w, 'guest', 'Echo', { ...mage, dhoramQuest: 4 }), 9)
  const gold = a.gold
  act(w, at(a, 8), 'bell:17')
  assert.equal(a.tuning, 0)
  at(a, 9)
  for (const p of [a, b]) act(w, p, 'bell:17')
  act(w, b, 'bell:17')
  assert.deepEqual([a.tuning, b.tuning], [1, 0])
  act(w, a, 'bell:18')
  assert.equal(profileOf(a).tuning, 2)
  leave(w, b.id)
  w = loadWorld(saveWorld(w))
  const p = w.players.me
  assert.equal(p.tuning, 2)
  act(w, p, 'bell:17')
  assert.equal(p.dhoramQuest, 5)
  assert.equal(p.tuning, 0)
  for (const i of [17, 18, 17]) act(w, p, 'bell:' + i)
  assert.equal(p.gold, gold + dhoramRewards[2][0])
  assert.equal(join(w, 'new', 'Guest', { dhoramQuest: 7, tuning: 1 }).tuning, 0)
})

test('The three lightning strokes repeat every 96 seconds, hit once across a fractional step and spare the shoulders', () => {
  for (const cycle of [0, 96])
    for (const i of [0, 1, 2]) {
      const t = cycle + flashTimes[i],
        z = stormSpans[i]
      assert.equal(stormAt(t - 2.01).warning, false)
      assert.deepEqual(stormAt(t - 2), { index: i, z, remaining: 2, warning: true })
      assert.equal(stormAt(t).index, (i + 1) % 3)
      assert.equal(exposed({ x: DHORAM, z: z + 15.01 }, i), false)
      let w = createWorld()
      const p = join(w, 'me', 'Rune', mage)
      Object.assign(p, { x: DHORAM, z: z + 15, safe: 0 })
      w.time = t - 0.013
      w = loadWorld(saveWorld(w))
      const b = join(w, 'b', 'Echo', mage)
      Object.assign(b, { x: DHORAM + 5, z, safe: 0 })
      const hits = step(w, {}, 0.3).filter((e) => e.type === 'hit')
      assert.deepEqual(
        hits.map(({ id, value }) => [id, value]),
        [['me', Math.max(1, Math.ceil(p.maxHp * 0.18) - p.defense)]],
      )
      assert.equal(b.hp, b.maxHp)
    }
})

test('Each live cue follows the Atlas score, blocks early damage and rejects repeated taps on the same station', () => {
  for (const zone of [1, 2]) {
    const plan = shores[1].stops[zone * 2 - 1]
    const w = createWorld()
    const p = join(w, 'me', 'Rune', { ...mage, dhoramQuest: 6 })
    const start = zone === 1 ? 5 : 12
    const station = zone === 1 ? 6 : 14
    use(w, p, start)
    const s = dhoramFight(w, zone)
    const boss = dhoramLord(w, zone)
    assert.equal(boss.name, plan.boss)
    step(w, { me: { cast: 4, auto: true } })
    assert.equal(boss.hp, boss.maxHp)
    const mp = p.mp
    for (const cue of plan.cues) {
      assert.ok(Math.abs(s.remaining - cue.seconds) < 0.1)
      if (cue.slot === 2) break
      const old = dhoramCommand(w, station)
      use(w, p, station)
      const nonce = s.nonce
      act(w, p, old)
      assert.equal(s.nonce, nonce)
    }
    assert.ok(p.mp >= mp)
    assert.equal(s.phase, 'strike')
    at(p, start - 1)
    seconds(w, 46)
    assert.ok(!dhoramLord(w, zone))
    assert.equal(s.phase, 'idle')
  }
})

test('A missed handoff warns, erupts and grants one unassisted retry even with a spectator still present', () => {
  for (const zone of [1, 2]) {
    const w = createWorld()
    const add = (id) => join(w, id, id, { ...mage, dhoramQuest: 5 })
    const a = add('me'),
      b = add('b')
    const [altar, first, second, answer, rest] = zone === 1 ? [5, 6, 7, 'high', 3] : [12, 14, 13, 'quench', 4]
    const center = zone === 1 ? CHOIR : CRUCIBLE
    at(b, second)
    use(w, a, altar)
    use(w, a, first)
    const s = dhoramFight(w, zone)
    assert.ok(s.duo)
    use(w, a, second)
    assert.equal(s.phase, answer)
    at(a, altar).safe = 0
    at(b, first).safe = 0
    for (const x of [-14, 0, 14])
      assert.equal(dhoramHazard({ x: center + x, z: -35 }, zone), zone === 2 || x >= 0)
    seconds(w, rest + 0.1)
    assert.equal(s.phase, 'warning')
    assert.equal(a.hp, a.maxHp)
    seconds(w, 2)
    assert.equal(s.phase, 'rest')
    assert.ok(a.hp < a.maxHp)
    assert.equal(b.hp, b.maxHp)
    seconds(w, 3)
    assert.equal(s.duo, false)
    for (let i = 0; i < 3; i++) use(w, a, first)
    assert.equal(s.phase, 'strike')
    seconds(w, 5.1)
    assert.equal(s.duo, true)
  }
})

test('Legacy profiles remain usable. A saved handoff restores contribution only for the same fight', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', { ...mage, dhoramQuest: 5, selkaQuest: 6 })
  const before = saveWorld(w)
  delete before.world.dhoram
  for (const field of ['dhoramQuest', 'tuning', 'dhoramRun']) delete before.world.players.me[field]
  const migrated = loadWorld(before)
  assert.equal(migrated.players.me.dhoramQuest, 0)
  assert.equal(migrated.players.me.selkaQuest, 6)
  assert.equal(migrated.dhoram.choir.phase, 'idle')
  use(w, p, 12)
  use(w, p, 14)
  const saved = saveWorld(w),
    current = w.dhoram.crucible
  const loaded = loadWorld(saved)
  assert.deepEqual(loaded.dhoram, w.dhoram)
  assert.equal(loaded.players.me.dhoramRun, -current.run)
  assert.ok(!('dhoramRun' in profileOf(p)))
  for (const edit of [
    (s) => delete s.dhoram,
    (s) => (s.dhoram.crucible.nonce = s.serial + 1),
    (s) => (s.dhoram.crucible.remaining = 4.5),
    (s) => (s.dhoram.crucible.phase = 'high'),
    (s) => (s.dhoram.crucible.first = ''),
    (s) => (s.dhoram.choir.fighting = true),
    (s) => (s.dhoram.renew = [0, 0, -1]),
    (s) => (dhoramLord(s, 2).x = CHOIR),
    (s) => s.enemies.push({ ...dhoramLord(s, 2) }),
  ]) {
    const snapshot = structuredClone(saved)
    edit(snapshot.world)
    assert.equal(loadWorld(snapshot), null, edit.toString())
  }
  leave(w, p.id)
  assert.equal(resumeHero(w, p.id, p).dhoramRun, -current.run)
  leave(w, p.id)
  current.run++
  assert.equal(resumeHero(w, p.id, p).dhoramRun, 0)
})

test('Only living contributors earn quest credit and repeating a fight awards no second chapter', () => {
  const w = createWorld()
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((id) => at(join(w, id, id, { ...mage, dhoramQuest: 2 }), 5))
  function clear() {
    dhoramLord(w, 1).hp = 1
    a.cd[4] = 0
    return step(w, { a: { cast: 4, auto: true } })
  }
  use(w, a, 5)
  use(w, d, 6)
  use(w, b, 7)
  use(w, d, 6)
  d.hp = 0
  const paid = clear()
  assert.deepEqual(
    [a, b, c, d].map((p) => p.dhoramQuest),
    [3, 3, 2, 2],
  )
  assert.deepEqual(
    [a, b, c, d].map((p) => p.kills),
    [1, 1, 0, 0],
  )
  const chapter = (events) => events.filter((e) => e.name === 'The Hanging Choir · complete')
  assert.deepEqual(
    chapter(paid).map((e) => e.id),
    [a.id, b.id],
  )
  use(w, a, 5)
  assert.ok(!dhoramLord(w, 1))
  w.time = w.dhoram.choir.until
  use(w, a, 5)
  use(w, a, 6)
  use(w, b, 7)
  use(w, a, 6)
  assert.equal(chapter(clear()).length, 0)
  assert.equal(b.kills, 2)
  assert.ok(!w.completed && !w.won)
})

test('Packed and legacy clients only receive the active handoff for their room', () => {
  const world = createWorld()
  world.publicRealm = true
  const room = { world }
  const add = (id, i) => {
    const hero = join(world, id, id, { ...mage, dhoramQuest: 6 })
    at(hero, i)
    return { hero, id, packed: true }
  }
  const choir = add('choir', 5),
    crucible = add('crucible', 12),
    road = add('road', 1)
  use(world, choir.hero, 5)
  use(world, crucible.hero, 12)
  use(world, choir.hero, 6)
  use(world, crucible.hero, 14)
  function receive(send, peer, legacy) {
    const packet = JSON.parse(send(peer, legacy))
    decodeEffects(packet)
    peer.view = readState(peer.view, packet, peer.id)
    return peer.view.dhoram
  }
  for (const legacy of [false, true]) {
    const send = realmBroadcast(room, [])
    for (const peer of [choir, crucible, road]) {
      const { choir: m, crucible: v } = receive(send, peer, legacy)
      assert.equal(m.first, peer === choir ? 'choir' : '')
      assert.equal(v.first, peer === crucible ? 'crucible' : '')
      assert.equal(m.phase, peer === choir ? 'high' : 'idle')
      assert.equal(v.phase, peer === crucible ? 'quench' : 'idle')
    }
  }
  const traveller = add('traveller', 6)
  assert.equal(receive(realmBroadcast(room, []), traveller, false).choir.phase, 'high')
  at(traveller.hero, 14)
  const frame = receive(realmBroadcast(room, []), traveller, false)
  assert.equal(frame.choir.first, '')
  assert.equal(frame.crucible.first, 'crucible')
})
