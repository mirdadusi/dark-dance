import assert from 'node:assert/strict'
import { horizons } from '../src/client/atlas/new-horizons.js'
import { surveyPage } from '../src/client/atlas/horizon-charts.js'
import { rehearsal } from '../src/client/atlas/rehearsal.js'
import { skyCycle } from '../src/render/sky-cycle.js'
import { createActor } from '../src/render/actors/actors.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'
import { climate } from '../src/world/climate.js'
import { NORTH } from '../src/expeditions/norrveil/norrveil-plan.js'
import { dials } from '../src/expeditions/lethra/lethra-plan.js'
import { createWorld, join, saveWorld } from '../src/core/sim.js'

const bosses = horizons.flatMap((l) => l.stops.filter((s) => s.boss))
export const heavensSteps = {
  'a rain front approaching the northern snow line'(c) {
    c.world = Object.freeze({ time: 103 })
  },
  'two travellers cross the same boundary in opposite directions'(c) {
    const at = z => skyCycle(c.world, climate(c.world, { x: -59, z })).cover
    c.road = Array.from({ length: 81 }, (_, i) => -88 - i / 4)
    c.out = c.road.map(at)
    c.back = [...c.road].reverse().map(at).reverse()
  },
  'cloud cover changes gradually with position and both see the same sleet'({ out, back }) {
    assert.deepEqual(out, back)
    assert.equal(out[0], .72)
    assert.equal(out.at(-1), .65)
    assert.ok(Math.abs(out[40] - .685) < 1e-8)
    for (let i = 1; i < out.length; i++)
      assert.ok(out[i - 1] >= out[i] && out[i - 1] - out[i] < .002)
  },
  'a mage in Norrveil at the turn of a lowland storm'(c) {
    c.hero = { x: NORTH, z: 0 }
  },
  'the lowland rain gives way to thunder'(c) {
    c.snow = [122.5, 127.5, 132.5, 420, 425, 427.5, 452].map(time => climate({ time }, c.hero))
  },
  'the snow stays at full strength until the blood moon approaches'({ snow }) {
    assert.deepEqual(snow.slice(0, 4).map(s => s.intensity), [1, 1, 1, 1])
    assert.ok(Math.abs(snow[4].intensity - .5) < 1e-6)
    assert.equal(snow[5].kind, 'blood')
    assert.equal(snow[6].intensity, 1)
  },
  'a traveller opening the new horizon charts'(c) {
    c.lands = horizons
  },
  'the three proposed voyages are read in order'(c) {
    c.pages = c.lands.map((l, i) => l.stops.map((_, j) => surveyPage(i, j)))
  },
  'each has two cities, two dungeons and four illustrated quest stops without a boarding action'(c) {
    assert.equal(c.pages.length, 3)
    for (const pages of c.pages) {
      assert.deepEqual(
        pages.map((page) => page.match(/(?:Open|Planned) (city|dungeon)/)?.[1]),
        ['city', 'dungeon', 'city', 'dungeon'],
      )
      for (const html of pages) {
        assert.equal(html.match(/class="chartPin"/g)?.length, 4)
        assert.match(html, /<canvas /)
        assert.doesNotMatch(html, /data-board|data-do=/)
        if (html.includes('Planned ')) assert.doesNotMatch(html, /data-via/)
      }
    }
  },
  'the six planned boss encounters'(c) {
    c.scores = bosses
    assert.equal(c.scores.length, 6)
  },
  'a solo and a partnered rehearsal finish each score'(c) {
    c.runs = []
    for (const fight of c.scores)
      for (const duo of [false, true]) {
        const run = rehearsal(fight, duo)
        run.start()
        const assists = []
        for (const [i, cue] of fight.cues.entries()) {
          assert.equal(run.index, i)
          if (run.assist) {
            assists.push(i)
            run.advance(1)
          } else run.press(cue.slot)
        }
        c.runs.push({ run, assists, duo, fight })
      }
  },
  'the scripted operator answers each handoff and never delivers the final strike'(c) {
    for (const { run, assists, duo, fight } of c.runs) {
      assert.equal(run.phase, 'complete')
      assert.equal(run.cue.slot, 2)
      assert.deepEqual(
        assists,
        duo ? fight.cues.map((_, i) => i).filter((i) => i % 2 === 1 && i < fight.cues.length - 1) : [],
      )
    }
  },
  'a fresh three-continent practice session'(c) {
    c.w = createWorld()
    join(c.w, 'me', 'Rune')
    c.before = JSON.stringify(saveWorld(c.w))
    c.run = rehearsal(bosses[0], true)
    c.run.start()
  },
  'the first deadline expires and the player restarts'({ run }) {
    run.advance(run.remaining)
    assert.equal(run.phase, 'missed')
    run.start()
  },
  'the score resets without changing the saved mage'({ w, before, run }) {
    assert.equal(run.phase, 'active')
    assert.equal(run.index, 0)
    assert.equal(run.remaining, run.cue.seconds)
    assert.equal(run.reason, '')
    assert.equal(JSON.stringify(saveWorld(w)), before)
  },
  'a clear morning and afternoon on the same realm day'(c) {
    c.times = [37.5, 277.5]
  },
  'the sky is evaluated on two clients'(c) {
    c.frames = [0, 1].map(() => c.times.map((time) => skyCycle({ time })))
  },
  'both see the source cross from east to west on the same arc'({ frames }) {
    assert.deepEqual(frames[0], frames[1])
    const [am, pm] = frames[0]
    assert.ok(am.x > 0 && pm.x < 0 && am.y > 0)
    assert.ok(Math.abs(am.y - pm.y) < 1e-7 && Math.abs(am.z - pm.z) < 1e-7)
  },
  'a cloud moving across the sun'(c) {
    c.crossing = [55, 65, 70]
  },
  'the cloud covers and uncovers the source'(c) {
    c.light = c.crossing.map((time) => skyCycle({ time }))
  },
  'direct light fades under the cloud and returns in the gap'({ light: [a, b, d] }) {
    assert.ok(b.cloud > 0.9 && a.cloud < 0.1 && d.cloud < 0.1)
    assert.ok(b.direct < 0.1 && a.direct > 0.9 && d.direct > 0.9)
  },
  'the same light over Stillglass at totality'(c) {
    c.w = { time: 160 }
    c.normal = skyCycle(c.w)
  },
  'the lunar disc covers the source'(c) {
    c.total = skyCycle(c.w, climate(c.w, dials[0]))
  },
  'the direct beam vanishes without changing realm time'({ normal, total, w }) {
    assert.equal(total.eclipse, 1)
    assert.ok(normal.direct > 0)
    assert.equal(total.direct, 0)
    assert.equal(total.arc, normal.arc)
    assert.equal(w.time, 160)
  },
  'the six proposed dungeon portraits'(c) {
    c.bosses = bosses
  },
  'the rig for each portrait is resolved'(c) {
    c.rigs = c.bosses.map(({ rig: { abyss }, boss }) => {
      const actor = createActor(
        'warden',
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        abyss,
      )
      try {
        const body = actor.root.children.find((child) => child.isSkinnedMesh)
        return { abyss, boss, vertices: body.geometry.attributes.position.count }
      } finally {
        actor.dispose()
      }
    })
  },
  'each reuses a different existing abyss boss and stays within the mesh budget'({ rigs }) {
    assert.equal(new Set(rigs.map((e) => e.abyss)).size, 6)
    for (const { abyss, boss, vertices } of rigs) {
      assert.equal(boss, floors[abyss].boss)
      assert.ok(vertices > 0 && vertices < 33000)
    }
  },
}
