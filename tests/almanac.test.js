import test from 'node:test'
import assert from 'node:assert/strict'
import {
  clock,
  huntLanding,
  hunts,
  rankEnemy,
  ranks,
  restoreHunts,
  schedule,
  untilHunt,
} from '../src/core/almanac.js'
import { clearShot, trail, walkable } from '../src/world/land.js'
import { createWorld, join, loadWorld, nextHunt, saveWorld, spellFor, step } from '../src/core/sim.js'

const day = 720
const start = [37.5, 277.5, 517.5]
const huntEvents = (events) => events.filter((e) => e.type === 'hunt')
const resume = (w) => loadWorld(JSON.parse(JSON.stringify(saveWorld(w))))
function campaign() {
  const w = createWorld()
  join(w, 'me', 'Mara')
  return w
}

const rest = (w, index, id = 'me') => step(w, { [id]: { action: 'rest:' + index } }, 1 / 120)

test('solo rest skips to the next exact hunt slot without clearing active hunts', () => {
  const w = campaign()
  w.time = 3.125
  const p = w.players.me
  p.hp = 5
  p.mp = 0
  p.potionCd = 3
  p.cd.fill(4)
  const lostPost = w.enemies.find((e) => e.patrol)
  w.enemies = w.enemies.filter((e) => e !== lostPost)
  for (const [i, hunt] of hunts.entries()) {
    assert.equal(nextHunt(w).i, i)
    assert.equal(untilHunt(w, i), start[i] - w.time)
    const events = rest(w, i)
    assert.deepEqual(
      huntEvents(events).map((e) => e.hunt),
      [i],
    )
    assert.equal(w.time, start[i])
    assert.equal(clock(w).hour, hunt.hour)
    assert.equal(clock(w).minute, 0)
    assert.equal(p.hp, p.maxHp)
    assert.equal(p.mp, p.maxMp)
    assert.equal(p.potionCd, 0)
    assert.ok(p.cd.every((cd) => cd === 0))
    assert.equal(w.enemies.filter((e) => e.hunt != null).length, i + 1)
  }
  assert.ok(w.enemies.some((e) => e.post === lostPost.post && e.id !== lostPost.id))
  assert.equal(clock(w).day, 2)
  assert.equal(nextHunt(w), undefined)
  assert.ok(rest(w, 0).some((e) => e.type === 'notice'))
  assert.ok(w.time < start[2] + 1)
  assert.deepEqual(resume(w).huntDays, [1, 1, 2])
})

test('rest cannot skip a hunt, escape combat, advance party time or run outside the Sanctuary', () => {
  const w = campaign()
  function denied(world, index, id) {
    const before = world.time
    const events = rest(world, index, id)
    assert.ok(events.some((e) => e.type === 'notice'))
    assert.equal(huntEvents(events).length, 0)
    assert.ok(world.time < before + 0.01)
  }
  denied(w, 2)
  w.players.me.combat = 2
  denied(w, 0)
  w.players.me.combat = 0
  w.players.me.x = 6
  denied(w, 0)
  w.players.me.x = 0
  join(w, 'p1', 'Ari')
  denied(w, 0)
  const party = createWorld()
  join(party, 'p1', 'Ari')
  denied(party, 0, 'p1')
  join(party, 'p2', 'Iona')
  denied(party, 0, 'p1')
})

test('one shared 12-minute day starts at dawn and advances only with active players', () => {
  const w = createWorld()
  assert.deepEqual(clock(w), { day: 1, hour: 6, minute: 45, label: '06:45', phase: 'Dawn' })
  assert.deepEqual(
    hunts.map((_, i) => schedule(w, i).seconds),
    [38, 278, 518],
  )
  step(w, {}, 1)
  assert.equal(w.time, 0)
  join(w, 'one', 'Mara')
  join(w, 'two', 'Ari')
  step(w, {}, 1)
  assert.equal(clock(w).label, '06:47')
  assert.equal(clock({ time: 37.5 }).phase, 'Day')
  assert.equal(clock({ time: 307.5 }).phase, 'Dusk')
  assert.equal(clock({ time: 397.5 }).phase, 'Night')
  assert.equal(clock({ time: 517.49 }).label, '23:59')
  assert.deepEqual(clock({ time: 517.5 }), { day: 2, hour: 0, minute: 0, label: '00:00', phase: 'Night' })
  assert.deepEqual(clock({ time: day }), { ...clock({ time: 0 }), day: 2 })
})

test('three scheduled bosses arrive on the exact hour, including the first actual midnight', () => {
  let w = campaign()
  const seen = new Set()
  for (const [i, hunt] of hunts.entries()) {
    w.time = start[i] - 1
    assert.deepEqual(huntEvents(step(w, {}, 0.5)), [])
    assert.deepEqual(schedule(w, i), { active: false, seconds: 1 })
    const arrivals = huntEvents(step(w, {}, 0.5))
    assert.equal(arrivals.length, 1)
    assert.equal(clock(w).hour, hunt.hour)
    assert.equal(clock(w).minute, 0)
    const e = w.enemies.find((e) => e.hunt === i)
    assert.deepEqual(arrivals[0], {
      type: 'hunt',
      hunt: i,
      name: hunt.name,
      id: e.id,
      x: hunt.x,
      z: hunt.z,
    })
    assert.equal(e.level, hunt.level)
    assert.equal(e.rank, 3)
    assert.equal(e.hp, e.maxHp)
    assert.equal(e.site, -1)
    assert.deepEqual(schedule(w, i), { active: true, seconds: 0 })
    seen.add(e.id)
    w = resume(w)
    assert.deepEqual(huntEvents(step(w, {}, 1)), [])
    assert.deepEqual(new Set(w.enemies.filter((a) => a.hunt != null).map((a) => a.id)), seen)
  }
  assert.deepEqual(w.huntDays, [1, 1, 2])
})

test('survivors consume their next slot and a kill leaves the story campaign intact', () => {
  for (const [i, hunt] of hunts.entries()) {
    let w = campaign()
    w.time = start[i] - 0.5
    step(w, {}, 0.5)
    const boss = w.enemies.find((e) => e.hunt === i)
    w.time += day - 0.5
    assert.ok(!huntEvents(step(w, {}, 0.5)).some((e) => e.hunt === i))
    assert.deepEqual(
      w.enemies.filter((e) => e.hunt === i),
      [boss],
    )
    const player = w.players.me
    boss.hp = 1
    boss.frozen = 10
    const money = player.gold
    const events = step(w, { me: { action: 'scroll:2:' + i, cast: 1, ax: hunt.x, az: hunt.z } }, 1)
    assert.ok(events.some((e) => e.type === 'hunted' && e.hunt === i))
    assert.ok(player.gold > money)
    assert.equal(w.won, false)
    assert.equal(w.completed, false)
    assert.deepEqual(w.seals, [false, false, false])
    assert.deepEqual(w.dungeons, [false, false])
    w = resume(w)
    assert.deepEqual(schedule(w, i), { active: false, seconds: day - 1 })
    w.time = start[i] + 2 * day - 1
    const next = huntEvents(step(w, {}, 1)).find((e) => e.hunt === i)
    assert.ok(next)
    assert.notEqual(next.id, boss.id)
    assert.equal(w.enemies.filter((e) => e.hunt === i).length, 1)
  }
})

test('legacy saves and new journeys skip past hunt slots without losing the world clock', () => {
  let w = campaign()
  w.time = day + 200
  delete w.huntDays
  w = resume(w)
  assert.deepEqual(w.huntDays, [2, 1, 2])
  assert.deepEqual(huntEvents(step(w)), [])
  w.time = day + start[1] - 1
  assert.deepEqual(
    huntEvents(step(w, {}, 1)).map((e) => e.hunt),
    [1],
  )
  w.completed = true
  step(w, { me: { action: 'restart' } })
  assert.equal(w.cycle, 1)
  assert.equal(clock(w).day, 2)
  assert.ok(w.enemies.every((e) => e.hunt == null))
  assert.deepEqual(huntEvents(step(w)), [])
  const fresh = { time: 0 }
  restoreHunts(fresh)
  assert.deepEqual(fresh.huntDays, [0, 0, 0])
})

test('all hunt sites and scroll landing areas allow a full party to arrive and engage', () => {
  for (const [i, hunt] of hunts.entries()) {
    const landing = huntLanding(i)
    assert.ok(clearShot(landing, hunt))
    assert.ok(trail(hunt.x, hunt.z) < 1)
    const d = Math.hypot(hunt.x - landing.x, hunt.z - landing.z)
    assert.ok(d >= 10 && d <= 12)
    for (let j = 0; j <= 100; j++) {
      assert.ok(
        walkable(
          landing.x + ((hunt.x - landing.x) * j) / 100,
          landing.z + ((hunt.z - landing.z) * j) / 100,
        ),
      )
    }
    const w = createWorld()
    const inputs = {}
    for (let j = 0; j < 4; j++) {
      join(w, 'p' + j, 'Mage')
      inputs['p' + j] = { action: 'scroll:2:' + i }
    }
    w.time = start[i] - 0.01
    step(w, inputs, 0.01)
    const points = new Set()
    for (const p of Object.values(w.players)) {
      assert.ok(walkable(p.x, p.z))
      assert.ok(Math.hypot(p.x - landing.x, p.z - landing.z) < 1.5)
      points.add([p.x, p.z].join())
    }
    assert.equal(points.size, 4)
  }
})

test('higher ranks increase health, power and speed only once across reloads', () => {
  for (const [level, rank] of [
    [1, 0],
    [3, 1],
    [6, 2],
  ]) {
    const e = rankEnemy({ kind: 'wraith', level, hp: 50, maxHp: 100 })
    assert.equal(e.rank, rank)
    assert.equal(e.hp * 2, e.maxHp)
    const previous = { ...e }
    assert.deepEqual(rankEnemy(e), previous)
    if (rank > 0) {
      for (const key of ['health', 'power', 'speed']) assert.ok(ranks[rank][key] > ranks[rank - 1][key])
    }
  }
  const w = campaign()
  assert.deepEqual(new Set(w.enemies.map((e) => e.rank)), new Set([0, 1, 2]))
  assert.deepEqual(resume(w).enemies, w.enemies)
})

test('midnight restores deserted patrols, leaves occupied posts alone and skips posts near players', () => {
  const w = campaign()
  const posts = w.enemies.filter((e) => e.patrol)
  const near = posts[0],
    far = posts.at(-1)
  Object.assign(w.players.me, near.home)
  w.enemies = w.enemies.filter((e) => e !== near && e !== far)
  w.time = start[2] - 1
  restoreHunts(w)
  step(w, {}, 1)
  const next = w.enemies.filter((e) => e.patrol)
  assert.equal(next.length, posts.length - 1)
  assert.equal(new Set(next.map((e) => e.post)).size, next.length)
  assert.ok(next.some((e) => e.post === far.post && e.id !== far.id))
  assert.ok(!next.some((e) => e.post === near.post))
})

// Play through each fight at its advertised level using only normal inputs.
// The mage uses a Hunt scroll and dodges fissures across the approach road.
for (const [i, hunt] of hunts.entries()) {
  test(hunt.name + ' can be defeated at the suggested level with non-legendary gear', () => {
    const w = createWorld()
    w.lootSeed = 1234
    const tier = i + 1
    const p = join(w, 'me', 'Mara', {
      level: hunt.level,
      talents: [2 * i + 1, 1, 0],
      weapon: tier,
      armor: tier,
      weapons: [0, tier],
      armors: [0, tier],
    })
    w.time = start[i] - 0.05
    step(w, {}, 0.05)
    step(w, { me: { action: 'scroll:2:' + i } }, 0.05)
    const boss = w.enemies.find((e) => e.hunt === i)
    const roadX = hunt.x - p.x,
      roadZ = hunt.z - p.z
    const distance = (e) => Math.hypot(p.x - e.x, p.z - e.z)
    const seen = new Set()
    for (let frame = 0; frame < 1200 && boss.hp > 0 && p.hp > 0; frame++) {
      const nearest = Math.min(...w.enemies.filter((e) => clearShot(p, e)).map(distance))
      const cast = [2, 4, 1, 0].find((index) => {
        const s = spellFor(p, index)
        return !p.cd[index] && p.mp >= s.cost && nearest < s.range
      })
      const dodge =
        boss.windup && boss.radius && Math.hypot(p.x - boss.tx, p.z - boss.tz) < boss.radius + 0.4
      const side = (p.x - hunt.x) * roadZ - (p.z - hunt.z) * roadX > 0 ? -1 : 1
      const advance = distance(boss) > 8 ? 1 / distance(boss) : 0
      const input = {
        cast,
        auto: true,
        action: p.hp < 0.53 * p.maxHp ? 'potion' : '',
        x: dodge ? side * Math.sign(roadZ) : advance * (boss.x - p.x),
        z: dodge ? -side * Math.sign(roadX) : advance * (boss.z - p.z),
      }
      for (const e of step(w, { me: input }, 0.05)) seen.add(e.type)
    }
    assert.ok(p.hp > 0 && boss.hp === 0)
    for (const event of ['summon', 'attack', 'slam', 'hunted']) assert.ok(seen.has(event))
  })
}
