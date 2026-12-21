import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SITES, walkable, clearShot, river } from '../src/world/land.js'
import { grove } from '../src/render/world/grove.js'
import {
  createWorld,
  join,
  leave,
  profileOf,
  step,
  saveWorld,
  loadWorld,
  SPELLS,
  WEAPONS,
  ARMORS,
  MAX_LEVEL,
} from '../src/core/sim.js'

const tick = (w, input = {}, seconds = 1 / 30) => step(w, { me: input }, seconds)
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

function solo(profile) {
  const world = createWorld()
  return [world, join(world, 'me', 'Mara', profile)]
}

test('the sanctuary is safe and movement is normalized', () => {
  const [w, p] = solo()
  assert.ok(w.enemies.every((e) => walkable(e.x, e.z)))
  assert.equal(w.enemies.filter((e) => e.kind === 'warden').length, 0)
  for (let i = 0; i < 10; i++) assert.deepEqual(tick(w, {}, 1), [])
  assert.equal(p.hp, p.maxHp)
  tick(w, { x: 100, z: 1 }, 0.25)
  assert.ok(Math.abs(Math.hypot(p.x, p.z) - 5.8 * 0.25) < 1e-6)
  tick(w, { x: NaN, z: Infinity, cast: 99 })
  assert.ok(walkable(p.x, p.z))
})

test('spells use mana, enforce levels and cooldowns, and blink only onto walkable ground', () => {
  const [w, p] = solo()
  assert.deepEqual(tick(w, { cast: 4, auto: true }), [])
  assert.equal(p.mp, p.maxMp)
  const events = tick(w, { cast: 1, auto: true })
  assert.equal(events[0].type, 'cast')
  assert.equal(w.bolts[0].kind, 'fire')
  assert.equal(p.mp, p.maxMp - SPELLS[1].cost)
  assert.equal(p.cd[1], SPELLS[1].cd)
  const next = tick(w, { cast: 1, auto: true }, 0.65)
  assert.equal(next.filter((e) => e.type === 'cast').length, 0)
  assert.ok(next.some((e) => e.type === 'fire'))
  assert.ok(next.some((e) => e.type === 'death'))
  p.mp = 0
  assert.ok(!tick(w, { cast: 2 }).some((e) => e.type === 'nova'))
  p.mp = p.maxMp
  const blink = tick(w, { cast: 3, ax: 40, az: 0 }).find((e) => e.type === 'blink')
  assert.equal(blink.fromX, 0)
  assert.ok(p.x > 0 && p.x <= SPELLS[3].range && walkable(p.x, p.z))
})

test('Frost Nova interrupts a melee attack and Arc Bolt shatters the frozen target', () => {
  const [w, p] = solo()
  w.enemies.length = 1
  const enemy = w.enemies[0]
  Object.assign(enemy, { x: 1.4, z: 0, aggro: true })
  p.safe = 0
  const first = tick(w)
  assert.equal(first[0].type, 'attack')
  assert.ok(first[0].delay > 0 && first[0].radius > 0)
  tick(w, { cast: 2 })
  assert.ok(enemy.frozen > 0)
  assert.equal(enemy.windup, 0)
  tick(w, {}, 0.8)
  assert.equal(p.hp, p.maxHp)
  const events = tick(w, { cast: 0, auto: true }, 0.1)
  assert.ok(events.some((e) => e.type === 'hit' && e.value > p.power))
  assert.equal(w.enemies.length, 0)
  assert.equal(p.kills, 1)
  assert.equal(p.weapon, 1)
  assert.equal(p.power, 22 + WEAPONS[1].bonus)
})

test('nearby party members share rewards and own their loot independently', () => {
  const [w, p] = solo()
  const ally = join(w, 'other', 'Kestrel')
  const absent = join(w, 'far', 'Tal')
  Object.assign(absent, SITES[2])
  w.enemies.length = 1
  w.enemies[0].hp = 1
  tick(w, { cast: 0, auto: true }, 0.4)
  assert.ok(p.xp > 0 && ally.xp === p.xp && absent.xp === 0)
  assert.equal(w.drops.length, 2)
  const d = w.drops.find((d) => d.owner === p.id)
  p.x = d.x - 2
  p.z = d.z
  tick(w, { action: 'pickup' })
  assert.equal(p.weapon, 1)
  assert.equal(ally.weapon, 0)
  assert.deepEqual(
    w.drops.map((d) => d.owner),
    ['other'],
  )
  leave(w, 'other')
  assert.equal(w.drops.length, 0)
  assert.ok(!w.players.other)
  tick(w, { action: 'weapon:0' })
  assert.equal(p.weapon, 0)
  tick(w, { action: 'weapon:3' })
  assert.equal(p.weapon, 0)
})

test('death, potion cooldown and revival respect progression', () => {
  const [w, p] = solo({ level: 2, armors: [0, 1], armor: 1 })
  assert.equal(p.defense, ARMORS[1].bonus)
  p.hp = 5
  tick(w, { action: 'potion' })
  const hp = p.hp
  tick(w, { action: 'potion' })
  assert.equal(p.potions, 2)
  assert.ok(hp > p.maxHp / 2 && hp < p.maxHp)
  p.safe = 0
  p.hp = 1
  w.enemies.length = 1
  Object.assign(w.enemies[0], { x: 1, z: 0, aggro: true })
  const events = tick(w, {}, 0.75)
  const death = events.find((e) => e.type === 'death')
  assert.equal(death.id, p.id)
  assert.equal(p.hp, 0)
  tick(w, { x: 1, cast: 0, action: 'potion' })
  assert.equal(p.hp, 0)
  assert.equal(p.x, 0)
  tick(w, { action: 'revive' })
  assert.equal(p.hp, p.maxHp)
  assert.equal(p.level, 2)
  assert.equal(p.armor, 1)
})

test('profiles can migrate between worlds without sharing mutable state or accepting invalid tiers', () => {
  const [, p] = solo({ level: 999, potions: 100, xp: -1, weapon: 3, weapons: [1, 2, 4], armor: 'bad' })
  assert.equal(p.level, MAX_LEVEL)
  assert.equal(p.potions, 5)
  assert.equal(p.weapon, 2)
  assert.equal(p.armor, 0)
  assert.equal(p.xp, 0)
  const profile = profileOf(p)
  assert.ok(!Object.hasOwn(profile, 'hp'))
  const [, q] = solo(profile)
  assert.deepEqual(profileOf(q), profile)
  p.weapons.push(3)
  assert.deepEqual(q.weapons, [0, 1, 2])
})

test('solo checkpoint round trips combat deterministically and rejects corrupt data', () => {
  const [w] = solo()
  tick(w, { cast: 1, auto: true }, 0.12)
  const checkpoint = saveWorld(w)
  const loaded = loadWorld(JSON.parse(JSON.stringify(checkpoint)))
  assert.deepEqual(loaded, w)
  for (let i = 0; i < 80; i++) {
    const input = { x: 1, z: -1, cast: i % 20 ? 0 : 1, auto: true }
    assert.deepEqual(tick(w, input), tick(loaded, input))
  }
  assert.deepEqual(loaded, w)
  assert.notDeepEqual(loaded, checkpoint.world)
  assert.equal(loadWorld({}), null)
  checkpoint.world.players.me.cd = null
  assert.equal(loadWorld(checkpoint), null)
  join(w, 'other', 'Harris')
  assert.equal(loadWorld(saveWorld(w)), null)
})

// Use actual movement, cast, and item inputs from the sanctuary to victory.
// Include every possible route, as no particular ordering of the seals is required.
for (const order of [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
]) {
  test('a solo mage can clear seals ' + order.join(' → ') + ', slay the Warden and play again', () => {
    const [w, p] = solo()
    const cleared = []
    const encountered = new Set()
    let stuck = 0
    for (let frame = 0; frame < 2500 && !w.won; frame++) {
      const goal = SITES[order.find((i) => !w.seals[i]) ?? 3]
      const near = Math.min(...w.enemies.filter((a) => clearShot(p, a)).map((a) => distance(p, a)))
      const move = near < 9 || distance(p, goal) < 1 ? 0 : 1 / distance(p, goal)
      // The test mage takes a straight course, blinking past dense groves
      // when it gets stuck instead of walking around them along the road.
      const before = { x: p.x, z: p.z }
      const cast =
        stuck > 6 && !p.cd[3]
          ? 3
          : [2, 4, 1, 0].find(
              (i) =>
                !p.cd[i] &&
                p.mp >= SPELLS[i].cost &&
                p.level >= SPELLS[i].level &&
                near < SPELLS[i].range,
            )
      const events = tick(
        w,
        {
          x: (goal.x - p.x) * move,
          z: (goal.z - p.z) * move,
          cast: cast ?? -1,
          auto: true,
          action: !p.hp ? 'revive' : p.hp < p.maxHp / 2 ? 'potion' : '',
        },
        0.05,
      )
      stuck = move && distance(p, before) < 0.04 ? stuck + 1 : 0
      assert.ok(walkable(p.x, p.z))
      for (const e of events) {
        encountered.add(e.type)
        if (e.type === 'seal') cleared.push(e.site)
      }
      assert.equal(
        w.enemies.some((e) => e.kind === 'warden' && e.hunt == null && e.dungeon == null),
        cleared.length === 3 && !w.won,
      )
    }
    assert.ok(w.won && encountered.has('win'))
    assert.deepEqual(cleared, order)
    assert.ok(
      encountered.has('summon') &&
        encountered.has('storm') &&
        encountered.has('level') &&
        encountered.has('slam'),
    )
    assert.equal(p.weapon, 3)
    assert.equal(p.armor, 3)
    assert.ok(p.level > 2)
    const level = p.level
    const saved = loadWorld(JSON.parse(JSON.stringify(saveWorld(w))))
    assert.ok(saved.won)
    const events = tick(saved, { action: 'restart' })
    assert.equal(events[0].type, 'restart')
    assert.deepEqual(saved.seals, [false, false, false])
    assert.equal(saved.won, false)
    assert.equal(saved.players.me.level, level)
    assert.equal(saved.players.me.armor, 3)
    assert.equal(saved.players.me.x, 0)
    assert.equal(saved.cycle, 1)
    assert.ok(saved.enemies.every((e) => e.level >= 5))
  })
}

test('each new level grants a point and each valid action spends exactly one point', () => {
  const [w, p] = solo()
  tick(w, { action: 'talent:0' })
  assert.equal(p.points, 0)
  assert.deepEqual(p.talents, [0, 0, 0])
  for (let i = 0; i < 80 && p.level === 1; i++) tick(w, { cast: 0, auto: true }, 0.05)
  assert.equal(p.level, 2)
  assert.equal(p.points, 1)
  const power = p.power
  tick(w, { action: 'talent:0' }, 0.3)
  assert.equal(p.power, power + 3)
  assert.equal(p.points, 0)
  tick(w, { action: 'talent:1' })
  assert.deepEqual(p.talents, [1, 0, 0])
})

test('talents improve power, health, mana and regeneration across saves and profiles', () => {
  const [w, p] = solo({ level: 8 })
  const { power, maxHp, maxMp } = p
  for (const index of [0, 1, 2, 2]) tick(w, { action: 'talent:' + index }, 0.1)
  assert.equal(p.power, power + 3)
  assert.equal(p.maxHp, maxHp + 12)
  assert.equal(p.maxMp, maxMp + 20)
  assert.equal(p.points, 3)
  assert.deepEqual(p.talents, [1, 1, 2])
  p.mp = 0
  tick(w, {}, 1)
  assert.ok(Math.abs(p.mp - 9.5) < 1e-6)
  const after = loadWorld(JSON.parse(JSON.stringify(saveWorld(w)))).players.me
  assert.deepEqual(after, p)
  const profile = profileOf(after)
  const [, next] = solo(profile)
  assert.deepEqual(next.talents, p.talents)
  assert.equal(next.points, 3)
  assert.equal(next.power, p.power)
  assert.equal(next.maxHp, p.maxHp)
  assert.equal(next.maxMp, p.maxMp)
})

test('talents enforce eight ranks per path through 25 and cannot exceed the character budget', () => {
  const [w, p] = solo({ level: 13, talents: [9, -1, 1.5], points: 400 })
  assert.deepEqual(p.talents, [8, 0, 0])
  assert.equal(p.points, 4)
  for (const action of ['talent:0', 'talent:3', 'talent:01', 'talent:-1']) tick(w, { action })
  assert.equal(p.points, 4)
  assert.deepEqual(p.talents, [8, 0, 0])
  const [, constrained] = solo({ level: 10, talents: [8, 8, 8] })
  assert.deepEqual(constrained.talents, [8, 1, 0])
  assert.equal(constrained.points, 0)
  const [, max] = solo({ level: 25, talents: [8, 8, 8] })
  assert.deepEqual(max.talents, [8, 8, 8])
  assert.equal(max.points, 0)
})

test('ruin supports, trees and boulders block movement while arches, rubble and streams stay open', () => {
  for (const [x, z] of [
    [-7, 2],
    [3.95, 1.7],
    [-24, -24],
    [42, -12],
    [1.4, -54],
    [9.9, -13],
  ]) {
    assert.equal(walkable(x, z), false, 'solid structure at ' + [x, z])
  }
  for (const [x, z] of [
    [-5.3, -5.7],
    [10, -54.3],
    [0, 0],
    [-7.5, -5],
    [river(-10), -10],
  ]) {
    assert.ok(walkable(x, z), 'open ground at ' + [x, z])
  }
  const { trees, rocks } = grove(0, 1)
  assert.ok(trees.length && rocks.some((r) => r.w > 1))
  assert.ok(trees.every((t) => !walkable(t.x, t.z)))
  assert.ok(rocks.filter((r) => r.w > 1).every((r) => !walkable(r.x, r.z)))
})

test('walking, sliding, blinking and loading a previous save avoid solid objects', () => {
  const [w, p] = solo()
  w.enemies = []
  p.z = 1.7
  tick(w, { x: 1 }, 1)
  assert.ok(p.x < 3.1 && p.x > 3 && walkable(p.x, p.z))
  Object.assign(p, { x: 0, z: 1.3 })
  tick(w, { x: 1 }, 1)
  assert.ok(p.x > 5 && p.z < 1 && walkable(p.x, p.z))
  Object.assign(p, { x: 0, z: 1.7 })
  tick(w, { cast: 3, ax: 3.95, az: 1.7 })
  assert.ok(p.x > 2 && p.x < 3.1 && walkable(p.x, p.z))
  Object.assign(p, { x: 3.95, z: 1.7 })
  const recovered = loadWorld(saveWorld(w)).players.me
  assert.ok(walkable(recovered.x, recovered.z) && distance(p, recovered) < 2)
})

test('a chasing enemy sidesteps cover, then attacks from an open line', () => {
  const [w, p] = solo()
  p.z = 1.7
  w.enemies.length = 1
  const e = w.enemies[0]
  Object.assign(e, { x: 6, z: 1.7, aggro: true })
  assert.equal(clearShot(p, e), false)
  let attacked = false
  for (let i = 0; i < 80; i++) {
    const events = tick(w)
    assert.ok(walkable(e.x, e.z))
    if (events.some((a) => a.type === 'attack')) {
      assert.ok(clearShot(p, e))
      attacked = true
    }
  }
  assert.ok(attacked && p.hp < p.maxHp)
})

test('Arc Bolt stops at a brazier, while auto-aim finds the next visible enemy', () => {
  const [w, p] = solo()
  p.z = 1.7
  w.enemies.length = 2
  const [hidden, visible] = w.enemies
  Object.assign(hidden, { x: 6, z: 1.7, frozen: 2 })
  Object.assign(visible, { x: 0, z: -6, frozen: 2 })
  tick(w, { cast: 0, ax: 6, az: 1.7 }, 0.3)
  assert.equal(w.bolts.length, 0)
  assert.equal(hidden.hp, hidden.maxHp)
  tick(w, {}, 0.1)
  tick(w, { cast: 0, auto: true }, 0.33)
  assert.ok(visible.hp < visible.maxHp)
  assert.equal(hidden.hp, hidden.maxHp)
})

test('joining or reviving party members occupy distinct sanctuary positions', () => {
  const [w, p] = solo()
  assert.equal(p.x, 0)
  assert.equal(p.z, 0)
  for (const id of ['second', 'third', 'fourth']) {
    const ally = join(w, id, 'Ally')
    assert.equal(distance(p, ally), 1.45)
  }
  w.players.third.hp = 0
  step(w, { third: { action: 'revive' } })
  const positions = Object.values(w.players).map((a) => a.x + ',' + a.z)
  assert.equal(new Set(positions).size, 4)
})

test('allies can revive each other in place, but must stay close for 2.5 seconds', () => {
  const [w, p] = solo()
  const ally = join(w, 'ally', 'Rime')
  p.hp = 0
  tick(w, {}, 1)
  assert.ok(p.rescue > 0.95)
  ally.z = 3.1
  tick(w, {}, 0.1)
  assert.equal(p.rescue, 0)
  ally.z = 0
  tick(w, {}, 1)
  tick(w, {}, 1)
  const events = tick(w, {}, 0.65)
  assert.ok(events.some((e) => e.type === 'revive' && e.id === p.id && e.ally === 'ally'))
  assert.ok(p.hp >= p.maxHp * 0.6 && p.hp < p.maxHp)
  assert.equal(p.x, 0)
  assert.equal(p.safe > 1, true)
})
