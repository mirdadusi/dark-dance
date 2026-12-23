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
  lethraAction,
  lethraCommand,
  lethraFight,
  lethraHazard,
  lethraLord,
  lethraRewards,
  atSkallvik,
  nearDial,
} from '../src/expeditions/lethra/lethra.js'
import { LETHRA, PARALLAX, CROWN, skiff, dials } from '../src/expeditions/lethra/lethra-plan.js'
import { lunarTask } from '../src/expeditions/lethra/lethra-ui.js'
import { pathTo } from '../src/world/paths.js'
import { shores } from '../src/client/atlas/far-shores.js'

test('Every reachable point of the shelter control is outside the flare, including its inner edge', () => {
  for (const [zone, i, sign] of [
    [1, 6, 1],
    [2, 14, -1],
  ]) {
    for (const distance of [2.95, 3, 3.1, 3.2]) {
      const p = { ...dials[i], x: dials[i].x + sign * distance }
      assert.equal(nearDial(p, i), !lethraHazard(p, zone))
    }
  }
})

test('Returning to Stillglass after mounting the lens uses the gate for each northern objective', () => {
  const w = createWorld()
  for (const [q, target] of [
    [4, 9],
    [5, 10],
    [6, 17],
  ]) {
    const p = { ...dials[0], lethraQuest: q }
    assert.equal(lunarTask(w, p).i, 15)
    assert.equal(lunarTask(w, at(p, 16)).i, target)
  }
  assert.equal(lunarTask(w, { ...dials[0], lethraQuest: 3 }).i, 8)
})

const mage = { level: 43, talents: [14, 14, 14], weapons: [5], armors: [5], version: 2 }
const gap = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
const act = (w, p, action) => step(w, { [p.id]: { action } })
const place = (p, { x, z }) => Object.assign(p, { x, z })
const at = (p, i) => place(p, dials[i])
const use = (w, p, i) => act(w, at(p, i), lethraCommand(w, i))
function seconds(w, n) {
  for (let i = 0; i < n; i++) step(w, {}, Math.min(1, n - i))
}

test('A solo mage walks the full 1,340 m road through Stillglass and Halion, defeats both full-health bosses and takes the restored star gate home', () => {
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
  const guards = () => w.enemies.some((e) => e.lethraPack != null && gap(e, p) < 11)
  function walk(i) {
    const goal = dials[i]
    const path = pathTo(p, goal, 1.5)
    assert.ok(path, 'No path to ' + goal.name + ' from ' + p.x + ', ' + p.z)
    for (const point of path) {
      for (let ticks = 0; gap(point, p) > 0.22; ticks++) {
        assert.ok(ticks < 2600, 'path blocked to ' + goal.name + ' at ' + p.x + ',' + p.z)
        const scale = Math.max(0.95, gap(point, p))
        input({ x: (point.x - p.x) / scale, z: (point.z - p.z) / scale, cast: guards() ? fire() : undefined })
      }
    }
    assert.ok(nearDial(p, i), goal.name)
    for (let n = 0; n < 150 && guards(); n++) input({ cast: fire() })
    if (crossing(lethraCommand(w, i))) seconds(w, 6)
    assert.ok(lethraAction(w, p, i), 'No interaction at ' + goal.name + ' during stage ' + p.lethraQuest)
    if (i === 2) act(w, p, 'dial:19')
    else if (i === 9) {
      for (const choice of [21, 23]) act(w, p, 'dial:' + choice)
    } else act(w, p, lethraCommand(w, i))
  }
  function fight(zone) {
    const boss = lethraLord(w, zone)
    assert.equal(boss.hp, boss.maxHp)
    const wheel = zone === 1 ? 7 : 14
    walk(wheel)
    checkpoint()
    for (let n = 0; n < 20 && lethraLord(w, zone); n++) {
      const s = lethraFight(w, zone)
      for (let j = 0; j < 4 && s.phase !== 'strike'; j++) walk(wheel)
      assert.equal(s.phase, 'strike')
      while (s.phase === 'strike') input({ cast: fire() })
    }
    assert.ok(!lethraLord(w, zone))
    assert.equal(p.lethraQuest, zone === 1 ? 3 : 6)
    assert.ok(!w.completed && !w.won)
  }
  place(p, skiff)
  act(w, p, 'skiff:0')
  for (const i of [1, 2, 3, 5]) walk(i)
  fight(1)
  for (const i of [4, 8, 9, 10, 12]) walk(i)
  fight(2)
  for (const i of [11, 17, 16, 0]) walk(i)
  checkpoint()
  assert.ok(atSkallvik(p))
  assert.equal(p.lethraQuest, 8)
  assert.ok(!p.eirnQuest && !p.northQuest)
  assert.ok(p.kills >= 6)
})

test('Skiff and dials enforce exact commands, quest stage, berth and combat clock', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', mage)
  for (const a of ['skiff:0', 'skiff:1', ...[3, 4, 10, 11, 15, 16].map((i) => 'dial:' + i)]) {
    assert.ok(validAction(a), a)
    assert.ok(crossing(a), a)
  }
  for (const a of [
    ...[17, 18, 19, 20, 21, 22, 23].map((i) => 'dial:' + i),
    ...[6, 7, 13, 14].map((i) => 'dial:' + i + ':412'),
  ]) {
    assert.ok(validAction(a), a)
    assert.ok(!crossing(a), a)
  }
  for (const a of [
    'skiff:01',
    'skiff:2',
    'dial:0',
    'dial:9',
    'dial:2',
    'dial:24',
    'dial:3:7',
    'dial:06:2',
    'dial:6:1\n',
    'dial:7',
    'dial:6:0',
    'dial:13:01',
    'dial:14:2:1',
    'dial:6:9007199254740992',
  ])
    assert.ok(!validAction(a), a)
  act(w, p, 'skiff:0')
  assert.equal(p.x, 0)
  place(p, skiff).combat = 1
  act(w, p, 'skiff:0')
  assert.ok(atSkallvik(p))
  seconds(w, 1)
  act(w, p, 'skiff:0')
  assert.ok(nearDial(p, 0))
  act(w, p, 'dial:1')
  for (const i of [2, 3, 5, 8, 10, 12, 15, 16]) {
    use(w, p, i)
    assert.ok(nearDial(p, i))
  }
  act(w, at(p, 9), 'dial:21')
  assert.equal(p.bearing, 0)
  assert.equal(p.lethraQuest, 0)
  assert.ok(!lethraLord(w, 1) && !lethraLord(w, 2))
  use(w, p, 0)
  assert.ok(atSkallvik(p))
  assert.equal(p.lethraQuest, 0)
})

test('Lethra handoffs only reach packed and legacy clients inside the correct room', () => {
  const world = createWorld()
  world.publicRealm = true
  const room = { world }
  const add = (id, i) => {
    const hero = join(world, id, id, { ...mage, lethraQuest: 6 })
    at(hero, i)
    return { hero, id, packed: true }
  }
  const parallax = add('parallax', 5),
    crown = add('crown', 12),
    road = add('road', 1)
  use(world, parallax.hero, 5)
  use(world, crown.hero, 12)
  use(world, parallax.hero, 7)
  use(world, crown.hero, 14)
  function receive(send, peer, legacy) {
    const packet = JSON.parse(send(peer, legacy))
    decodeEffects(packet)
    peer.view = readState(peer.view, packet, peer.id)
    return peer.view.lethra
  }
  for (const legacy of [false, true]) {
    const send = realmBroadcast(room, [])
    for (const peer of [parallax, crown, road]) {
      const { parallax: m, crown: v } = receive(send, peer, legacy)
      assert.equal(m.first, peer === parallax ? 'parallax' : '')
      assert.equal(v.first, peer === crown ? 'crown' : '')
      assert.equal(m.phase, peer === parallax ? 'sun' : 'idle')
      assert.equal(v.phase, peer === crown ? 'west' : 'idle')
    }
  }
  const traveller = add('traveller', 6)
  assert.equal(receive(realmBroadcast(room, []), traveller, false).parallax.phase, 'sun')
  at(traveller.hero, 14)
  const frame = receive(realmBroadcast(room, []), traveller, false)
  assert.equal(frame.parallax.first, '')
  assert.equal(frame.crown.first, 'crown')
})
test('The long road has two real ends. A checkpoint and the next step preserve Z beyond the Vale', () => {
  for (const z of [-699.97, -610, 610, 699.97]) {
    const w = createWorld()
    place(join(w, 'me', 'Rune', mage), { x: LETHRA, z })
    const restored = loadWorld(saveWorld(w))
    const p = restored.players.me
    assert.equal(p.z, z)
    step(restored, { me: { z: Math.sign(z) } }, 0.05)
    assert.ok(Math.abs(p.z) <= 700)
    assert.ok(Math.abs(p.z - z) < 0.31)
    step(restored, { me: { z: -Math.sign(z) } }, 0.1)
    assert.ok(Math.abs(p.z) < Math.abs(z))
  }
})

test('Hour and bearing choices require their instruments and remain personal during the full eclipse cycle', () => {
  assert.deepEqual(lethraRewards, [
    [195, 28995],
    [375, 78899],
    [300, 55757],
    [690, 173868],
  ])
  for (const t of [0, 139.88, 140, 179.91]) {
    const w = createWorld()
    w.time = t
    const p = join(w, 'me', 'Rune', mage)
    const gold = p.gold
    use(w, p, 1)
    act(w, p, 'dial:19')
    assert.equal(p.lethraQuest, 1)
    at(p, 2)
    for (const wrong of [18, 20]) {
      act(w, p, 'dial:' + wrong)
      assert.equal(p.lethraQuest, 1)
      assert.equal(p.gold, gold)
    }
    for (const i of [19, 19]) act(w, p, 'dial:' + i)
    assert.equal(p.lethraQuest, 2)
    assert.equal(p.gold, gold + 195)
    assert.equal(p.xp, 28995)
    assert.ok(w.time - t < 0.2, 'solving an instrument must not advance the global clock')

    const q = at(join(w, 'guest', 'Echo', { ...mage, lethraQuest: 4 }), 9)
    const start = q.gold
    act(w, q, 'dial:23')
    assert.equal(q.lethraQuest, 4)
    act(w, at(q, 8), 'dial:21')
    assert.equal(q.bearing, 0)
    at(q, 9)
    for (let i = 1; i <= 8; i++) {
      act(w, q, 'dial:22')
      assert.equal(q.bearing, i % 8)
    }
    act(w, q, 'dial:21')
    const profile = profileOf(q)
    assert.equal(profile.bearing, 7)
    const id = q.id
    leave(w, id)
    const returned = resumeHero(w, id, q)
    assert.equal(returned.bearing, 7)
    for (const command of [23, 21, 23]) act(w, returned, 'dial:' + command)
    assert.equal(returned.lethraQuest, 5)
    assert.equal(returned.gold, start + 300)
    assert.equal(returned.xp, 55757)
    assert.equal(returned.bearing, 0)
    assert.equal(p.lethraQuest, 2)
    assert.equal(p.bearing, 0)
  }
})

test('An early departure does not skip the sundial and an aligned shadow survives the crossing home', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', { ...mage, lethraQuest: 6 })
  use(w, p, 0)
  assert.ok(atSkallvik(p))
  assert.equal(p.lethraQuest, 6)
  act(w, p, 'skiff:0')
  use(w, p, 15)
  assert.ok(nearDial(p, 16))
  act(w, p, 'dial:17')
  assert.equal(p.lethraQuest, 6)
  use(w, p, 17)
  assert.equal(p.lethraQuest, 7)
  const restored = loadWorld(saveWorld(w))
  const q = restored.players.me
  use(restored, q, 0)
  assert.ok(atSkallvik(q))
  assert.equal(q.lethraQuest, 8)
  assert.equal(q.gold, p.gold)
})

test('Both scores match the Atlas and reject unauthorized, stale and repeated inputs at each handoff', () => {
  for (const zone of [1, 2]) {
    const plan = shores[2].stops[zone * 2 - 1]
    const w = createWorld()
    const altar = zone === 1 ? 5 : 12
    const [a, b] = ['me', 'other'].map((id) => at(join(w, id, id, { ...mage, lethraQuest: 5 }), altar))
    use(w, a, altar)
    const s = lethraFight(w, zone)
    const boss = lethraLord(w, zone)
    assert.equal(boss.name, plan.boss)
    assert.ok(s.duo)
    step(w, { me: { cast: 4, auto: true } })
    assert.equal(boss.hp, boss.maxHp)
    for (const [index, cue] of plan.cues.entries()) {
      assert.ok(Math.abs(s.remaining - cue.seconds) < 0.15)
      if (cue.slot === 2) break
      const station = altar + 1 + cue.slot
      const nonce = s.nonce
      const repeated = lethraCommand(w, station)
      const operator = cue.slot === 1 ? a : b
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
    assert.ok(!lethraLord(w, zone))
  }
})

test('A missed reply signals the correct shelter and grants one unassisted retry, including Azra’s second handoff', () => {
  for (const zone of [1, 2]) {
    const w = createWorld()
    const add = (id) => join(w, id, id, { ...mage, lethraQuest: 5 })
    const a = add('me'),
      b = add('guest')
    const [altar, opener, partner, center, limit] =
      zone === 1 ? [5, 7, 6, PARALLAX, 4] : [12, 14, 13, CROWN, 3]
    at(b, partner)
    use(w, a, altar)
    use(w, a, opener)
    if (zone === 2) {
      use(w, b, partner)
      use(w, a, opener)
    }
    const s = lethraFight(w, zone)
    assert.equal(s.first, a.id)
    for (const offset of [-4, -3, 0, 3, 4]) {
      assert.equal(lethraHazard({ x: center + offset, z: -32 }, zone), zone === 1 ? offset > -3 : offset < 3)
    }
    at(a, altar).safe = 0
    at(b, zone === 1 ? partner : opener).safe = 0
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
    seconds(w, zone === 1 ? 4.1 : 5.1)
    assert.equal(s.duo, true)
  }
})

test('A pre-Lethra save migrates cleanly and both handoffs survive a restart without allowing a forged operator', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Rune', { ...mage, lethraQuest: 5, dhoramQuest: 7 })
  const before = saveWorld(w)
  delete before.world.lethra
  for (const field of ['lethraQuest', 'bearing', 'lethraRun']) delete before.world.players.me[field]
  const migrated = loadWorld(before)
  assert.equal(migrated.players.me.lethraQuest, 0)
  assert.equal(migrated.players.me.dhoramQuest, 7)
  assert.equal(migrated.lethra.parallax.phase, 'idle')
  use(w, p, 12)
  use(w, p, 14)
  const current = w.lethra.crown
  assert.deepEqual(loadWorld(saveWorld(w)).lethra.crown, current)
  use(w, p, 14)
  use(w, p, 14)
  assert.equal(current.phase, 'shutterWest')
  const saved = saveWorld(w)
  const loaded = loadWorld(saved)
  assert.deepEqual(loaded.lethra, w.lethra)
  assert.equal(loaded.players.me.lethraRun, -current.run)
  assert.ok(!('lethraRun' in profileOf(p)))
  for (const edit of [
    (s) => delete s.lethra,
    (s) => (s.lethra.crown.nonce = s.serial + 1),
    (s) => (s.lethra.crown.remaining = 3.5),
    (s) => (s.lethra.crown.phase = 'sun'),
    (s) => (s.lethra.crown.first = ''),
    (s) => (s.lethra.parallax.fighting = true),
    (s) => (s.lethra.renew = [0, 0, -1]),
    (s) => (lethraLord(s, 2).x = PARALLAX),
    (s) => s.enemies.push({ ...lethraLord(s, 2) }),
  ]) {
    const snapshot = structuredClone(saved)
    edit(snapshot.world)
    assert.equal(loadWorld(snapshot), null, edit.toString())
  }
  leave(w, p.id)
  assert.equal(resumeHero(w, p.id, p).lethraRun, -current.run)
  leave(w, p.id)
  current.run++
  assert.equal(resumeHero(w, p.id, p).lethraRun, 0)
})

test('Azra rewards living contributors, excludes spectators and pays the chapter once across repeated battles', () => {
  const w = createWorld()
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((id) => at(join(w, id, id, { ...mage, lethraQuest: 5 }), 12))
  function clear() {
    lethraLord(w, 2).hp = 1
    a.cd[4] = 0
    return step(w, { a: { cast: 4, auto: true } })
  }
  function solve(east) {
    use(w, a, 12)
    for (let i = 0; i < 2; i++) {
      use(w, east, 14)
      use(w, b, 13)
    }
  }
  solve(d)
  d.hp = 0
  const paid = clear()
  assert.deepEqual(
    [a, b, c, d].map((p) => p.lethraQuest),
    [6, 6, 5, 5],
  )
  assert.deepEqual(
    [a, b, c, d].map((p) => p.kills),
    [1, 1, 0, 0],
  )
  const chapter = (events) => events.filter((e) => e.name === 'Crown of Night · complete')
  assert.deepEqual(
    chapter(paid).map((e) => e.id),
    [a.id, b.id],
  )
  use(w, a, 12)
  assert.ok(!lethraLord(w, 2))
  w.time = w.lethra.crown.until
  solve(a)
  assert.equal(chapter(clear()).length, 0)
  assert.equal(b.kills, 2)
  assert.ok(!w.completed && !w.won)
})

test('A pair at each recommended level can survive repeated exchanges and earn both credits', () => {
  for (const [zone, level, altar, east, quest] of [
    [1, 39, 5, 7, 2],
    [2, 43, 12, 14, 5],
  ]) {
    const w = createWorld()
    const gear = { ...mage, level, lethraQuest: quest, talents: [14, 12, 12], weapon: 5, armor: 5 }
    const a = join(w, 'a', 'Rune', gear)
    const b = join(w, 'b', 'Reed', gear)
    at(b, east - 1)
    use(w, a, altar)
    at(a, east)
    const f = lethraFight(w, zone)
    let windows = 0,
      delay = 0
    // Give each operator 650 ms to react. Re-read the shared phase on
    // every tick so a fresh cycle cannot consume the previous command.
    for (let tick = 0; tick < 1200 && f.fighting; tick++) {
      const inputs = {}
      const striking = f.phase === 'strike'
      if (striking) {
        for (const p of [a, b]) {
          const cast = [4, 1, 0].find((i) => !p.cd[i] && p.mp >= [0, 19, 0, 14, 42][i])
          inputs[p.id] = {
            auto: true,
            cast,
            action: p.hp < 0.55 * p.maxHp && !p.potionCd ? 'potion' : undefined,
          }
        }
      } else if (++delay === 13) {
        assert.ok(f.duo)
        const lead = ['moon', 'east', 'shutterEast'].includes(f.phase)
        inputs[lead ? a.id : b.id] = { action: lethraCommand(w, lead ? east : east - 1) }
        delay = 0
      }
      step(w, inputs, 0.05)
      if (!striking && f.phase === 'strike') windows++
      assert.ok(a.hp > 0 && b.hp > 0)
    }
    assert.ok(windows >= 2 && !lethraLord(w, zone))
    for (const p of [a, b]) {
      assert.equal(p.lethraQuest, quest + 1)
      assert.equal(p.kills, 1)
    }
  }
})
