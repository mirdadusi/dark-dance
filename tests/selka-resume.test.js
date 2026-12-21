import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, leave, resumeHero, step } from '../src/core/sim.js'
import { SELKA, reeds } from '../src/expeditions/selka/selka-plan.js'
import { walkable } from '../src/world/land.js'
import { pathTo } from '../src/world/paths.js'

const sentries = (w) => w.enemies.filter((e) => e.selkaPack === 1)

function clearedMill() {
  const w = createWorld()
  w.publicRealm = true
  join(w, 'vale', 'Vale')
  const p = join(w, 'reed', 'Reed', { selkaQuest: 2 })
  Object.assign(p, { x: reeds[3].x, z: reeds[3].z })
  step(w, { reed: { action: 'reed:3' } })
  assert.equal(sentries(w).length, 2)
  w.enemies = w.enemies.filter((e) => e.selkaPack !== 1)
  leave(w, p.id)
  return { w, p }
}

test('Returning to a dormant mill wakes only its sentries and preserves an existing cooldown', () => {
  const { w, p } = clearedMill()
  const due = w.selka.renew[1]
  resumeHero(w, p.id, p)
  step(w)
  assert.equal(w.selka.renew[1], due)
  assert.equal(sentries(w).length, 0)
  leave(w, p.id)
  w.time = due
  step(w)
  assert.equal(w.selka.renew[1], 0)
  resumeHero(w, p.id, p)
  step(w, {}, 1)
  assert.equal(sentries(w).length, 2)
  assert.equal(w.selka.renew[0], 0)
  assert.equal(w.selka.renew[2], 0)
})

test('A reconnect on a cleared guard post still defers its respawn until the player moves away', () => {
  const { w, p } = clearedMill()
  w.time = w.selka.renew[1]
  step(w)
  const hero = resumeHero(w, p.id, { ...p, z: 0 })
  step(w, {}, 1)
  assert.equal(sentries(w).length, 0)
  hero.z = reeds[4].z
  w.time += 31
  step(w)
  assert.equal(sentries(w).length, 2)
})

test('The guide can reach the cutter from either side of the northern Highweir tower and return', () => {
  for (const x of [SELKA - 16, SELKA + 16]) {
    const tower = { x, z: -166 }
    assert.ok(walkable(x, tower.z))
    for (const [from, to] of [
      [tower, reeds[0]],
      [reeds[0], tower],
    ]) {
      const path = pathTo(from, to, 1.65)
      assert.ok(path?.length)
      assert.ok(path.every((p) => walkable(p.x, p.z)))
      assert.ok(Math.hypot(path.at(-1).x - to.x, path.at(-1).z - to.z) <= 1.65)
    }
  }
})
