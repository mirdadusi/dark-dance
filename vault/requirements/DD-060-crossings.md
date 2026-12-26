---
id: DD-060
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Prepare a city or dungeon before crossing its gates

Map previews and the approaching camera may request the same scene. A crossing must always publish one complete mesh. Background preparation stays bounded.

## Acceptance criteria

```gherkin
Scenario: Two previews
  Given a staged hall with two building steps
  When two previews request it together
  Then they receive the same completed hall

Scenario: Sudden entry
  Given a staged hall with two building steps
  When the traveller enters after one step
  Then the first step is reused and the hall completes

Scenario: Turn away from the waterfall
  Given a cavern with a partly built floor
  When the approach is abandoned before the next task
  Then release the incomplete floor and build one intact cavern on return

Scenario: Preview a dungeon descent
  Given a player considering the first Abyss stair
  When the same descent is highlighted twice
  Then preview only its landing without moving the player or spending a scroll

Scenario: Meet an elder on the first frame
  Given a mage still at Sanctuary and two unvisited waterfall terraces
  When the map highlights Veilfall twice before the mage arrives
  Then finish only the Veilfall elder before arrival and reuse that actor on return

Scenario: Preview a waterfall while the terrain worker is occupied
  Given a waterfall destination with its ground tile waiting on the worker
  When the browser prepares the destination in slices
  Then the waterfall can finish before the terrain reply and cancellation releases the tile

Scenario: Focusing a waystone scrolls the map under a stationary cursor
  Given the map is preparing a focused destination
  When scrolling places another button under the stationary pointer
  Then keep the focused job until deliberate movement or a press chooses another waystone
```

## Decisions

Keep the waterfall and ground as separate jobs under one destination, with the same time budget and cancellation rules. A terrain wait must not block ready artwork.

For 0.34.6, prepare the existing river elder while a player considers a waterfall or approaches on foot. Keep the actor detached until the mage actually arrives. A sudden arrival may finish pending work. A cancelled preview must release incomplete work unless the approach still needs it. See [river elders](../design/travel-preparation.md#preparing-river-elders).

On first entry and return keep 23 moving sheets at Veilfall and 25 at Wyrmwater. Share one water grid within a site while retaining independent masks, flat rock normals and the original bank and vegetation detail. See the [0.34.4 comparisons](../evidence/combat-0344.md).

[Travel preparation](../design/travel-preparation.md) preserves every vertex and the client and host action path. Use the same entry positions as the simulation for city doors, caves, stairs, hunt scrolls and exits. Stage approaching surfaces and rooms without delaying commands or approving travel. A sudden arrival may finish pending work synchronously. Retire obsolete builds and leave the visible scene intact. Waterfall previews share the visible materials and keep zero-length position and normal attributes for shader selection. Draw only the real banks. See [hall ownership](../design/hall-lifetime.md).

[Implementation guide](../guide/languages.md)

## Implementation

[Destination scheduler](../../src/render/travel-jobs.js) · [Waterfalls](../../src/render/world/cascade.js) · [Travel targets](../../src/client/travel-preview.js) · [Cavern geometry](../../src/render/world/cavern-batch.js) · [Architecture](../../src/render/world/architecture.js)

[render/slices.js](../../src/render/slices.js) · [render/realm.js](../../src/render/realm.js) · [render/terrain-cache.js](../../src/render/terrain-cache.js) · [render/world/grotto.js](../../src/render/world/grotto.js)

## Verification

[500 room visits](../../tests/streaming-profile.mjs) · [Waterfall comparison](../../tests/falls-profile.mjs) · [Bank checks](../../tests/world-cover.test.js) · [Hall lifetime](../../tests/masonry-lifetime.test.js) · [Masonry batches](../../tests/masonry-slices.test.js) · [Crossing examples](../../tests/crossing-steps.js) · [Cavern comparison](../../tests/cavern-profile.mjs) · [0.34.3 evidence](../evidence/travel-0343.md)

[Steps](../../tests/words-steps.js) · [streaming.test.js](../../tests/streaming.test.js) · [travel-profile.mjs](../../tests/travel-profile.mjs) · [Measurements](../evidence/words.md)
