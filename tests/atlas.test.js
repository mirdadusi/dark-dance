import test from 'node:test'
import assert from 'node:assert/strict'
import { MAX_LEVEL } from '../src/core/ascent.js'
import { WAYPOINTS } from '../src/world/places.js'
import { crossing, expedition, continents } from '../src/client/atlas/horizon.js'

test('three independent expeditions with unique areas lead to distinct boss fights within the level cap', () => {
  assert.equal(continents.length, 3)
  const names = new Set()
  const starts = new Set()
  const bosses = new Map([
    ['Salt Cathedral', 'Vessa, the Brine Bride'],
    ['Kiln of Mirrors', 'The Many-Faced One'],
    ['The Inverted Court', 'Azra of the Second Sun'],
    ['The Tilted Abbey', 'The Hollow Cantor'],
    ['The Black Meridian', 'Hadrun, Eater of Stars'],
  ])
  for (const [i, land] of continents.entries()) {
    assert.equal(land.areas.length, 3)
    const origin = crossing(i)
    assert.equal(WAYPOINTS[origin].name, land.origin)
    starts.add(origin)
    let level = 0
    for (const area of land.areas) {
      assert.ok(area.level > level && area.level <= MAX_LEVEL)
      level = area.level
      assert.equal(area.boss, bosses.get(area.name))
      if (area.boss) bosses.delete(area.name)
      assert.ok(!WAYPOINTS.some((w) => w.name === area.name))
      names.add(area.name)
    }
  }
  assert.equal(bosses.size, 0)
  assert.equal(starts.size, continents.length)
  assert.equal(names.size, 9)
  assert.equal(new Set(continents.map((c) => c.areas.at(-1).boss)).size, 3)
})

test('unknown areas cannot resolve a travel target or fall back to the Sanctuary', () => {
  for (const key of [NaN, -1, 0.25, 3, 'constructor', 'length']) {
    assert.equal(crossing(key), -1)
    assert.equal(expedition(0, key), '')
    assert.equal(expedition(key, 0), '')
  }
})
