import assert from 'node:assert/strict'
import { continents, crossing } from '../src/client/atlas/horizon.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'
import { expeditions } from '../src/expeditions/regions.js'
import { createWorld, join, SPELLS } from '../src/core/sim.js'
import { lineages, traits, likeness } from '../src/core/lineage.js'
import { shores } from '../src/client/atlas/far-shores.js'
import { rehearsal } from '../src/client/atlas/rehearsal.js'
import { shorePage } from '../src/client/atlas/shores-ui.js'
import { mageStudy } from '../src/client/codex/field-codex.js'

const saved = () => structuredClone({ routes: continents.map((_, i) => crossing(i)), rooms: expeditions })
const fights = () => shores.flatMap((s) => s.stops.filter((a) => a.boss))
export const shoreSteps = {
  'a traveller reading the three open crossings'(c) {
    c.base = saved()
  },
  'the traveller inspects all twelve stops on the Far Shores'(c) {
    c.places = shores.flatMap((s, i) => s.stops.map((site, j) => ({ site, page: shorePage(i, j) })))
  },
  'the twelve stops are playable through their three original crossings'({ base, places }) {
    assert.equal(places.length, 12)
    assert.equal(new Set(places.map((p) => p.site.name)).size, 12)
    assert.equal(places.filter((p) => p.site.boss).length, 6)
    for (const { page, site } of places) {
      assert.match(page, /Playable/)
      assert.ok(page.includes(site.name))
      assert.doesNotMatch(page, /data-do=|travel:|data-route=|scroll:/)
      assert.ok(!('x' in site || 'z' in site))
    }
    assert.equal(crossing(3), -1)
    assert.deepEqual(saved(), base)
  },
  'the existing expedition and abyss bosses'(c) {
    c.roster = new Set([
      ...continents.flatMap((s) => s.areas.map((a) => a.boss).filter(Boolean)),
      ...floors.map((f) => f.boss),
    ])
  },
  'the six planned encounters are matched to the roster'(c) {
    c.fights = fights()
  },
  'each boss already exists and uses a different encounter plan'({ roster, fights }) {
    assert.equal(new Set(fights.map((e) => e.boss)).size, 6)
    assert.equal(new Set(fights.map((e) => e.actions.join())).size, 6)
    for (const fight of fights) assert.ok(roster.has(fight.boss))
  },
  'a new rehearsal for every planned dungeon'(c) {
    c.runs = fights().flatMap((fight) =>
      [false, true].map((duo) => ({ duo, fight, sim: rehearsal(fight, duo) })),
    )
  },
  'the player follows both the solo and duo sequences'({ runs }) {
    for (const r of runs) {
      r.sim.start()
      r.taps = 0
      for (const [index, cue] of r.fight.cues.entries()) {
        assert.equal(r.sim.index, index)
        if (r.sim.assist) r.sim.advance(1.1)
        else {
          r.sim.press(cue.slot)
          r.taps++
        }
      }
    }
  },
  'the same openings can be reached with a partner cue or by hand'({ runs }) {
    assert.equal(runs.length, 12)
    for (const r of runs) {
      assert.equal(r.sim.phase, 'complete')
      const replies = Math.floor((r.fight.cues.length - 1) / 2)
      assert.equal(r.taps, r.fight.cues.length - (r.duo ? replies : 0))
    }
  },
  'a rehearsal waiting for its first action'(c) {
    c.sim = rehearsal(fights()[0], true)
    c.sim.start()
  },
  'the player misses a deadline and retries'(c) {
    c.sim.advance(30)
    assert.equal(c.sim.phase, 'missed')
    c.sim.start()
    c.sim.press(fights()[0].cues[0].slot)
    assert.ok(c.sim.assist)
    c.sim.start()
  },
  'all pending actions and the assist reset without touching a save'({ sim }) {
    assert.equal(sim.index, 0)
    assert.equal(sim.phase, 'active')
    sim.advance(1.1)
    assert.equal(sim.index, 0)
    assert.ok(!sim.assist)
  },
  'a sequence with a separate final strike'(c) {
    c.runs = fights().map((f) => ({ f, sim: rehearsal(f, false) }))
  },
  'a player strikes early or repeats a completed action'({ runs }) {
    for (const { f, sim } of runs) {
      sim.start()
      sim.press(2)
      assert.equal(sim.phase, 'missed')
      sim.start()
      sim.press(f.cues[0].slot)
      sim.press(f.cues[0].slot)
    }
  },
  'the rehearsal cannot award a premature success'({ runs }) {
    for (const { sim } of runs) assert.equal(sim.phase, 'missed')
  },
  'the six existing mage looks in earned equipment'(c) {
    c.gear = lineages.flatMap((l) =>
      ['woman', 'man'].map((appearance) => ({
        ...traits(l.id),
        appearance,
        weapon: 5,
        armor: 6,
        starMantle: true,
        school: 'fire',
        gold: 75,
      })),
    )
    assert.equal(new Set(c.gear.map(likeness)).size, 6)
  },
  'a player previews every cast in the Codex'(c) {
    c.poses = c.gear.flatMap((gear) =>
      SPELLS.map((_, spell) => ({ gear, spell, pose: mageStudy(gear, spell)(0, 0.54) })),
    )
  },
  'each study keeps its lineage and visible gear while excluding private stats'({ poses }) {
    assert.equal(poses.length, 30)
    for (const { gear, spell, pose } of poses) {
      assert.equal(likeness(pose), likeness(gear))
      assert.equal(pose.spell, spell)
      assert.ok(pose.starMantle && pose.armor === 6 && pose.weapon === 5 && pose.school === 'fire')
      assert.ok(!('gold' in pose))
      assert.ok(pose.cast > 0)
    }
  },
  'a paused campaign and a mage practising a cast'(c) {
    c.hero = join(createWorld(), 'me', 'Rook', { dwarf: true })
    c.before = structuredClone(c.hero)
  },
  'the player compares normal speed with half speed'(c) {
    const normal = mageStudy(c.hero, 2),
      slow = mageStudy(c.hero, 2)
    slow.rate = 0.5
    c.frames = [normal(0, 0.62), slow(0, 1.24)]
  },
  'the same pose occurs at the same rehearsal time with no change to the live mage'({
    frames,
    hero,
    before,
  }) {
    assert.deepEqual(frames[0], frames[1])
    assert.deepEqual(hero, before)
  },
}
