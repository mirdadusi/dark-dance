import assert from 'node:assert/strict'
import { createWorld, join, step, saveWorld, loadWorld } from '../src/core/sim.js'
import { avaraCommand, avaraAction, avaraHazard, nearLine, atHalion } from '../src/expeditions/avara/avara.js'
import { AVARA, BASILICA, lines, ferry, windAt } from '../src/expeditions/avara/avara-plan.js'
import { horizons } from '../src/client/atlas/new-horizons.js'
import { height, walkable } from '../src/world/land.js'
import { pathTo } from '../src/world/paths.js'
import { expeditionCast } from '../src/render/actors/expedition-cast.js'

const move = (p, { x, z }) => Object.assign(p, { x, z })
const act = (c, action, p = c.p) => step(c.w, { [p.id]: { action } })
const use = (c, i, p = c.p) => act(c, avaraCommand(c.w, i), move(p, lines[i]))
function start(c, q = 0, duo = false) {
  c.w = createWorld()
  const mage = (id) => join(c.w, id, id, { version: 2, level: 49, avaraQuest: q })
  c.p = mage('me')
  if (duo) c.mate = mage('mate')
}
export const avaraSteps = {
  'a guest who has reached Halion'(c) {
    start(c)
    move(c.p, ferry)
  },
  'the guest boards and follows the road to the north'(c) {
    act(c, 'kite:0')
    assert.ok(nearLine(c.p, 0))
    c.route = [1, 3, 8, 10].map((i, n) => pathTo(lines[[0, 1, 3, 8][n]], lines[i], 1.5))
    use(c, 0)
  },
  'Kestrel Rise, the Gaol, Tarnholt and the Basilica are reachable in order and the ferry returns to Halion'(
    c,
  ) {
    assert.ok(c.route.every((path) => path?.length))
    assert.ok(atHalion(c.p))
  },
  'a rider at the south tether as the pennants turn white'(c) {
    start(c)
    move(c.p, lines[18])
    c.w.time = 80
    assert.ok(windAt(c.w.time).warning)
  },
  'the rider tries too early and then boards just before the wind drops'(c) {
    use(c, 18)
    assert.equal(c.p.gust, 0)
    c.w.time = 119.8
    use(c, 18)
    assert.ok(c.p.gust)
    for (let n = 0; n < 65; n++) step(c.w, {}, 0.1)
  },
  'the full flight arrives safely even after the gust ends'(c) {
    assert.equal(c.p.gust, 0)
    assert.ok(!windAt(c.w.time).gust && nearLine(c.p, 19))
  },
  'a mage reading Yrsa’s chart at Kestrel Rise'(c) {
    start(c)
    use(c, 1)
    c.gold = c.p.gold
  },
  'the mage ties a wrong line then the line pulling west'(c) {
    move(c.p, lines[2])
    act(c, 'line:25')
    assert.equal(c.p.avaraQuest, 1)
    act(c, 'line:26')
    act(c, 'line:26')
  },
  'the winch grants its chapter once and the Gaol opens'(c) {
    assert.equal(c.p.gold, c.gold + 225)
    assert.equal(avaraAction(c.w, c.p, 3), 'Enter the Sky Gaol')
  },
  'a mage who recovered the bell clapper'(c) {
    start(c, 3)
  },
  'the mage repairs the sail car, misses a note and plucks the knots in order'(c) {
    use(c, 8)
    assert.ok(avaraAction(c.w, c.p, 16))
    move(c.p, lines[9])
    act(c, 'line:28')
    act(c, 'line:30')
    assert.equal(c.p.knots, 0)
    for (const i of [28, 29, 30]) act(c, 'line:' + i)
  },
  'the Basilica unlock survives a reload and the tracing can be registered once'(c) {
    c.w = loadWorld(saveWorld(c.w))
    c.p = c.w.players.me
    assert.equal(avaraAction(c.w, c.p, 10), 'Enter the Basilica of Sails')
    assert.equal(avaraAction(c.w, c.p, 17), null)
    // The full journey and socket tests earn this checkpoint through combat.
    c.p.avaraQuest = 6
    const gold = c.p.gold
    use(c, 17)
    use(c, 8)
    use(c, 8)
    assert.equal(c.p.avaraQuest, 8)
    assert.equal(c.p.gold, gold)
    assert.equal(avaraAction(c.w, c.p, 8), null)
  },
  'two mages on opposite winches in the Sky Gaol'(c) {
    start(c, 2, true)
    move(c.mate, lines[7])
    use(c, 5)
    move(c.p, lines[6])
  },
  'one lowers the cage and tries to answer their own cue'(c) {
    use(c, 6)
    use(c, 7)
    assert.equal(c.w.avara.gaol.phase, 'brake')
  },
  'only the other mage can set the brake and open Varro’s guard'(c) {
    use(c, 7, c.mate)
    assert.equal(c.w.avara.gaol.phase, 'strike')
  },
  'a lone mage at the starboard cleat'(c) {
    start(c, 5)
    use(c, 12)
    move(c.p, lines[14])
  },
  'the mage plays both pairs of the Basilica score'(c) {
    for (const i of [14, 13, 14, 13]) use(c, i)
  },
  'the strike window and the protected keel agree with the Atlas'(c) {
    const s = c.w.avara.basilica
    const plan = horizons[0].stops[3]
    assert.equal(s.phase, 'strike')
    assert.ok(Math.abs(s.remaining - plan.cues.at(-1).seconds) < 0.2)
    assert.match(plan.counter, /keel/)
    assert.equal(avaraHazard({ x: BASILICA, z: -32 }, 2), false)
    assert.equal(avaraHazard(lines[13], 2), true)
  },
  'the cast of the two Avara rehearsals'(c) {
    c.plans = [horizons[0].stops[1], horizons[0].stops[3]]
  },
  'the two live wardens are resolved for rendering'(c) {
    c.cast = [1, 2].map((avaraBoss) => expeditionCast({ avaraBoss }))
  },
  'they use the same two Abyss rigs and scores as the Atlas'(c) {
    c.cast.forEach(({ abyss, ward }, i) => {
      const plan = c.plans[i]
      assert.equal(abyss, plan.rig.abyss)
      start(c, 5)
      use(c, i ? 12 : 5)
      const s = c.w.avara[ward]
      for (const [index, cue] of plan.cues.entries()) {
        assert.equal(s.phase, plan.phases[index])
        assert.ok(Math.abs(s.remaining - cue.seconds) < 0.2)
        if (cue.slot !== 2) use(c, (i ? [13, 14] : [6, 7])[cue.slot])
      }
    })
  },
  'the central path beneath Avara’s kite lines'(c) {
    c.road = Array.from({ length: 671 }, (_, i) => 670 - 2 * i)
  },
  'the height and collision fields are sampled along the road'(c) {
    c.samples = c.road.map((z) => ({ z, y: height(AVARA, z), open: walkable(AVARA, z) }))
  },
  'every sample stays on a finite walkable surface'(c) {
    for (const { z, y, open } of c.samples) assert.ok(Number.isFinite(y) && open, 'road at z=' + z)
  },
}
