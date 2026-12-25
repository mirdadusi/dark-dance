---
id: DD-054
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Prepare the next scene during exploration

A long journey must keep the same visible geometry while bounding the work retained from previous regions.

## Acceptance criteria

```gherkin
Scenario: Share an unfinished build
  Given a plot with a partially prepared arch
  When the player arrives before the idle task finishes
  Then one complete arch is published with no duplicate steps

Scenario: Turn away mid-build
  Given a partially built patch at the origin
  When the mage moves eight terrain cells east
  Then the old job stops and only the new region remains

Scenario: Use the terrain already being prepared
  Given four pending terrain requests under the starting mage
  When the worker replies between two startup slices
  Then all four visible tiles use their worker data without a second build

Scenario: Arrive before the worker
  Given four pending terrain requests under the starting mage
  When the first live frame arrives before any terrain reply
  Then the floor is complete immediately and the four late replies lose ownership

Scenario: Prepare the first tile beyond the landing
  Given settled ground in Sanctuary and an off-site Veilfall preview
  When the worker finishes the next terrain samples before the crossing
  Then the first outer tile uses those samples without an extra preview mesh

Scenario: Stream the existing Low ground detail directly
  Given the same forest material on a Low tablet and an Ultra desktop
  When each renderer asks twice for the forest normal
  Then each fetches one revision and only the tablet asks for the prefiltered map

Scenario: Recover a missing prefiltered tile
  Given a Low startup where the small forest colour map cannot be decoded
  When the original image finishes loading
  Then the same material receives the original with its colour and orientation intact
```

## Decisions

[Terrain streaming](../design/terrain-streaming.md) keeps the 42-tile limit and the full local catchment. During startup and travel previews, give pending worker replies a bounded opportunity to supply the original vertex and detail buffers. A live arrival must complete the ground underfoot in that frame. Retire obsolete work when the player changes destinations or leaves the realm. After preparing a distant landing, use only spare worker slots for the next urgent tiles. Keep the current catchment, preview mesh count and first-frame visibility unchanged. Never wait for these optional replies.

[Texture delivery and GPU budgets](../design/texture-delivery.md) preserve full-size faces, armor detail, foliage and geometry. Limit mobile substitutions to the eight ground maps already reduced before first draw. Keep the existing 1K originals for other settings and recover a missing file before the loading batch finishes.

[Implementation guide](../guide/cinder-ring.md)

## Implementation

[Realm previews](../../src/render/realm.js) · [Device jobs](../../src/client/world-jobs.js) · [Vertex and index buffers](../../src/render/terrain-data.js)

[Surface library](../../src/render/ground-tiles.js) · [Upload queue](../../src/render/loading.js) · [Asset revision checks](../../src/server/static-site.js)

[render/slices.js](../../src/render/slices.js) · [render/terrain-cache.js](../../src/render/terrain-cache.js) · [render/world/architecture.js](../../src/render/world/architecture.js) · [server/static-site.js](../../src/server/static-site.js)

## Verification

[Terrain steps](../../tests/terrain-steps.js) · [Terrain scheduling](../../tests/terrain-cache.test.js) · [Worker transfers](../../tests/world-worker.test.js)

[Streaming steps](../../tests/asset-steps.js) · [Lossless encoding check](../../tools/mobile-tiles.mjs) · [Allocation budget](../../tests/asset-budget-browser.mjs) · [Release measurements](../evidence/textures-0342.md)

[Steps](../../tests/ring-steps.js) · [streaming.test.js](../../tests/streaming.test.js) · [travel-profile.mjs](../../tests/travel-profile.mjs) · [cache-browser.mjs](../../tests/cache-browser.mjs) · [Measurements](../evidence/cinder-ring.md)
