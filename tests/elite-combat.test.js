import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step, saveWorld, loadWorld } from '../src/core/sim.js'
import { combatXP } from '../src/core/ascent.js'
import { rifts } from '../src/expeditions/rifts/rifts.js'

const geared = {
  weapons: [3], talents: [3, 2, 1], mastery: [1, 1], training: [2],
  forged: { weapon: [0, 0, 0, 2] }, school: 'storm',
}
const kinds = ['wraith', 'archer', 'knight']

// Keep the real patrol's stats, but isolate one target on clear ground.
function encounter(kind, level, profile = geared, publicRealm = true) {
  const w = createWorld()
  w.publicRealm = publicRealm
  const p = join(w, 'me', 'Mara', { version: 2, level, ...profile })
  const e = w.enemies.find(a => a.patrol && a.level === level && a.kind === kind)
  w.enemies = [e]
  Object.assign(e, { x: 4.7, z: -6.8, home: { x: 4.7, z: -6.8 } })
  delete e.patrol
  return { w, p, e }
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
    // The enemy still dies in a short combo, awarding the normal XP once.
    const xp = combatXP(p, e)
    for (let i = 0; i < 4 && e.hp; i++) cast(target, 0)
    assert.equal(e.hp, 0)
    assert.equal(p.kills, 1)
    assert.equal(p.xp, xp)
  }
})

test('A basic staff remains viable while gear, Potency and signature spells retain their advantage', () => {
  for (const kind of kinds) {
    const novice = encounter(kind, 10, {})
    cast(novice, 4)
    cast(novice, 1)
    for (let i = 0; i < 4 && novice.e.hp; i++) cast(novice, 0)
    assert.equal(novice.e.hp, 0)
    const tuned = encounter(kind, 10)
    cast(tuned, 4)
    assert.ok(tuned.e.hp > 0)
    const ultimate = encounter(kind, 10)
    step(ultimate.w, { me: { action: 'ultimate' } })
    assert.equal(ultimate.e.hp > 0, kind === 'knight')
    const potent = encounter(kind, 10, { ...geared, runes: [1] })
    cast(potent, 0)
    assert.equal(potent.e.maxHp - potent.e.hp, 135)
    const burst = encounter(kind, 10, { ...geared, runes: [0, 0, 0, 0, 1] })
    cast(burst, 4)
    assert.equal(burst.e.hp > 0, kind === 'knight')
  }
})

test('A Potency build with maximum honing cannot clear the patrol with one free Arc Bolt', () => {
  for (const kind of kinds) {
    const target = encounter(kind, 10, {
      ...geared, talents: [8], weapons: [5], training: [5],
      forged: { weapon: [0, 0, 0, 0, 0, 5] }, runes: [1],
    })
    assert.equal(target.p.power, 150)
    cast(target, 0)
    assert.ok(target.e.hp > 0)
    cast(target, 0)
    cast(target, 0)
    assert.equal(target.e.hp, 0)
  }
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

test('A scripted rift wave keeps its original health budget after reloading', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Mara', { level: 7 })
  Object.assign(p, { x: rifts[1].x, z: rifts[1].z })
  step(w, { me: { action: 'rift:1' } })
  step(w, {}, 1)
  step(w, {}, 1)
  const wave = world => world.enemies.filter(e => e.rift === 1)
  assert.deepEqual(wave(w).map(e => e.maxHp), [155, 128, 155])
  assert.deepEqual(wave(loadWorld(saveWorld(w))), wave(w))
})
