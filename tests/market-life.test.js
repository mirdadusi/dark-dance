import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { streetPeople, streetPosition } from '../src/world/streets.js'
import { workers } from '../src/world/market-life.js'
import { interaction } from '../src/client/expansion.js'
import { walkable } from '../src/world/land.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'
import { breakables, REPAIR_SECONDS, shatterArea, shatterBolt } from '../src/core/breakables.js'
import { breakableArt } from '../src/render/world/breakable-art.js'
import { leave, advanceTime, createWorld, join, step, saveWorld, loadWorld } from '../src/core/sim.js'

test('All fourteen new residents rest at work, move on the realm clock and offer accessible conversations', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Mervyn')
  let night = 0
  for (const worker of workers) {
    const i = streetPeople.indexOf(worker)
    assert.ok(i >= 7)
    if (!streetPosition(i, 520).resting) night++
    let walks = false,
      talks = false,
      works = false
    let previous
    for (w.time = 0; w.time < 75; w.time += 0.25) {
      const pos = streetPosition(i, w.time)
      assert.deepEqual(pos, streetPosition(i, w.time))
      assert.ok(walkable(pos.x, pos.z))
      if (previous)
        assert.ok(Math.hypot(previous.x - pos.x, previous.z - pos.z) <= worker.speed * 0.25 + 1e-8)
      if (pos.velocity > 0) walks = true
      if (pos.work > 0) works = true
      Object.assign(p, { x: pos.x, z: pos.z })
      if (interaction(p, w)?.[1] === 'Talk to ' + worker.name) talks = true
      previous = pos
    }
    assert.ok(walks && works && talks, worker.name)
  }
  assert.equal(night, 2)
})

test('All prop slots are reachable and every deep floor has mana urns in the side aisles', () => {
  for (const [slot, prop] of breakables.entries()) {
    assert.equal(prop.slot, slot)
    assert.ok(walkable(prop.x, prop.z), JSON.stringify(prop))
  }
  for (const { cx } of floors)
    assert.equal(breakables.filter((p) => Math.abs(p.x - cx) === 24 && p.kind === 'mana').length, 4)
})

test('Aimed spells shatter objects once across player casts, saves and reloads, with timed repairs', () => {
  const w = createWorld()
  join(w, 'me', 'Mervyn')
  join(w, 'ally', 'Amy')
  const cast = { cast: 0, ax: 3.2, az: -3.2 }
  const events = step(w, { me: cast, ally: cast }, 0.5)
  assert.equal(events.filter((e) => e.type === 'shatter' && e.slot === 0).length, 1)
  assert.ok(w.broken[0] > w.time)
  leave(w, 'me')
  leave(w, 'ally')
  const restored = loadWorld(saveWorld(w), { party: true })
  assert.deepEqual(restored.broken, w.broken)
  advanceTime(restored, REPAIR_SECONDS)
  assert.deepEqual(restored.broken, {})
  const old = saveWorld(w)
  delete old.world.broken
  assert.deepEqual(loadWorld(old, { party: true }).broken, {})
  old.world.broken = { 0: 1, 1: 'invalid', 2000: 1, 2: Infinity }
  assert.deepEqual(loadWorld(old, { party: true }).broken, { 0: 1 })
})

test('Wood and urns shatter in a burst, only the shattering mage can recover mana, limited by capacity', () => {
  const w = createWorld()
  const a = join(w, 'me', 'Mervyn'),
    b = join(w, 'ally', 'Amy')
  const p = breakables.find((p) => p.kind === 'mana' && p.x > 1750)
  Object.assign(a, { x: p.x, z: p.z, mp: a.maxMp - 4 })
  Object.assign(b, { x: p.x, z: p.z, mp: 10 })
  const events = []
  shatterArea(w, a, p, 2, events)
  assert.equal(events.filter((e) => e.kind === 'mana').length, 1)
  assert.equal(events.find((e) => e.kind === 'mana').mana, 4)
  assert.equal(a.mp, a.maxMp)
  shatterBolt(w, { ...p, owner: 'ally', vx: 1, vz: 0 }, events)
  assert.equal(b.mp, 10)
  const attempts = step(w, { me: { cast: 2 } }, 0.2)
  assert.ok(!attempts.some((e) => e.type === 'shatter' && e.slot === p.slot))
})

test('Destruction batches intact meshes and bounds fragment counts, even during overlapping bursts', () => {
  const scene = new T.Scene()
  const art = breakableArt(scene, () => {})
  const w = createWorld(),
    p = join(w, 'me', 'Mervyn')
  art.tick(w, p, 0)
  const intact = () => scene.children.slice(0, 4).reduce((sum, m) => sum + m.count, 0)
  const debris = () => scene.children.slice(4).reduce((sum, m) => sum + m.count, 0)
  const before = intact()
  const shots = step(w, { me: { cast: 2 } }, 0.1).filter((e) => e.type === 'shatter')
  assert.equal(shots.length, 5)
  for (let i = 0; i < 5; i++) for (const shot of shots) art.hit(shot)
  art.tick(w, p, 0.1)
  assert.equal(intact(), before - shots.length)
  assert.ok(debris() > 0 && debris() <= 192)
  for (const m of scene.children) {
    assert.ok(m.instanceMatrix.array.every(Number.isFinite))
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
  }
  for (let i = 0; i < 90; i++) art.tick(w, p, 0.05)
  assert.equal(debris(), 0)
  advanceTime(w, REPAIR_SECONDS)
  art.tick(w, p, 0.1)
  assert.equal(intact(), before)
})
