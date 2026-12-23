import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step, spellFor, saveWorld, loadWorld } from '../src/core/sim.js'
import { combatXP, milestones } from '../src/core/ascent.js'
import { rifts } from '../src/expeditions/rifts/rifts.js'

const geared = {
  weapons: [3], talents: [3, 2, 1], mastery: [1, 1], training: [2],
  forged: { weapon: [0, 0, 0, 2] }, school: 'storm',
}
const honed = {
  ...geared, talents: [8], weapons: [5], training: [5],
  forged: { weapon: [0, 0, 0, 0, 0, 5] }, runes: [1, 1, 0, 0, 1],
}
const kinds = ['wraith', 'archer', 'knight']

// Keep the real slots, stats and AI, isolating these opponents on clear ground.
function encounter(kind, level, profile = geared, publicRealm = true, distance = 6) {
  const w = createWorld()
  w.lootSeed = 123
  w.publicRealm = publicRealm
  const p = join(w, 'me', 'Mara', { version: 2, level, ...profile })
  Object.assign(p, { z: -5, safe: 0 })
  w.enemies = [kind].flat().map((name, i) => {
    const e = w.enemies.find(a => (a.patrol || a.camp != null) && a.level === level && a.kind === name)
    const home = { x: 2 * i, z: p.z - distance }
    Object.assign(e, { ...home, home })
    if (e.patrol) e.patrol = { ...home }
    return e
  })
  return { w, p, e: w.enemies[0] }
}

function cast({ w }, spell) {
  // Tap once, then let the projectile land. Holding Arc Bolt would cast twice.
  return [...step(w, { me: { cast: spell, auto: true } }), ...step(w, {}, 0.45)]
}

test('A same-level patrol survives a geared Fireball across the school unlock in both realms', () => {
  for (const level of [8, 9, 10, 11]) for (const kind of kinds) for (const online of [false, true]) {
    const target = encounter(kind, level, geared, online)
    const { p, e } = target
    const hit = cast(target, 1).find(event => event.type === 'hit' && event.id === e.id)
    assert.equal(hit?.value, p.power * 3, kind + ' at level ' + level)
    assert.ok(e.hp > 0)
    // Both burst spells together leave room for a response.
    const xp = combatXP(p, e)
    cast(target, 4)
    assert.ok(e.hp > 0)
    for (let i = 0; i < 6 && e.hp; i++) cast(target, 0)
    assert.equal(e.hp, 0)
    assert.equal(p.kills, 1)
    assert.equal(p.xp, xp)
  }
})

test('A basic staff remains viable while gear, Potency and signature spells retain their advantage', () => {
  for (const kind of kinds) {
    const novice = encounter(kind, 10, {})
    cast(novice, 4)
    for (let i = 0; i < 12 && novice.e.hp; i++) cast(novice, novice.p.cd[1] ? 0 : 1)
    assert.equal(novice.e.hp, 0)
    assert.ok(novice.p.hp > 0 && novice.w.time < 6.5)
    const tuned = encounter(kind, 10)
    cast(tuned, 4)
    assert.equal(tuned.e.maxHp - tuned.e.hp, 400)
    const ultimate = encounter(kind, 10)
    step(ultimate.w, { me: { action: 'ultimate' } })
    assert.equal(ultimate.e.maxHp - ultimate.e.hp, 500)
    const potent = encounter(kind, 10, { ...geared, runes: [1] })
    cast(potent, 0)
    assert.equal(potent.e.maxHp - potent.e.hp, 135)
    const burst = encounter(kind, 10, { ...geared, runes: [0, 0, 0, 0, 1] })
    cast(burst, 4)
    assert.equal(burst.e.maxHp - burst.e.hp, 540)
    assert.ok(burst.e.hp > 0)
  }
})

test('Maximum honing still shortens the fight to five or six free Arc Bolts', () => {
  for (const kind of kinds) {
    const target = encounter(kind, 10, honed)
    assert.equal(target.p.power, 150)
    const hits = kind === 'wraith' ? 5 : 6
    for (let i = 1; i < hits; i++) cast(target, 0)
    assert.equal(target.e.hp, target.e.maxHp - (hits - 1) * 203)
    assert.ok(target.e.hp > 0)
    cast(target, 0)
    assert.equal(target.e.hp, 0)
  }
})

test('Same-level veteran camps and patrols survive a geared Potency Tempest while starters stay accessible', () => {
  const profile = { weapons: [2], talents: [2], runes: [0, 0, 0, 0, 1] }
  for (const [level, kind] of [[3, 'wraith'], [3, 'knight'], ...kinds.map((k) => [4, k])]) {
    const target = encounter(kind, level, profile, false)
    cast(target, 4)
    assert.equal(target.e.maxHp - target.e.hp, Math.round(target.p.power * 5.4))
    assert.ok(target.e.hp > 0)
  }
  const starter = encounter('wraith', 1, {}, false)
  cast(starter, 1)
  assert.equal(starter.e.maxHp, 54)
  assert.equal(starter.e.hp, 0)
})

test('Cinderbrand and Dawnspike keep full burst damage against every same-level elite patrol type', () => {
  const fire = { ...honed, mastery: [1, 1, 1, 2], school: 'fire', branches: [[1, 2]] }
  const profiles = [
    fire,
    { ...fire, weapons: [7], forged: { weapon: [0, 0, 0, 0, 0, 0, 0, 5] } },
  ]
  const seen = new Set()
  for (const { kind, level, patrol } of createWorld().enemies) {
    const key = kind + level
    if (!patrol || level < 7 || seen.has(key)) continue
    seen.add(key)
    for (const profile of profiles) for (const spell of [1, 4]) {
      const target = encounter(kind, level, profile, false)
      const { p, e } = target
      cast(target, spell)
      const power = p.power * 1.35
      const shard = p.weapon === 7 && spell === 4 ? Math.round(power / 2) : 0
      assert.equal(e.maxHp - e.hp, Math.round(power * (spell === 1 ? 3 : 4)) + shard, key)
      assert.ok(e.hp > 0, key)
    }
  }
  assert.ok(seen.has('wraith7') && seen.has('knight20'))
})

test('Ordinary gear lets a solo mage clear a knight and archer but they can retaliate', () => {
  const builds = [
    [7, { weapons: [2], talents: [2, 2, 2], armors: [2] }],
    [10, { ...geared, armors: [3] }],
    [16, { weapons: [4], talents: [5, 5, 5], armors: [4], mastery: [1, 1, 1, 2], school: 'storm' }],
  ]
  for (const [level, profile] of builds) {
    const { w, p } = encounter(['knight', 'archer'], level, profile, false)
    let taps = 0
    while (p.hp && w.enemies.length && taps < 16) {
      const spell = [4, 1, 2, 0].find(i => {
        const { cost, range } = spellFor(p, i)
        const inRange = i !== 2 || w.enemies.some(e => Math.hypot(e.x - p.x, e.z - p.z) < range)
        return !p.cd[i] && p.mp >= cost && inRange
      })
      cast({ w }, spell)
      taps++
    }
    assert.equal(p.kills, 2)
    assert.ok(taps > 2 && p.hp > 0 && p.hp < p.maxHp)
  }
})

test('Renewed solo patrols keep pace with Dawnspike, Arcana and power masteries through level 100', () => {
  for (const [level, cycle] of [[25, 2], [40, 6], [50, 10], [75, 16], [100, 21]]) {
    const w = createWorld()
    const p = join(w, 'me', 'Mara', {
      ...honed, version: 2, level, talents: [100], school: 'fire', branches: [[1, 2]],
      weapons: [7], forged: { weapon: [0, 0, 0, 0, 0, 0, 0, 5] },
      mastery: milestones.map(m => 1 + m.options.findIndex(o => o.stat === 'power')),
    })
    w.cycle = cycle - 1
    w.won = true
    step(w, { me: { action: 'restart' } })
    const patrol = w.enemies.filter(e => e.patrol && e.level === level)
    assert.ok(patrol.length > 0)
    const power = p.power * spellFor(p, 4).multiplier
    const burst = Math.round(4 * power) + Math.round(power / 2)
    assert.ok(patrol.every(e => e.hp > burst && e.hp <= 2 * burst))
  }
})

test('Wraiths bank while closing, archers shoot before moving sideways to reload', () => {
  const wraith = encounter('wraith', 10)
  step(wraith.w, {}, 0.4)
  assert.ok(Math.abs(wraith.e.x) > 0.5 && wraith.e.z > -10)
  const archer = encounter('archer', 10)
  step(archer.w, {}, 0.5)
  assert.ok(archer.e.windup > 0)
  assert.equal(archer.e.x, 0)
  step(archer.w, {}, 0.5)
  assert.ok(archer.e.cd > 0 && Math.abs(archer.e.x) > 0.5)
  assert.equal(archer.w.bolts[0].kind, 'arrow')
})

test('A patrol knight alternates the announced sweep with its usual cut and Nova can interrupt it', () => {
  const { w, p, e } = encounter('knight', 10, geared, false, 1.9)
  const warnings = []
  for (let i = 0; i < 36; i++) {
    warnings.push(...step(w, {}, 0.1).filter((event) => event.type === 'attack'))
    if (warnings.length === 2) break
  }
  assert.deepEqual(warnings.map(({ radius, delay }) => [radius, delay]), [[3.2, 1.1], [2.4, 0.8]])
  assert.ok(p.hp < p.maxHp)
  const hp = p.hp
  step(w, { me: { cast: 2 } })
  step(w, {}, 1)
  assert.ok(e.frozen > 0 && !e.windup)
  assert.equal(p.hp, hp)
})

test('Old elite patrols preserve wounds, identity and cleared posts on solo and server reload', () => {
  for (const party of [false, true]) {
    const world = createWorld()
    if (!party) join(world, 'me', 'Mara')
    const foes = world.enemies.filter(e => e.level === 10)
    const archer = foes.find(e => e.kind === 'archer')
    const cleared = foes.find(e => e.kind === 'wraith')
    world.enemies = world.enemies.filter(e => e !== cleared)
    const save = saveWorld(world)
    const old = save.world.enemies.find(e => e.id === archer.id)
    old.maxHp = 192
    old.hp = 96
    const loaded = loadWorld(save, { party })
    const upgraded = loaded.enemies.find(e => e.id === old.id)
    assert.ok(upgraded.maxHp > old.maxHp)
    assert.equal(upgraded.maxHp, archer.maxHp)
    assert.equal(upgraded.hp, Math.round(archer.maxHp / 2))
    assert.ok(!loaded.enemies.some(e => e.id === cleared.id))
    assert.deepEqual(loadWorld(saveWorld(loaded), { party }).enemies, loaded.enemies)
  }
})

test('Rift health upgrades once and preserves the wounded fraction on old saves', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Mara', { level: 7 })
  Object.assign(p, { x: rifts[1].x, z: rifts[1].z })
  step(w, { me: { action: 'rift:1' } })
  step(w, {}, 1)
  step(w, {}, 1)
  const wave = world => world.enemies.filter(e => e.rift === 1)
  assert.deepEqual(wave(w).map(e => e.maxHp), [800, 779, 800])
  const legacy = saveWorld(w)
  for (const [i, e] of wave(legacy.world).entries()) {
    e.maxHp = [155, 128, 155][i]
    e.hp = i === 1 ? 64 : e.maxHp
  }
  const upgraded = loadWorld(legacy)
  wave(w)[1].hp = Math.round(wave(w)[1].maxHp / 2)
  assert.deepEqual(wave(upgraded), wave(w))
  assert.deepEqual(wave(loadWorld(saveWorld(upgraded))), wave(w))
})
