import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step, saveWorld, loadWorld, atWaystone } from '../src/core/sim.js'
import { BUILDINGS } from '../src/world/houses.js'
import { WAYPOINTS, entrance, atExit, buildingAt, interiorAt, doorAt } from '../src/world/places.js'
import { walkable } from '../src/world/land.js'
import { walkGuide, followGuide, pathTo } from '../src/world/paths.js'
import { speakers, storyProps, storyInteraction } from '../src/world/stories.js'
import { streetPeople, streetPosition, passerby } from '../src/world/streets.js'

function guide(w, p, target, r, dt) {
  const g = walkGuide(p, target, r, target.name)
  for (let i = 0; i < 24 / dt; i++) {
    const dir = followGuide(p, g, i * dt * 1000)
    if (!dir) break
    step(w, { [p.id]: dir }, dt)
    assert.ok(walkable(p.x, p.z))
  }
  assert.ok(
    Math.hypot(p.x - target.x, p.z - target.z) <= r + 0.24,
    'Failed walk to ' + (target.name || 'entry') + ' from ' + [p.x, p.z],
  )
}
for (const [id, b] of BUILDINGS.entries()) {
  test('Walk from market through ' + b.name + ', speak, explore, return to waystone', () => {
    for (const dt of [1 / 30, 0.1]) {
      const w = createWorld()
      const p = join(w, 'me', 'Miri')
      const act = (action) => step(w, { me: { action } }, 1 / 60)
      const waypoint = 1 + b.town
      const bag = [...p.scrolls]
      act('travel:' + waypoint)
      act('door:' + id)
      assert.equal(buildingAt(p.x), -1)
      guide(w, p, b, 1.2, dt)
      assert.equal(doorAt(p), id)
      p.combat = 0.1
      act('door:' + id)
      assert.equal(buildingAt(p.x), -1)
      step(w, {}, 0.15)
      act('door:' + id)
      assert.equal(buildingAt(p.x), id)
      const room = interiorAt(p.x)
      assert.ok(atExit(w, p, room))
      assert.equal(w.entered.length, 4)
      assert.deepEqual(w.entered, [false, false, false, false])
      guide(w, p, speakers[id], 2.1, dt)
      assert.equal(storyInteraction(p)[0], 'dialogue')
      act('exit')
      assert.equal(buildingAt(p.x), id)
      act('story:' + id)
      assert.equal(p.stories[id], 1)
      for (const prop of storyProps.filter((o) => o.building === id)) {
        guide(w, p, prop, 2.55, dt)
        const action = storyInteraction(p)?.[0]
        assert.equal(action, 'study:' + id + ':' + prop.index)
        act(action)
      }
      if (id < 2) {
        guide(w, p, speakers[id], 2.1, dt)
        act('story:' + id)
        assert.equal(p.stories[id], -1)
      }
      const saved = loadWorld(saveWorld(w)).players.me
      assert.equal(buildingAt(saved.x), id)
      assert.deepEqual(saved.stories, p.stories)
      guide(w, p, entrance(room), 1.55, dt)
      act('exit')
      assert.equal(interiorAt(p.x), -1)
      assert.equal(doorAt(p), id)
      guide(w, p, WAYPOINTS[waypoint], 0.85, dt)
      assert.ok(atWaystone(p))
      assert.deepEqual(p.scrolls.slice(0, 1), bag.slice(0, 1))
    }
  })
}
test('Guides remain local and stop on combat, death or a room change', () => {
  const p = { ...WAYPOINTS[1], hp: 1 }
  const g = walkGuide(p, BUILDINGS[0], 1.2)
  assert.ok(g)
  assert.equal(pathTo(p, speakers[0]), null)
  assert.equal(pathTo(p, BUILDINGS[1]), null)
  assert.equal(followGuide({ ...p, hp: 0 }, g, 200), null)
  assert.equal(followGuide({ ...p, combat: 1 }, g, 200), null)
  assert.equal(followGuide({ ...p, ...entrance(4) }, g, 200), null)
  assert.ok(followGuide(p, g, 200))
})
test('Each named walker has an accessible conversation along their route', () => {
  assert.equal(passerby({ x: 0, z: 0 }, 0), -1)
  for (const [i, npc] of streetPeople.entries()) {
    let found = false
    for (let t = 0; t < 90; t += 0.25) {
      const p = streetPosition(i, t)
      if (!walkable(p.x, p.z) || doorAt(p) >= 0 || atWaystone(p) || passerby(p, t) !== i) continue
      if (pathTo(p, BUILDINGS[npc.building], 1.2)?.length) {
        found = true
        break
      }
    }
    assert.ok(found, npc.name)
  }
})
