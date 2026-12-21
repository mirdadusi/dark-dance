import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { BUILDINGS } from '../src/world/houses.js'
import { regionAt, interiorAt, wingPoint, WILDS } from '../src/world/places.js'
import { walkable } from '../src/world/land.js'
import {
  createWorld,
  join,
  step,
  profileOf,
  validAction,
  saveWorld,
  loadWorld,
  xpFor,
  MAX_LEVEL,
} from '../src/core/sim.js'
import { enterParty, partyStore } from '../src/server/party-store.js'
import {
  speakers,
  stories,
  storyProps,
  storyInteraction,
  storyProgress,
  storyMask,
  activeStory,
  restoreStories,
  deliveriesFor,
  speakerLabel,
  storyTargets,
  speakerAt,
} from '../src/world/stories.js'

function move(p, point, dz = 0) {
  p.x = point.x
  p.z = point.z + dz
  assert.ok(walkable(p.x, p.z), 'Reachable ' + point.name)
}
function game() {
  const w = createWorld()
  const p = join(w, 'me', 'River')
  function act(action) {
    return step(w, { me: { action } }, 1 / 120)
  }
  function talk(i) {
    move(p, speakers[i])
    return act('story:' + i)
  }
  function use(i, j) {
    move(
      p,
      storyProps.find((o) => o.building === i && o.index === j),
      2.2,
    )
    return act(`study:${i}:${j}`)
  }
  return { w, p, act, talk, use }
}

test('the six conversations and their physical props agree with the collision grid and room IDs', () => {
  const { p, talk } = game()
  assert.equal(stories.length, 6)
  assert.equal(stories.length, BUILDINGS.length)
  for (const [i, n] of speakers.entries()) {
    move(p, n)
    assert.equal(speakerAt(p), i)
    assert.equal(interiorAt(p.x), 4 + i)
    assert.deepEqual(storyInteraction(p), ['dialogue', 'Talk to ' + n.name])
    assert.equal(storyTargets(p, i)[0], n)
    assert.match(speakerLabel(p, i), i === 4 ? /Delivery/ : /Quest/)
    talk(i)
  }
  for (const o of storyProps) {
    move(p, o, 2.2)
    assert.equal(storyInteraction(p)[0], `study:${o.building}:${o.index}`)
    assert.equal(activeStory(p)[0], stories[o.building].name)
  }
})

test('city interactions reject invalid payloads, remote speakers, unaccepted tasks and remote claims', () => {
  const { p, act, talk, use } = game()
  for (const a of [
    'story:6',
    'study:0:3',
    'study:2:0',
    'story:01',
    'story:-1',
    'study:1:0:1',
    'deliver:0',
    'deliver:4:2',
    null,
    {},
  ])
    assert.equal(validAction(a), false)
  for (const a of ['story:0', 'story:5', 'study:0:2', 'study:1:0', 'deliver:2', 'deliver:4'])
    assert.equal(validAction(a), true)
  act('story:0')
  use(0, 0)
  assert.deepEqual(p.stories, [0, 0, 0, 0, 0, 0])
  assert.equal(storyInteraction(p), null)
  talk(0)
  act('study:0:1')
  talk(0)
  assert.equal(storyMask(p, 0), 0)
  for (const j of [1, 1, 2, 0]) use(0, j)
  assert.equal(storyMask(p, 0), 7)
  assert.equal(storyInteraction(p), null)
  assert.ok(act('story:0').some((e) => e.type === 'notice'))
  assert.equal(p.gold, 25)
  assert.equal(p.xp, 0)
  assert.equal(storyTargets(p, 0)[0], speakers[0])
})

test('a vigil and ordered observations earn a level, a potion and a scroll exactly once', () => {
  const { p, w, use, talk } = game()
  talk(0)
  use(0, 2)
  assert.equal(storyMask(p, 0), 4)
  use(0, 1)
  use(0, 0)
  assert.match(speakerLabel(p, 0), /Reward/)
  talk(0)
  talk(0)
  assert.equal(storyMask(p, 0), 7)
  assert.equal(p.potions, 4)
  talk(1)
  assert.ok(use(1, 2).some((e) => e.type === 'notice' && e.message.includes('chart')))
  assert.equal(storyMask(p, 1), 0)
  use(1, 0)
  use(1, 2)
  assert.deepEqual(
    storyTargets(p, 1).map((o) => o.name),
    ['Prism'],
  )
  use(1, 1)
  use(1, 2)
  const result = talk(1)
  assert.ok(result.some((e) => e.type === 'level' && e.value === 2))
  talk(1)
  assert.equal(p.gold, 25 + stories[0].gold + stories[1].gold)
  assert.equal(p.xp, stories[0].xp + stories[1].xp - xpFor(1))
  assert.equal(p.points, 1)
  assert.equal(p.scrolls[1], 2)
  assert.equal(activeStory(p), null)
  const restored = loadWorld(saveWorld(w)).players.me
  assert.deepEqual(restored.stories, [-1, -1, 0, 0, 0, 0])
  assert.equal(storyMask(restored, 1), 7)
})

test('cross-city errands require correct handovers and pay extra gold if the scroll case is full', () => {
  const { p, act, talk } = game()
  talk(2)
  act('deliver:2')
  assert.equal(storyProgress(p, 2).count, 0)
  assert.deepEqual(storyTargets(p, 2), [speakers[4]])
  talk(4)
  assert.equal(deliveriesFor(p, 4)[0].given, false)
  assert.match(speakerLabel(p, 4), /Delivery/)
  act('deliver:2')
  assert.equal(deliveriesFor(p, 4)[0].given, true)
  assert.doesNotMatch(speakerLabel(p, 4), /Delivery/)
  talk(3)
  assert.match(activeStory(p)[1], /Iona/)
  assert.equal(storyInteraction(p)[0], 'dialogue')
  act('deliver:4')
  act('deliver:4')
  assert.deepEqual(storyTargets(p, 4), [speakers[0]])
  move(p, speakers[0])
  act('deliver:4')
  assert.equal(storyProgress(p, 4).ready, true)
  p.scrolls[1] = 9
  talk(4)
  talk(2)
  assert.equal(p.gold, 25 + stories[2].gold + stories[4].gold + 20)
  assert.deepEqual(p.scrolls, [3, 9, 1])
  assert.equal(deliveriesFor(p, 4).length, 0)
})

test('a veteran at the level and potion caps receives extra gold once and no XP notification', () => {
  const { p, talk, use } = game()
  p.level = MAX_LEVEL
  p.potions = 5
  talk(0)
  for (const j of [0, 1, 2]) use(0, j)
  const message = talk(0).find((e) => e.type === 'quest').message
  assert.doesNotMatch(message, /XP/)
  assert.match(message, /extra gold/)
  talk(0)
  assert.equal(p.potions, 5)
  assert.equal(p.gold, 25 + stories[0].gold + 20)
  assert.equal(p.xp, 0)
})

test('Hollowpine credit follows real nearby party kills and the patrol origin', () => {
  const { w, p, talk } = game()
  w.publicRealm = true
  const friend = join(w, 'friend', 'Ash')
  talk(3)
  const patrol = w.enemies
  function defeat(name, west = true) {
    const enemy = structuredClone(
      patrol.find((e) => e.name === name && (regionAt(e.home.x, e.home.z) === WILDS[1].name) === west),
    )
    move(p, WILDS[1])
    move(friend, WILDS[1])
    Object.assign(enemy, { hp: 1, x: p.x + 1, z: p.z, frozen: 3 })
    w.enemies = [enemy]
    friend.cd.fill(0)
    step(w, { friend: { cast: 0, auto: true } }, 0.1)
    assert.equal(w.enemies.length, 0)
  }
  defeat('Briar Hunter', false)
  assert.equal(storyMask(p, 3), 0)
  defeat('Briar Hunter')
  defeat('Briar Hunter')
  assert.equal(storyProgress(p, 3).count, 1)
  defeat('Thorn Guard')
  assert.equal(storyProgress(p, 3).ready, true)
  assert.equal(storyMask(friend, 3), 0)
  const scrollsBefore = p.scrolls[2]
  talk(3)
  assert.equal(p.scrolls[2], scrollsBefore + 1)
})

test('Bram takes impressions from both Embervault wards even after a dungeon clear', () => {
  const { p, w, talk, act } = game()
  talk(5)
  w.dungeons[1] = true
  move(p, wingPoint(0, 0))
  act()
  assert.equal(storyMask(p, 5), 0)
  for (const wing of [1, 1, 0]) {
    move(p, wingPoint(1, wing))
    act()
  }
  assert.equal(storyProgress(p, 5).ready, true)
  talk(5)
  assert.equal(p.stories[5], -1)
})

test('old saves keep their oaths, invalid masks reset and a partial story survives a party restart', (t) => {
  const { w, p } = game()
  p.quests = [-1, 2, 1, -1]
  delete p.stories
  const mage = loadWorld(saveWorld(w)).players.me
  assert.deepEqual(mage.quests, p.quests)
  assert.deepEqual(mage.stories, [0, 0, 0, 0, 0, 0])
  assert.deepEqual(restoreStories([9, 3, -2, null, 5, 4]), [0, 0, 0, 0, 0, 4])
  assert.deepEqual(restoreStories([5, 4, -1, 3, 2, 1, 6]), [5, 4, -1, 3, 2, 1])
  const dir = mkdtempSync(pathJoin(tmpdir(), 'dark-dance-stories-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = partyStore(dir)
  const party = store.create()
  const { id, token } = enterParty(party, { name: 'Lance' })
  const hero = party.world.players[id]
  function act(action) {
    step(party.world, { [id]: { action } }, 0.01)
  }
  move(hero, speakers[1])
  act('story:1')
  move(hero, storyProps[3], 2.2)
  act('study:1:0')
  assert.equal(storyMask(hero, 1), 1)
  const profile = profileOf(hero)
  assert.notEqual(profile.stories, hero.stories)
  store.save(party)
  const next = partyStore(dir).read(party.code)
  assert.equal(enterParty(next, { token }).id, id)
  assert.deepEqual(next.world.players[id].stories, profile.stories)
  assert.equal(interiorAt(next.world.players[id].x), 5)
})
