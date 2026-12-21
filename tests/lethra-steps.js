import assert from 'node:assert/strict'
import { createWorld, join, step, loadWorld, saveWorld } from '../src/core/sim.js'
import { lineages, likeness, appearanceChange } from '../src/core/lineage.js'
import { expeditionCast } from '../src/render/actors/expedition-cast.js'
import { walkable } from '../src/world/land.js'
import { pathTo, walkGuide, followGuide } from '../src/world/paths.js'
import { ridge } from '../src/expeditions/norrveil/norrveil.js'
import { beacons } from '../src/expeditions/norrveil/norrveil-plan.js'
import { LETHRA, PARALLAX, skiff, dials, eclipseAt } from '../src/expeditions/lethra/lethra-plan.js'
import {
  lethraCommand,
  lethraFight,
  lethraLord,
  lethraRewards,
  atSkallvik,
} from '../src/expeditions/lethra/lethra.js'
import { lunarPrompt } from '../src/expeditions/lethra/lethra-ui.js'
import { voyageTarget } from '../src/expeditions/expedition-ui.js'
import { shores } from '../src/client/atlas/far-shores.js'

const move = (p, { x, z }) => Object.assign(p, { x, z })
const act = (c, action, p = c.p) => step(c.w, { [p.id]: { action } })
function begin(c, i, stage, duo = false) {
  c.w = createWorld()
  c.p = move(join(c.w, 'me', 'Rune'), dials[i])
  c.p.lethraQuest = stage
  if (duo) {
    c.b = move(join(c.w, 'peer', 'Veil'), dials[13])
    c.b.lethraQuest = stage
  }
}
function use(c, i, p = c.p) {
  move(p, dials[i])
  act(c, lethraCommand(c.w, i), p)
}
function strike(c, z, seconds) {
  const score = shores[2].stops[z === 1 ? 1 : 3].cues
  assert.equal(score.at(-1).seconds, seconds)
  const f = lethraFight(c.w, z)
  assert.equal(f.phase, 'strike')
  assert.equal(f.remaining, seconds - 1 / 60)
}
export const lethraSteps = {
  'a traveller at the Hushwater icebreaker'(c) {
    c.w = createWorld()
    c.p = move(join(c.w, 'me', 'Rune'), ridge)
    act(c, 'ice:0')
    c.scrolls = [...c.p.scrolls]
  },
  'the guide leads north to Skallvik and the skiff departs'(c) {
    const goal = voyageTarget(c.p, 'ice' + beacons.length)
    assert.deepEqual([goal.x, goal.z], [skiff.x, skiff.z])
    const route = walkGuide(c.p, goal, goal.range, goal.name)
    assert.ok(route)
    for (let tick = 0; tick < 800; tick++) {
      const input = followGuide(c.p, route, tick * 50)
      if (!input) break
      step(c.w, { me: input }, 0.05)
    }
    assert.ok(atSkallvik(c.p))
    act(c, 'skiff:0')
  },
  'Stillglass is reached with all scrolls intact and the skiff can return'(c) {
    assert.equal(c.p.x, LETHRA)
    assert.equal(c.p.z, dials[0].z)
    act(c, 'skiff:1')
    assert.ok(atSkallvik(c.p))
    assert.deepEqual(c.p.scrolls, c.scrolls)
  },
  'the four Lethra landmarks and the suspended gallery'(c) {
    c.points = [0, 3, 8, 10].map((i) => dials[i])
  },
  'a route is requested for each long leg and the mirror stairs'(c) {
    c.legs = c.points.slice(1).map((p, j) => pathTo(c.points[j], p))
    c.stair = pathTo(dials[4], dials[5])
  },
  'the three legs span 1340 metres north and the gallery route skirts the open stairwell'(c) {
    assert.deepEqual(
      c.points.slice(1).map((p, j) => c.points[j].z - p.z),
      [390, 560, 390],
    )
    for (const leg of c.legs) assert.ok(leg?.length)
    assert.ok(!walkable(PARALLAX, 0))
    assert.ok(c.stair?.length)
    let start = dials[4]
    for (const end of c.stair) {
      const n = Math.ceil(Math.hypot(start.x - end.x, start.z - end.z) * 10)
      for (let j = 1; j <= n; j++)
        assert.ok(walkable(start.x + ((end.x - start.x) * j) / n, start.z + ((end.z - start.z) * j) / n))
      start = end
    }
  },
  'two clocks reading the last minute of the plateau cycle'(c) {
    c.clocks = [0, 180 * 33]
  },
  'the bells reach second 140 and the cycle repeats'(c) {
    c.times = c.clocks.map((offset) => [139.99, 140, 179.99, 180].map((t) => eclipseAt(t + offset)))
  },
  'both skies show forty seconds of totality and clear together at 180'(c) {
    for (const cycle of c.times) {
      assert.deepEqual(
        cycle.map((e) => e.totality),
        [false, true, true, false],
      )
      assert.equal(cycle[1].remaining, 40)
      assert.equal(cycle[3].t, 0)
    }
  },
  'a mage with a lens in the belfry'(c) {
    begin(c, 2, 1)
  },
  'the mage chooses the fifth hour and then its reflection'(c) {
    act(c, 'dial:18')
    c.wrong = c.p.lethraQuest
    act(c, 'dial:19')
  },
  'only the reflected seventh hour opens the Vault'(c) {
    assert.equal(c.wrong, 1)
    assert.equal(c.p.lethraQuest, 2)
  },
  'an explorer at the meridian ring outside totality'(c) {
    begin(c, 9, 4)
    assert.ok(!eclipseAt(c.w.time).totality)
  },
  'the explorer tries north then turns west one step and reloads'(c) {
    act(c, 'dial:23')
    assert.equal(c.p.lethraQuest, 4)
    act(c, 'dial:21')
    c.w = loadWorld(saveWorld(c.w))
    c.p = c.w.players.me
  },
  'the northwest alignment can open the Crown immediately and pays once'(c) {
    assert.equal(c.p.bearing, 7)
    const original = c.p.gold
    act(c, 'dial:23')
    assert.equal(c.p.lethraQuest, 5)
    act(c, 'dial:23')
    assert.equal(c.p.gold - original, lethraRewards[2][0])
    assert.ok(!eclipseAt(c.w.time).totality)
  },
  'a solo explorer at the suspended lens'(c) {
    begin(c, 5, 2)
    use(c, 5)
  },
  'the moon lens and its solo answer are operated'(c) {
    use(c, 7)
    assert.match(lunarPrompt(c.w, c.p)[1], /solo lever/)
    use(c, 7)
  },
  'the Many-Faced One is exposed for the four seconds in the score'(c) {
    strike(c, 1, 4)
  },
  'two eligible mages at the east and west shutters'(c) {
    begin(c, 12, 5, true)
    use(c, 12)
  },
  'they exchange shade then try the stale east cue and another single-handed pass'(c) {
    c.old = lethraCommand(c.w, 14)
    use(c, 14)
    use(c, 13, c.b)
    assert.equal(c.w.lethra.crown.phase, 'shutterEast')
    act(c, c.old)
    assert.equal(c.w.lethra.crown.phase, 'shutterEast')
    use(c, 14)
    use(c, 13)
  },
  'both stale and repeated inputs are rejected until the partner closes the last shutter'(c) {
    assert.equal(c.w.lethra.crown.phase, 'shutterWest')
    use(c, 13, c.b)
    strike(c, 2, 5)
  },
  'one explorer on the east platform'(c) {
    begin(c, 12, 5)
    use(c, 12)
  },
  'the explorer follows all four cues without a partner'(c) {
    c.responses = []
    for (let i = 0; i < 4; i++) {
      move(c.p, dials[14])
      c.responses.push(lunarPrompt(c.w, c.p)[1])
      use(c, 14)
    }
  },
  'the solo lever covers both west cues and totality opens for five seconds'(c) {
    assert.deepEqual(
      c.responses.map((t) => t.includes('solo lever')),
      [false, true, false, true],
    )
    strike(c, 2, 5)
  },
  'the Lethra rehearsal pair and six existing mage looks'(c) {
    c.looks = lineages.flatMap((l) =>
      ['man', 'woman'].map((a) => likeness(appearanceChange('appearance:' + l.prefix + a))),
    )
  },
  'the playable wardens are matched to their Orsava designs'(c) {
    c.designs = [5, 12].map((i, j) => {
      begin(c, i, j ? 5 : 2)
      use(c, i)
      const boss = lethraLord(c.w, j + 1)
      assert.equal(boss.sunBoss, undefined)
      assert.equal(c.p.sunQuest, 0)
      return [boss.name, expeditionCast(boss).variant, expeditionCast({ sunBoss: j + 1 }).variant]
    })
  },
  'both reuse the recorded rigs without acquiring Orsava quest state'(c) {
    assert.deepEqual(c.looks, ['man', 'woman', 'elf-man', 'elf-woman', 'dwarf-man', 'dwarf-woman'])
    assert.deepEqual(
      c.designs,
      [1, 3].map((i) => {
        const site = shores[2].stops[i]
        return [site.boss, site.rig.variant, site.rig.variant]
      }),
    )
  },
}
