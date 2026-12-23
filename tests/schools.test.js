import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { atWaystone, createWorld, join, loadWorld, saveWorld, step, xpFor, validAction } from '../src/core/sim.js'
import { trainingAction } from '../src/core/disciplines.js'
import { schoolChanged, studyContent } from '../src/client/grimoire.js'

// The school panel reads the active input scheme for its keyboard hint.
before(() => { globalThis.document = { body: { classList: { contains: () => false } } } })
after(() => { delete globalThis.document })

test('a level 10 kill unlocks the first school after combat, before either gift', () => {
  const world = createWorld()
  const p = join(world, 'me', 'Kara', {
    level: 9, xp: xpFor(9) - 1, gold: 0, armor: 2, armors: [2], weapon: 3, weapons: [3],
  })
  p.z = 9
  assert.equal(atWaystone(p), false)
  const school = () => studyContent(p, 5, { solo: true })
  const train = action => step(world, { me: { action } }, 0.05)
  assert.match(school(), /data-do="school:5"[^>]+disabled>Unlock at level 10/)
  world.enemies = [Object.assign(world.enemies[0], { x: p.x, z: p.z + 2, hp: 1 })]
  step(world, { me: { cast: 0, auto: true } }, 0.2)
  assert.equal(p.level, 10)
  const { gold } = p
  assert.ok(gold < 500)
  assert.match(school(), /data-do="resumePlay"/)
  assert.match(school(), /Time is paused/)
  assert.doesNotMatch(studyContent(p, 5), /resumePlay|Time is paused/)
  train('school:5')
  assert.equal(p.school, '')
  for (let i = 0; i < 5; i++) step(world, {}, 1)
  const ready = school()
  assert.doesNotMatch(ready, /data-do="school:5"[^>]+disabled/)
  assert.match(ready, /Activate Chronomancer.*data-do="branch:0:1"/s)
  train('school:5')
  assert.equal(p.school, 'time')
  assert.equal(p.gold, gold)
  assert.match(school(), /Chronomancer · Active/)
  assert.match(school(), /level 14.+level 20/)
  assert.equal(school().match(/data-do="branch:[^>]+disabled/g).length, 4)
  train('branch:0:1')
  assert.deepEqual(p.branches[5], [0, 0])
  assert.ok(train('ultimate').some(e => e.type === 'signature' && e.school === 'time'))
  const saved = loadWorld(saveWorld(world)).players.me
  assert.deepEqual([saved.school, saved.weapon, saved.armor, saved.gold], ['time', 3, 2, gold])
})

test('only a school change needs an outdoor waystone and gold, with each blocker explained', () => {
  const p = join(createWorld(), 'me', 'Tara', { level: 14, gold: 30, school: 'fire' })
  p.z = 9
  const change = studyContent(p, 1)
  assert.match(change, /outdoor waystone/)
  assert.match(change, /470 more gold/)
  assert.match(change, /data-do="school:1"[^>]+disabled/)
  assert.doesNotMatch(studyContent(p, 0), /data-do="branch:0:[12]"[^>]+disabled/)
  assert.match(studyContent(p, 0), /data-do="branch:1:1"[^>]+disabled/)
  const ready = studyContent({ ...p, z: 0, gold: 500 }, 1)
  assert.match(ready, /Change school · 500 gold/)
  assert.doesNotMatch(ready, /data-do="school:1"[^>]+disabled/)
})

test('school updates follow the available actions and skip repeated network timers', () => {
  const p = join(createWorld(), 'me', 'Tara', { level: 14, school: 'ice' })
  assert.equal(schoolChanged(p, structuredClone(p)), false)
  assert.equal(schoolChanged({ ...p, combat: 1 }, { ...p, combat: 0.5 }), false)
  assert.equal(schoolChanged({ ...p, combat: 0.1 }, p), true)
  assert.equal(schoolChanged(p, { ...p, gold: 500 }), true)
  assert.equal(schoolChanged(p, { ...p, z: 4 }), false)
  assert.equal(schoolChanged(p, { ...p, z: 6 }), true)
  const learned = structuredClone(p)
  learned.branches[1][0] = 2
  assert.equal(schoolChanged(p, learned), true)
  for (const extra of [{ gust: 1 }, { echo: { remaining: 1 } }, { duel: { phase: 'fight' } }]) {
    assert.equal(schoolChanged(p, { ...p, ...extra }), true)
    assert.match(studyContent({ ...p, ...extra }, 1), /data-do="branch:0:1"[^>]+disabled/)
  }
  assert.match(studyContent(p, 1, { fighter: true }), /data-do="branch:0:1"[^>]+disabled/)
})

test('two delayed first-school taps cannot buy a change or bind a gift to the wrong school', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Willow', { level: 20, gold: 1200 })
  const choose = action => step(w, { me: { action } }, 0.05)
  const first = trainingAction(p, 'school:0'), late = trainingAction(p, 'school:1')
  assert.equal(validAction(first), true)
  assert.equal(validAction('school:0:9'), false)
  choose(first)
  choose(late)
  assert.deepEqual([p.school, p.gold], ['fire', 1200])
  const gift = trainingAction(p, 'branch:0:1')
  assert.equal(validAction(gift), true)
  choose(trainingAction(p, 'school:1'))
  choose(gift)
  assert.deepEqual([p.school, p.gold, p.branches[1][0]], ['ice', 700, 0])
  choose(trainingAction(p, 'branch:0:1'))
  assert.equal(p.branches[1][0], 1)
})
