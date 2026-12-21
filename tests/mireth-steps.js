import assert from 'node:assert/strict'
import { createWorld, join, step, saveWorld, loadWorld } from '../src/core/sim.js'
import { lineages, likeness, appearanceChange } from '../src/core/lineage.js'
import {
  mirethCommand,
  mirethAction,
  mirethHazard,
  nearRoot,
  atTarnholt,
} from '../src/expeditions/mireth/mireth.js'
import { MIRETH, NURSERY, roots, barge, fogAt } from '../src/expeditions/mireth/mireth-plan.js'
import { mirethAir } from '../src/expeditions/mireth/mireth-air.js'
import { orchardClock } from '../src/expeditions/mireth/mireth-ui.js'
import { horizons } from '../src/client/atlas/new-horizons.js'
import { bossPose } from '../src/client/atlas/shores-ui.js'
import { pathTo } from '../src/world/paths.js'
import { expeditionCast } from '../src/render/actors/expedition-cast.js'
const move = (p, { x, z }) => Object.assign(p, { x, z })
const act = (c, action, p = c.p) => step(c.w, { [p.id]: { action } })
const use = (c, i, p = c.p) => act(c, mirethCommand(c.w, i), move(p, roots[i]))
function start(c, q = 0, duo = false) {
  c.w = createWorld()
  const mage = (id) => join(c.w, id, id, { version: 2, level: q ? 55 : 1, mirethQuest: q })
  c.p = mage('me')
  if (duo) c.mate = mage('mate')
}
function reload(c) {
  c.w = loadWorld(saveWorld(c.w))
  c.p = c.w.players.me
}
export const mirethSteps = {
  'a new visitor at Tarnholt’s reed pier'(c) {
    start(c)
    move(c.p, barge)
  },
  'the barge docks at Iverfen and the traveller plots a journey north'(c) {
    act(c, 'rush:0')
    assert.ok(nearRoot(c.p, 0))
    c.route = [1, 3, 8, 10].map((i, n) => pathTo(roots[[0, 1, 3, 8][n]], roots[i], 1.5))
    use(c, 0)
  },
  'the register, the Grove, Yewbridge and the Nursery are reachable and the barge takes the visitor back'(c) {
    assert.ok(c.route.every((path) => path?.length))
    assert.ok(atTarnholt(c.p))
  },
  'the realm clock on the drowned canal'(c) {
    c.lane = MIRETH - 12
    c.bough = MIRETH + 12
  },
  'the cycle enters warning, dense fog and clear air'(c) {
    c.fog = Array.from({ length: 151 }, (_, s) => fogAt(s))
  },
  'the map warns for ten seconds and the canopy stays clearer for the forty-five seconds of fog'(c) {
    assert.equal(c.fog.filter((f) => f.warning).length, 10)
    assert.equal(c.fog.filter((f) => f.fog).length, 45)
    assert.match(orchardClock(95), /fog in 10s/)
    assert.match(orchardClock(105), /clears in 45s/)
    assert.ok(mirethAir(120, c.bough, 440).far > mirethAir(120, c.lane, 440).far)
    assert.equal(c.fog[150].fog, false)
  },
  'a mage with the tracing on Iona’s register'(c) {
    start(c)
    use(c, 1)
    c.gold = c.p.gold
  },
  'the mage lights the ferry steps twice, reloads and lights the mill'(c) {
    use(c, 18)
    use(c, 18)
    assert.equal(c.p.mirethQuest, 1)
    reload(c)
    assert.equal(c.p.lamps, 2)
    use(c, 2)
    use(c, 2)
  },
  'both streets are lit and the first chapter pays only once'(c) {
    assert.equal(c.p.lamps, 3)
    assert.equal(c.p.mirethQuest, 2)
    assert.equal(c.p.gold, c.gold + 255)
    assert.ok(mirethAction(c.w, c.p, 3))
  },
  'the silver pear recovered from Liora'(c) {
    start(c, 3)
    c.gold = c.p.gold
  },
  'the mage opens it at Bram’s bench and tries two different scars'(c) {
    use(c, 8)
    assert.ok(mirethAction(c.w, c.p, 15))
    move(c.p, roots[9])
    act(c, 'root:26')
    assert.equal(c.p.mirethQuest, 4)
    act(c, 'root:27')
  },
  'the triangular graft opens the Nursery and its payment survives a reload'(c) {
    reload(c)
    act(c, 'root:27')
    assert.equal(c.p.mirethQuest, 5)
    assert.equal(c.p.gold, c.gold + 390)
    assert.ok(mirethAction(c.w, c.p, 10))
  },
  'two mages on opposite sides of Liora’s pool'(c) {
    start(c, 2, true)
    move(c.mate, roots[7])
    use(c, 5)
    move(c.p, roots[6])
  },
  'the leader tries to cover the pool alone and the partner answers instead'(c) {
    use(c, 6)
    use(c, 7)
    assert.equal(c.w.mireth.grove.phase, 'veil')
    use(c, 7, c.mate)
    assert.equal(c.w.mireth.grove.phase, 'lampAgain')
  },
  'a second lamp opens a four-second strike and the rooted circle offers shelter'(c) {
    use(c, 6)
    const f = c.w.mireth.grove
    assert.equal(f.phase, 'strike')
    assert.ok(Math.abs(f.remaining - 4) < 0.2)
    assert.equal(mirethHazard(roots[6], 1), false)
    assert.equal(mirethHazard(roots[7], 1), true)
  },
  'a solo mage at the first graft'(c) {
    start(c, 5)
    use(c, 12)
    move(c.p, roots[13])
  },
  'the mage cuts and binds both rows'(c) {
    for (let n = 0; n < 4; n++) use(c, 13)
  },
  'Orren opens for six seconds and only the planting beds shelter the mage'(c) {
    const s = c.w.mireth.nursery
    assert.equal(s.phase, 'strike')
    assert.ok(Math.abs(s.remaining - 6) < 0.2)
    for (const x of [-5, 0, 5]) assert.equal(mirethHazard({ x: NURSERY + x, z: -42 }, 2), x === 0)
  },
  'the mage choices before the forest crossing'(c) {
    c.choices = lineages.flatMap((l) => ['woman', 'man'].map((a) => l.prefix + a))
  },
  'both dark elf appearances are selected'(c) {
    c.elves = c.choices
      .filter((name) => name.startsWith('elf-'))
      .map((id) => appearanceChange('appearance:' + id))
  },
  'each still resolves to its original dark elf identity and the mage roster has six choices'(c) {
    assert.equal(new Set(c.choices).size, 6)
    assert.deepEqual(c.elves.map(likeness), ['elf-woman', 'elf-man'])
    assert.ok(c.elves.every((p) => p.darkElf && !p.dwarf))
  },
  'the two Mireth rehearsal scores'(c) {
    c.plans = [horizons[1].stops[1], horizons[1].stops[3]]
  },
  'the renderer receives a live Grove or Nursery warden'(c) {
    c.rigs = [1, 2].map((mirethBoss) => expeditionCast({ mirethBoss }))
  },
  'the existing Abyss rigs and their opening gestures match the two rehearsals'(c) {
    c.rigs.forEach(({ abyss, ward }, i) => {
      const score = c.plans[i]
      assert.equal(abyss, score.rig.abyss)
      start(c, 5)
      use(c, i ? 12 : 5)
      const s = c.w.mireth[ward]
      const pose = bossPose(
        score,
        { phase: 'active', index: 0, cue: score.cues[0], remaining: score.cues[0].seconds },
        0,
      )
      assert.equal(pose.mireth.phase, s.phase)
      assert.ok(Math.abs(pose.mireth.remaining - s.remaining) < 0.2)
    })
  },
}
