import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { inArena } from '../src/world/arena.js'

function arrivals() {
  const w = createWorld()
  w.publicRealm = true
  w.lootSeed = 123
  const p = join(w, 'new', 'Reed')
  return { w, p }
}

test('A public arrival can walk the guide route, jump, practise spells and enter the ring under the Sanctuary ward', () => {
  const { w, p } = arrivals()
  const original = w.enemies.map((e) => e.hp)
  const events = []
  for (let i = 0; i < 80; i++) {
    const input = { z: p.z > -3 ? -1 : 0, jump: i === 9, cast: i === 14 ? 2 : i === 19 ? 1 : 0, auto: true }
    events.push(...step(w, { new: input }, 0.1))
  }
  assert.ok(Math.abs(p.z) > 3 && Math.abs(p.z) < 6)
  assert.ok(p.jumpReady > 0)
  assert.ok(events.some((e) => e.type === 'cast'))
  assert.ok(events.some((e) => e.type === 'fire'))
  assert.ok(events.some((e) => e.type === 'nova'))
  assert.ok(!events.some((e) => e.type === 'hit'))
  assert.equal(p.combat, 0)
  assert.equal(p.hp, p.maxHp)
  assert.deepEqual(
    w.enemies.map((e) => e.hp),
    original,
  )
  assert.ok(w.enemies.every((e) => !e.aggro && !e.windup && !e.frozen))
  step(w, { new: { action: 'duel:enter' } })
  assert.ok(inArena(p))
})

test('Bolts must start and land outside the ward. Fresh mages can fight immediately on leaving', () => {
  const { w, p } = arrivals()
  const foe = w.enemies[0]
  Object.assign(foe, { x: 10, z: 0, frozen: 3 })
  w.enemies = [foe]
  const cast = () => step(w, { new: { cast: 0, auto: true } }, 0.02)
  const health = foe.hp
  p.x = 6
  cast()
  p.x = 6.01
  step(w, {}, 0.4)
  assert.equal(foe.hp, health)
  cast()
  p.x = 5.9
  step(w, {}, 0.4)
  assert.equal(foe.hp, health)
  p.x = 6.01
  cast()
  step(w, {}, 0.4)
  assert.ok(foe.hp < health && p.combat > 0)
})

test('A sheltered arrival cannot shield veterans from shots or collect rewards from nearby kills', () => {
  for (const crowd of [2, 80]) {
    const { w, p } = arrivals()
    const other = join(w, 'veteran', 'Reeve', { kills: 1 })
    for (let i = 2; i < crowd; i++) Object.assign(join(w, 'p' + i, 'Ally' + i), { x: -90, z: 0 })
    Object.assign(p, { x: 3, z: 0, safe: 0 })
    Object.assign(other, { x: 4.5, z: 0, safe: 0 })
    const foe = w.enemies[0]
    Object.assign(foe, { x: 3.2, z: 0, home: { x: 3.2, z: 0 }, hp: 1, cd: 0, aggro: true })
    w.enemies = [foe]
    w.bolts = [
      {
        owner: 'archer',
        id: 'incoming',
        kind: 'arrow',
        x: 2,
        z: 0,
        vx: 12,
        vz: 0,
        power: 12,
        hostile: true,
        life: 1,
      },
    ]
    const events = step(w, {}, 0.2)
    assert.equal(events.find((e) => e.type === 'attack')?.tx, other.x)
    assert.equal(p.hp, p.maxHp)
    assert.ok(other.hp < other.maxHp)
    const resources = [p.xp, p.gold, p.kills]
    step(w, { veteran: { cast: 2 } }, 0.05)
    assert.equal(other.kills, 2)
    assert.deepEqual([p.xp, p.gold, p.kills], resources)
    assert.ok(w.drops.every((d) => d.owner !== p.id))
  }
})
