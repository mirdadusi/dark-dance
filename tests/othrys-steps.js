import assert from 'node:assert/strict'
import { createWorld, join, step, saveWorld, loadWorld } from '../src/core/sim.js'
import { lineages, likeness, traits, lineageOf } from '../src/core/lineage.js'
import { atYewbridge, nearStation, othrysCommand, othrysAction } from '../src/expeditions/othrys/othrys.js'
import { stations, rail, chart, starfallAt } from '../src/expeditions/othrys/othrys-plan.js'
import { ridgeClock, ridgePrompt } from '../src/expeditions/othrys/othrys-ui.js'
import { journeyAt } from '../src/expeditions/expedition-ui.js'
import { climate } from '../src/world/climate.js'
import { horizons } from '../src/client/atlas/new-horizons.js'
import { bossPose } from '../src/client/atlas/shores-ui.js'
import { expeditionCast } from '../src/render/actors/expedition-cast.js'
const move = (p, { x, z }) => Object.assign(p, { x, z })
const act = (c, action, p = c.p) => step(c.w, { [p.id]: { action } })
const use = (c, i, p = c.p) => act(c, othrysCommand(c.w, i), move(p, stations[i]))
function start(c, othrysQuest = 0, partner) {
  c.w = createWorld()
  const mage = (id) => join(c.w, id, id, { version: 2, level: 61, othrysQuest })
  c.p = mage('me')
  if (partner) c.mate = move(mage('mate'), stations[partner])
}
export const othrysSteps = {
  'a first visitor at the Yewbridge rail platform'(c) {
    c.w = createWorld()
    c.p = join(c.w, 'me', 'Rune')
    move(c.p, rail)
    c.before = c.p.gold
  },
  'they board for Chalkhaven and immediately take the return train'(c) {
    act(c, 'rail:0')
    assert.ok(nearStation(c.p, 0))
    assert.equal(ridgePrompt(c.w, c.p)[0], 'rail:1')
    act(c, 'rail:1')
  },
  'both journeys are free and earlier chapters remain unclaimed'(c) {
    assert.ok(atYewbridge(c.p))
    assert.equal(c.before, c.p.gold)
    assert.equal(c.p.mirethQuest, 0)
    assert.equal(c.p.othrysQuest, 0)
  },
  'the last calm second on the high ridge'(c) {
    start(c)
    move(c.p, stations[18])
    c.w.time = 131
  },
  'the world clock crosses the warning and both starfall boundaries'(c) {
    c.sky = [131, 132, 143, 144, 179, 180].map((time) => {
      c.w.time = time
      const s = starfallAt(time)
      return [s.warning, s.falling, s.remaining, ridgeClock(time), climate(c.w, c.p).starGlow]
    })
  },
  'the instrument and the sky agree on twelve seconds of warning and thirty-six seconds of falling stars'(c) {
    assert.deepEqual(
      c.sky.map((x) => x.slice(0, 3)),
      [
        [false, false, 1],
        [true, false, 12],
        [true, false, 1],
        [false, true, 36],
        [false, true, 1],
        [false, false, 132],
      ],
    )
    assert.match(c.sky[1][3], /Dust rising/)
    assert.match(c.sky[3][3], /Starfall/)
    assert.equal(c.sky[3][4], 1)
    assert.equal(c.sky[5][4], 0)
  },
  'an iron seed on Bram’s scale'(c) {
    start(c)
    use(c, 1)
    c.gold = c.p.gold
  },
  'a traveller puts down two marks, reloads and adds three'(c) {
    move(c.p, stations[2])
    act(c, 'cog:25')
    c.w = loadWorld(saveWorld(c.w))
    c.p = c.w.players.me
    assert.equal(c.p.weights, 2)
    act(c, 'cog:26')
    act(c, 'cog:26')
  },
  'the press opens once and the traveller keeps the reward'(c) {
    assert.equal(c.p.othrysQuest, 2)
    assert.ok(othrysAction(c.w, c.p, 3))
    assert.equal(c.p.gold - c.gold, 285)
  },
  'a traveller with the finished pin at Soren’s gauge'(c) {
    start(c, 3)
    use(c, 8)
  },
  'they try a displaced tracing before aligning the two northern stars'(c) {
    move(c.p, stations[9])
    act(c, 'cog:27')
    assert.equal(c.p.othrysQuest, 4)
    assert.ok(!othrysAction(c.w, c.p, 10))
    act(c, 'cog:28')
  },
  'only the aligned tracing releases the crater stair and the express remains open'(c) {
    assert.equal(c.p.othrysQuest, 5)
    assert.ok(othrysAction(c.w, c.p, 10))
    assert.ok(othrysAction(c.w, c.p, 16))
  },
  'a mage carrying the restored chart'(c) {
    start(c, 7)
    move(c.p, stations[0])
  },
  'they try to record it from Chalkhaven and then twice from Halion'(c) {
    act(c, 'cog:19')
    assert.equal(c.p.othrysQuest, 7)
    move(c.p, chart)
    assert.equal(journeyAt(c.p).prompt(c.w, c.p)[0], 'cog:19')
    act(c, 'cog:19')
    c.gold = c.p.gold
    act(c, 'cog:19')
  },
  'only the first visit to Yrsa’s chart completes the journey'(c) {
    assert.equal(c.p.othrysQuest, 8)
    assert.equal(c.gold, c.p.gold)
    assert.ok(!othrysAction(c.w, c.p, 19))
  },
  'two mages on opposite sides of the iron press'(c) {
    start(c, 2, 7)
    use(c, 5)
  },
  'the first stamps, tries to turn the die and then yields to the second'(c) {
    use(c, 6)
    use(c, 7)
    assert.equal(c.w.othrys.forge.phase, 'turn')
    use(c, 7, c.mate)
  },
  'only the other mage can turn the die before the final stamp opens Inara’s guard'(c) {
    assert.equal(c.w.othrys.forge.phase, 'stampAgain')
    use(c, 6)
    assert.equal(c.w.othrys.forge.phase, 'strike')
    assert.ok(c.w.othrys.forge.remaining > 4.8)
  },
  'two mages before the chained axle'(c) {
    start(c, 5, 14)
    use(c, 12)
  },
  'they alternate all three pairs and replay the first lock at the last tooth'(c) {
    use(c, 13)
    c.late = othrysCommand(c.w, 14)
    use(c, 14, c.mate)
    use(c, 13)
    use(c, 14, c.mate)
    use(c, 13)
    act(c, c.late, c.mate)
  },
  'the replay is harmless and the final lock opens Kharon’s guard for six seconds'(c) {
    const a = c.w.othrys.axis
    assert.equal(a.phase, 'lockInner')
    use(c, 14, c.mate)
    assert.equal(a.phase, 'strike')
    assert.ok(a.remaining <= 6 && a.remaining > 5.8)
  },
  'the existing human, dwarf and dark elf saves'(c) {
    c.keys = []
  },
  'both appearances of each lineage enter the new region'(c) {
    for (const l of lineages)
      for (const appearance of ['woman', 'man']) {
        const w = createWorld()
        const p = join(w, 'me', 'Rune', { version: 2, appearance, ...traits(l.id) })
        move(p, rail)
        step(w, { me: { action: 'rail:0' } })
        assert.ok(nearStation(p, 0))
        const after = loadWorld(saveWorld(w)).players.me
        assert.equal(after.appearance, appearance)
        assert.equal(lineageOf(after).id, l.id)
        c.keys.push(likeness(after))
      }
  },
  'they retain their appearance and all six portrait keys remain distinct'(c) {
    assert.equal(new Set(c.keys).size, 6)
  },
  'the forge and axle rehearsal cues'(c) {
    c.scores = horizons[2].stops.filter((s) => s.boss)
  },
  'the engine resolves the live Othrys wardens'(c) {
    c.rigs = [1, 2].map((othrysBoss) => expeditionCast({ othrysBoss }))
  },
  'the two existing rigs match the Atlas and each control has a corresponding animation phase'(c) {
    assert.equal(c.scores.length, 2)
    c.scores.forEach((s, j) => {
      const { abyss, ward } = c.rigs[j]
      assert.equal(abyss, s.rig.abyss)
      start(c, j ? 5 : 2)
      use(c, j ? 12 : 5)
      const f = c.w.othrys[ward]
      for (const [index, cue] of s.cues.entries()) {
        const pose = bossPose(s, { phase: 'active', index, cue, remaining: cue.seconds }, 0)
        assert.equal(pose.othrys.phase, f.phase)
        assert.ok(Math.abs(cue.seconds - f.remaining) < 0.2)
        if (cue.slot !== 2) use(c, j ? 13 : 6)
      }
    })
  },
}
