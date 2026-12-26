---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Standing water in the Vale

[DD-072](../requirements/DD-072-puddles.md) addresses a shallow roadside puddle that looked like a fast stream. The previous renderer applied up to 31 mm of wave displacement and rolling foam to every wet triangle. Around (3, −12), that displacement was almost the full depth of the puddle.

## Where a current belongs

When a landscape tile loads, [the water mesh](../../src/render/world/cascade.js) copies the terrain positions and stores three values per vertex in `channel`.

| Component | Meaning | Use |
| --- | --- | --- |
| x | Water level of −0.42 m minus the bed height | Fade the shallows so the ground shows through. |
| y | Signed distance along X from the river centre at this Z | Keep texture coordinates aligned with the bends. |
| z | Current strength from 0 to 1 | Scale waves, foam, turbulence and downstream drift. |

Use the 1.6–4.7 m bank transition from [naturalHeight](../../src/world/terrain.js). Include the wider [plunge pools](../../src/world/fallbanks.js) around both waterfall impacts. Fade the current from zero at 1.5 cm depth to its local maximum at 22 cm. Depth alone would give a deep pond a current.

The shader interpolates strength across triangles. Scale the amplitude of moving waves and leave their clock alone. Multiplying elapsed time by a varying speed would stretch the texture at the banks during long sessions. The extra strength value costs four bytes per water vertex. The renderer reuses the same mesh, draw call and texture samples.

## Packing a wet tile · 0.34.5

A 24 m terrain tile has 43 × 43 vertices. Previously, a single wet triangle caused the renderer to copy all 1,849 vertices into a second surface, calculate a river bend at every vertex and compute normals for a flat plane. The [Veilfall example](../../tests/puddles-steps.js) caught a patch using only 61 of those vertices. The [corner test](../../tests/cascade.test.js) uses just three.

Walk the full-resolution terrain index in order. Retain the entire triangle when **any** of its three corners has a bed height of −0.37 m or lower. This keeps the original five-centimetre shore margin above the −0.42 m waterline. Assign a packed number to each corner on first use. Reuse that number wherever another retained triangle shares the corner. Write only the referenced positions, texture coordinates, normals and channel data. The undeformed lattice faces straight up. Use (0, 1, 0) as its normal before the vertex shader adds waves. Revisit this rule if the base surface ever slopes.

Water indices now belong to their own mesh. Use the water position attribute for lookups. The [terrain cache](../../src/render/terrain-cache.js) can retire a floor and its water surface together. The synchronous builder keeps two scratch arrays, 49,732 bytes total at the standard size. Each published index owns a copy of just the populated range. A later tile cannot change an earlier puddle. Keep the original full tile sphere at water height. Tightening it to a corner puddle would move the depth used for transparent sorting and change frustum decisions.

### Measured cost

Run `node tests/water-profile.mjs /path/to/0.34.4` from the game root. The [paired replay](../../tests/water-profile.mjs) builds the same terrain for both revisions, then compares water surfaces inside the 38 m foreground radius used on a sudden cut. On 25 December 2026, Node 26.15.1 on an M2 Pro recorded the following results across 31 alternating pairs per site after five warmups.

| Site | Wet tiles | Triangles in both | Attribute and index bytes, 0.34.4 → 0.34.5 | Median CPU ms, 0.34.4 → 0.34.5 |
| --- | ---: | ---: | ---: | ---: |
| Veilfall | 8 | 3,954 | 674,572 → 126,332 | 1.541 → 0.388 |
| Wyrmwater | 12 | 5,300 | 1,008,072 → 170,004 | 1.947 → 0.467 |
| Sanctuary | 9 | 3,787 | 754,926 → 126,386 | 1.584 → 0.410 |
| Pond near (54.5, −56) | 12 | 3,808 | 999,120 → 127,568 | 1.893 → 0.435 |

Digests matched for the attributes read by every submitted triangle, draw order, shadow flag and bounding spheres. Timing covers CPU mesh construction and the first sphere calculation. It excludes generating terrain, [the waterfall curtains and banks](travel-preparation.md), shader compilation and GPU uploads. Use the [browser travel route](../guide/frame-time.md#measure-crossings-and-returns) to measure first draw separately.

## Weather and footsteps

The [terrain material](../../src/render/realm.js) supplies the same rain intensity and detail setting to standing water and wet paving. Minimal weather skips extra rain motion. Sky reflections still follow daylight and the cloud deck. In still water, foot rings spread at 0.55 m/s around the impact and fade within 1.82 s. In the river they expand at 1.42 m/s and drift downstream.

This affects rendering only. The server still owns movement and water depth. Eirn tides, Selka floods and cavern channels use separate materials.

## Check in play

1. In the Vale, stop around (3, −12) and look down. The puddle should stay level. Walk across it, stop and watch the rings fade.
2. Compare the deeper pond near (54.5, −56) with the river at (22.5, 0). Check for current in the river and foam around the falls at (20, −150) and (21, 112).
3. During rain, switch weather detail to Minimal. Rain ripples should subside while the reflected sky remains visible.

Run `node --test --test-name-pattern=DD-072 tests/behaviour.test.js` to check the sampled water vertices. This test checks the geometry. To assess visual motion, hold the camera and lighting fixed and compare the same patch over several frames.

## Sleet and standing water

The [snow line](moving-sky.md#the-northern-snow-line) weights the liquid fraction before updating the water uniform. Ordinary rain supplies 0.86 and a thunderstorm supplies 1 at full intensity. At the middle of a rain-to-snow transition the liquid value is 0.43 and the snow value is 0.5. The Minimal setting still turns off decorative surface motion. Keep the [terrain update](../../src/render/realm.js) separate from the [current and pool masks](../../src/render/world/cascade.js). The weights never change water depth or navigable ground.
