---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Preparing a hall without losing the return trip

[DD-054](../requirements/DD-054-streaming.md) covers a mage approaching a doorway, changing the map selection or crossing before the preview finishes. On every scenery setting the first indoor frame needs the floor, decorations, lights and visibility data together. The [arrival rules](../requirements/DD-059-arrival.md) also apply to any shader work still waiting for the driver.

## Who owns the room

[Architecture](../../src/render/world/architecture.js) keeps two complete large halls across the two castles, two crypts and six Abyss floors. A new preview stays detached. One additional unfinished hall can hold a plan and partially packed arrays. Starting it leaves both complete rooms available for a quick return. Completing it replaces the least recently used detached hall. The room on screen stays protected, and stepping out counts as using that room. Permanent town facades and the six story interiors have their own fixed identities.

A preview claims both the visible destination and any interior whose door is within 6 m. A replacement can inherit the same build, even while preparing the gate first. A generation number rejects a queued task that starts late. Closing an older iterator cannot cancel its replacement. Canceling the current preview closes unfinished interiors unless startup or the local approach still needs them. A direct crossing drains the same iterator immediately and skips any late warmup. That first frame can still take longer if the player beats preparation to the threshold.

[Masonry](../../src/render/world/masonry.js) records private resources as the plan creates them. Closing the iterator during planning, packing or [visibility preparation](scenery-visibility.md) releases the batch geometries, banner copy and individual lamp, flame and sigil materials. Each [Abyss floor](../../src/expeditions/abyss/abyss-art.js) also owns its underflow plane and material. Shared stone, maps and template planes survive. After completion, eviction takes over cleanup. The [view](../../src/render/view.js) can check the original group's identity before deferred shader work, even after a new group replaces it at the same coordinates.

## What fits in a slice

The existing 1.25 ms approach budget is checked between generator steps. The [palace](../../src/render/world/palace.js), [cathedral](../../src/render/world/interiors.js), crypt and Abyss plans now yield between groups of architectural details. Static batch bounds use the same box centre and maximum squared distance as Three.js. Both passes yield every 4,096 packed positions. Ashen Crypt's stone batch alone has 113,200 positions. The budget permits a running step to finish.

For a local CPU replay on Node 26.15.1, compare 0.34.2 at `058a3df` with 0.34.3. Use a fresh architecture instance per row at quality 1, with no textures, one sprite per halo and a mesh per glyph. Advance the test clock by 2 ms on each read to isolate one step of `prime(cx, 0)`. Count calls to the masonry region's `add` function between successive iterator advances. The replay used a temporary in-memory Node module hook. Total primitive counts matched in both runs.

| Destination | Total primitives | Largest step in 0.34.2 | Largest step in 0.34.3 |
| --- | ---: | ---: | ---: |
| Castle Veyr | 5,988 | 5,154 | 669 |
| Ashen Crypt | 6,080 | 1,984 | 588 |
| The Pearl Ossuary | 5,919 | 5,919 | 326 |
| The Chain Foundry | 5,819 | 5,819 | 326 |
| Saint Orra’s Cathedral | 10,362 | 4,369 | 784 |

## Verification

The [lifetime tests](../../tests/masonry-lifetime.test.js) first reproduced missed disposal, a late owner interrupting a replacement and canceled work retained behind a gate. The [slice tests](../../tests/masonry-slices.test.js) compare packed attributes, indices and exact bounding spheres during a cut. A separate local comparison found matching checksums for packed buffers, bounds and root child transforms across all ten large halls. The [streaming tests](../../tests/streaming.test.js) also compare the staged and immediate cathedral.

Run the focused checks from the game root.

```sh
node --test --test-concurrency=1 tests/masonry-*.test.js tests/streaming.test.js tests/palaces.test.js
```

The [500-visit replay](../evidence/travel-0343.md#five-hundred-room-visits) alternates a prepared arrival with a sudden one, checking disposal after every visit. Run `HALL_LAPS=50 node --expose-gc tests/streaming-profile.mjs --halls` to repeat it.

These CPU checks establish the work between yields and the lifetime of scene objects. They do not measure display frame time, graphics memory or physical device performance.
