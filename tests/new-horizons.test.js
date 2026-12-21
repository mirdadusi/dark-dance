import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { horizons } from '../src/client/atlas/new-horizons.js'
import { bossPose } from '../src/client/atlas/shores-ui.js'
import { shores } from '../src/client/atlas/far-shores.js'
import { continents } from '../src/client/atlas/crossings.js'
import { rehearsal } from '../src/client/atlas/rehearsal.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'
import { expeditions } from '../src/expeditions/regions.js'

const fights = horizons.flatMap((land) => land.stops.filter((s) => s.boss))

test('The voyages continue from Halion and Avara and Mireth each have three playable rooms', () => {
  const prior = [...continents, ...shores]
  const names = new Set(
    prior.flatMap((land) => [land.name, ...(land.stops ?? land.areas).map((s) => s.name)]),
  )
  const titles = new Set()
  assert.deepEqual(
    horizons.map((land) => land.name),
    ['Avara', 'Mireth', 'Othrys'],
  )
  for (const [i, land] of horizons.entries()) {
    const origin = i ? horizons[i - 1] : shores.at(-1)
    assert.equal(land.via, origin.name)
    assert.equal(land.origin, origin.stops[2].name)
    assert.equal(land.live, i < 2)
    assert.equal(expeditions.filter((r) => r.key === land.name.toLowerCase()).length,land.live ? 3 : 0)
    assert.match(land.color, /^#[0-9a-f]{6}$/i)
    assert.ok(Number.isInteger(land.cycle) && land.cycle > 0)
    assert.ok(land.passage && land.climate && land.view && land.travel)
    for (const label of [land.name, ...land.stops.map((s) => s.name)]) {
      assert.ok(label && !names.has(label), label)
      names.add(label)
    }
    for (const title of [land.quest, ...land.stops.map((s) => s.quest)]) {
      assert.ok(title && !titles.has(title), title)
      titles.add(title)
    }
    assert.deepEqual(
      land.stops.map((s) => s.level),
      [44, 45, 47, 49].map((n) => n + 6 * i),
    )
    assert.deepEqual(
      land.stops.map((s) => Boolean(s.boss)),
      [false, true, false, true],
    )
    for (const [index, site] of land.stops.entries()) {
      assert.ok(site.place && site.task)
      assert.equal(site.pin.length, 2)
      const [x, y] = site.pin
      for (const n of site.pin) assert.ok(Number.isInteger(n) && n >= 15 && n <= 85)
      for (const {
        pin: [a, b],
      } of land.stops.slice(0, index))
        assert.ok(Math.hypot(x - a, y - b) >= 20, site.name + ' overlaps a map button')
    }
  }
})

test('All Atlas plans are immutable presentation data, free of travel commands and live coordinates', () => {
  function check(item) {
    if (item === null || typeof item !== 'object') {
      assert.ok(['string', 'boolean', 'number'].includes(typeof item))
      if (typeof item === 'string') assert.doesNotMatch(item, /data-do|[<>]|\w+:\d/)
      return
    }
    assert.ok(Object.isFrozen(item))
    for (const [key, value] of Object.entries(item)) {
      assert.doesNotMatch(key, /^(x|y|z|cx|command|id|xp|gold|reward|player|spawn|zone)$/)
      check(value)
    }
  }
  check(horizons)
})

test('Six existing Abyss identities run distinct exchanges with a personal strike', () => {
  assert.equal(fights.length, 6)
  assert.equal(new Set(fights.map((s) => s.boss)).size, 6)
  assert.equal(new Set(fights.map((s) => s.actions.join())).size, 6)
  for (const s of fights) {
    assert.equal(floors[s.rig.abyss].boss, s.boss)
    assert.ok(s.counter)
    assert.equal(s.actions.length, 3)
    assert.equal(s.actions[2], 'Strike')
    assert.ok(s.cues.length >= 3)
    for (const [i, cue] of s.cues.entries()) {
      assert.ok(cue.text && Number.isInteger(cue.seconds) && cue.seconds >= 3)
      if (i === s.cues.length - 1) assert.equal(cue.slot, 2)
      else {
        assert.ok([0, 1].includes(cue.slot))
        if (i) assert.notEqual(cue.slot, s.cues[i - 1].slot)
      }
    }
  }
})

test('Duo practice answers every pair, while a solo mage can play all six scores by hand', () => {
  for (const fight of fights)
    for (const duo of [false, true]) {
      const run = rehearsal(fight, duo)
      run.start()
      for (const [i, cue] of fight.cues.entries()) {
        assert.equal(run.index, i)
        assert.equal(run.remaining, cue.seconds)
        const answer = duo && i % 2 === 1 && i < fight.cues.length - 1
        assert.equal(run.assist, answer)
        if (answer) {
          run.press(cue.slot)
          run.advance(0.75)
          assert.equal(run.index, i)
          run.advance(0.25)
        } else {
          run.advance(cue.seconds - 0.1)
          run.press(cue.slot)
        }
      }
      assert.equal(run.phase, 'complete')
      run.start()
      run.press(2)
      assert.equal(run.phase, 'missed')
      run.start()
      run.advance(run.cue.seconds)
      assert.equal(run.phase, 'missed')
    }
})

test('Vaultbench lists each quest, destination, returning boss and timed sequence in the Atlas', () => {
  const text = readFileSync(new URL('../vault/design/moving-heavens.md', import.meta.url), 'utf8')
  for (const land of horizons) {
    assert.ok(text.includes(land.name) && text.includes(land.quest))
    for (const s of land.stops) {
      assert.ok(text.includes(s.name), s.name)
      assert.ok(text.includes(s.quest), s.quest)
      if (!s.boss) continue
      assert.ok(text.includes(s.boss), s.boss)
      const pattern = s.cues.map((cue) => s.actions[cue.slot] + ' ' + cue.seconds).join(' → ')
      assert.ok(text.includes(pattern), pattern)
    }
  }
})

test('Returning wardens keep their own strike, even when the rig also plays the Crucible', () => {
  for (const fight of fights) {
    const run = rehearsal(fight)
    run.start()
    for (const cue of fight.cues) {
      const pose = bossPose(fight, run, 0.9)
      assert.equal(pose.foundry, undefined)
      assert.equal(pose.abyss, fight.rig.abyss)
      assert.equal(pose.phase, cue.slot === 2 ? 2 : 1)
      assert.equal(pose.cast > 0, cue.slot !== 2)
      run.press(cue.slot)
    }
  }
})
