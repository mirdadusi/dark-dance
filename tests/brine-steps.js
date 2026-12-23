import assert from 'node:assert/strict'
import { createWorld, join, step, saveWorld, loadWorld } from '../src/core/sim.js'
import { COMBAT_RATE, MAX_LEVEL, xpFor, xpUntil } from '../src/core/ascent.js'
import { ports } from '../src/expeditions/eirn/eirn-plan.js'
import { nearPort, fen, bride } from '../src/expeditions/eirn/eirn.js'
import { WAYPOINTS } from '../src/world/places.js'

function pair(c) {
  c.w = createWorld()
  c.a = join(c.w, 'a', 'Helle', { level: 20 })
  c.b = join(c.w, 'b', 'Vey', { level: 18 })
  const action = 'travel:' + WAYPOINTS.indexOf(fen)
  step(c.w, { a: { action }, b: { action } })
}
function sail(c) {
  step(c.w, { a: { action: 'sail:0' }, b: { action: 'sail:0' } })
}
function use(c, p, i) {
  const { x, z } = ports[i]
  Object.assign(p, { x, z })
  step(c.w, { [p.id]: { action: 'coast:' + i } })
}
function orchard(c) {
  pair(c)
  sail(c)
  for (const i of [1, 2, 3]) for (const p of [c.a, c.b]) use(c, p, i)
}
function raiseShip(c) {
  use(c, c.a, 4)
  use(c, c.b, 5)
  use(c, c.a, 6)
  use(c, c.b, 7)
}
export const brineSteps = {
  'two mages at the Fen of Bells': pair,
  'both take the ferry': sail,
  'they arrive at the return boat with separate quest records'(c) {
    assert.ok(nearPort(c.a, 0) && nearPort(c.b, 0))
    use(c, c.a, 1)
    assert.deepEqual([c.a.eirnQuest, c.b.eirnQuest], [1, 0])
  },
  'two keepers of the bell rope in the Orchard': orchard,
  'they split the three capstans and only one reads the log': raiseShip,
  'the ship rises for both and only the reader can summon Vessa'(c) {
    assert.equal(c.w.eirn.mask, 7)
    use(c, c.a, 8)
    assert.ok(!bride(c.w))
    use(c, c.b, 8)
    assert.ok(bride(c.w))
  },
  'Vessa has appeared in the Salt Cathedral'(c) {
    orchard(c)
    raiseShip(c)
    use(c, c.b, 8)
    assert.equal(bride(c.w).unveiled, 0)
  },
  'a companion rings the bell missing from the log'(c) {
    use(c, c.a, 9 + c.w.eirn.bell)
  },
  'the veil opens for fourteen seconds and the bell ringer has earned assist credit'(c) {
    assert.equal(bride(c.w).unveiled, 14)
    assert.ok(c.w.eirn.run > 0)
    assert.equal(c.a.bridalRun, c.w.eirn.run)
  },
  'a level 25 mage with a legacy save'(c) {
    const w = createWorld()
    join(w, 'me', 'Tern', { level: 25, xp: 17 })
    c.record = saveWorld(w)
    c.record.world.players.me.mastery = [1, 2, 1, 1, 2, 2]
    delete c.record.world.eirn
    delete c.record.world.players.me.xpCurve
  },
  'the game restores the mage'(c) {
    c.w = loadWorld(c.record)
  },
  'all six original choices survive and level 30 stays locked'(c) {
    step(c.w, { me: { action: 'mastery:6:2' } })
    const p = c.w.players.me
    assert.deepEqual(p.mastery.slice(0, 7), [1, 2, 1, 1, 2, 2, 0])
    assert.equal(p.xp, Math.floor(17 * 378201 / 2082))
  },
  'a new mage and the full experience schedule'(c) {
    c.mage = join(createWorld(), 'me', 'Tern')
  },
  'the mage compares the price of every successive level'(c) {
    c.costs = Array.from({ length: MAX_LEVEL - 1 }, (_, i) => xpFor(i + 1))
  },
  'all 99 costs grow strictly and add up to the experience needed for level 100'({ costs, mage }) {
    assert.equal(COMBAT_RATE, 4)
    assert.equal(costs.length, 99)
    assert.ok(costs.every((n, i) => n > (costs[i - 1] ?? 0)))
    assert.equal(
      costs.reduce((sum, n) => sum + n, 0),
      xpUntil(mage),
    )
    assert.equal(xpUntil(mage, 10), 48229)
    assert.equal(xpUntil(mage, 85), 13180481103)
    assert.equal(xpUntil(mage), 267762245970)
  },
  'an older level 10 mage nearly halfway to the next level'(c) {
    const w = createWorld()
    join(w, 'me', 'Tern', { level: 10 })
    c.record = saveWorld(w)
    const p = c.record.world.players.me
    delete p.xpCurve
    p.xp = 208 // floor(417 / 2)
  },
  'the new bar is within one point of its previous fraction and a second save preserves it exactly'({ w }) {
    const p = w.players.me
    assert.equal(p.level, 10)
    assert.equal(p.xp, Math.floor(208 * 22973 / 417))
    assert.equal(loadWorld(saveWorld(w)).players.me.xp, p.xp)
  },
}
