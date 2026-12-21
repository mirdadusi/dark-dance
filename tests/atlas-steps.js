import assert from 'node:assert/strict'
import { continents, crossing, expedition } from '../src/client/atlas/horizon.js'
import { WAYPOINTS } from '../src/world/places.js'
import { createWorld, join } from '../src/core/sim.js'

export const atlasSteps = {
  'a level one mage in the Vale'(ctx) {
    ctx.mage = join(createWorld(), 'me', 'Mara')
    ctx.before = structuredClone(ctx.mage)
    assert.equal(ctx.mage.level, 1)
  },
  'the mage reads all nine charted areas'(ctx) {
    ctx.pages = continents.flatMap((land, i) => land.areas.map((a, j) => ({ a, html: expedition(i, j) })))
  },
  'each area shows the correct availability and no travel command'({ pages, mage, before }) {
    assert.equal(pages.length, 9)
    for (const [i, { a, html }] of pages.entries()) {
      assert.match(html, i < 3 ? /Playable coast/ : i < 6 ? /Playable desert/ : /Playable fjords/)
      assert.ok(html.includes(a.name) && html.includes(a.task))
      assert.doesNotMatch(html, /data-do=|data-route=|travel:|scroll:/)
    }
    assert.deepEqual(mage, before)
  },
  'the mage looks up the first stop for Norrveil'(ctx) {
    ctx.start = crossing(continents.findIndex((c) => c.name === 'Norrveil'))
  },
  'the chart points to the existing Stormglass Ridge waystone without changing the mage'({
    start,
    mage,
    before,
  }) {
    assert.equal(WAYPOINTS[start].name, 'Stormglass Ridge')
    assert.deepEqual(mage, before)
  },
}
