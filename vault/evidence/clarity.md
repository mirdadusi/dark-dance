---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Intermittent specks, soft images and monster visibility

## What the tester saw

After the [previous field update](field-feedback.md) the tester saw improvement, occasional black dots and a soft image. The new voluntary report was online with Low, Automatic and 100% resolution. Web revision `DMWmx3jl` ran in an Android 0.31.0 shell. The last 60.4 seconds averaged 23.1 fps. The 3D image stayed at 658 × 395 throughout that window. Across 68 active seconds p95 was 67 ms, p99 was 100 ms and one frame lasted 351 ms. The previous report used solo play. These are different workloads.

The tester tentatively recalled trees, buildings or rocks while turning the camera. The fixed pixel count is consistent with sustained softness. The report contains no picture, camera path or exact in-game time. It cannot identify a particular object or a GPU fault. Keep the physical test open. No private diagnostic or account identifiers belong in this vault.

## Reproduce the effects

* [DD-074](../requirements/DD-074-tree-sightlines.md) covers the camera. Run `node tests/trees-browser.mjs`. With a 256 × 256 camera, [a fir at half visibility](../design/tree-sightlines.md) went from 2,589 one-pixel holes to 97, matching the intact fir. Partial coverage costs two extra draws in this case. In [a separate moving-camera check](../design/tree-sightlines.md#passing-a-house) on a merged wall, one-pixel holes fell from a peak of 3,815 outside and 1,138 indoors to zero at all sampled angles.
* Run `CLARITY_SWEEP=1 ULTRA_CAPTURE=check node tests/ultra-clarity-browser.mjs`. The [test](../../tests/ultra-clarity-browser.mjs) pins the Sanctuary camera and game clock. It resets the random seed before preparing and entering the world. The Vite test fixture fixes the idle animation phase because generating extra geometry IDs consumes random values. Screenshots remain in `test-results/`. Compare with the same test against a separate checkout of `b0ecf32` supplied as the first argument. The old checkout fails the brazier check.
* At 14:00 on mobile Low, inspect the backlit wraith just above the barrels. The 37 × 58 sample contained 1,017 pixels below 5/255 luminance before the lighting change and 38 after. Average luminance rose from 23.57 to 33.68. Both builds used the same 731 × 439 test buffer. The [surface shader](../../src/render/actors/surface-detail.js) borrows broad light from the scene's sky color when reflection maps are unavailable. The [light budget](../guide/frame-time.md) explains the limits.
* In the 30 samples across three setups, the sweep covered clear weather, rain, storms, fog, snow and a blood moon between 01:00 and 22:00. Zero WebGL errors. Peak counts of isolated near-black pixels were 5 on Ultra desktop, 9 on Ultra touch and 4 on compact Low. Here luminance below 4/255 with four direct neighbours above 24/255 is a candidate. Fine edges and cloth can also meet this condition. The [isolated monster test](monster-render.md) uses a separate opaque RGB check.
* [DD-073](../requirements/DD-073-field-combat.md) covers the [level and encounter audit](monster-coverage.md). Use the same equipment and target level when comparing spell damage.

## Moving through the city and the falls

On each setup, the extended sweep orbits the camera at 10-degree intervals along a Rookhaven street, by the cathedral entrance and inside the nave. The renderer submitted the mage in all 324 samples with zero WebGL errors. The facade blend pass activated at four or five angles per exterior site and stayed off in the nave. This verifies draw submission and camera transitions. The isolated wall test above checks actual pixel coverage.

At the waterfall gate, facing 2.82 radians, isolated dark points fell from 11,978 to 99 at 731 × 439. The separate [waterfall comparison](../design/ruin-sightlines.md) measures local contrast of 35 brightness units against all four direct neighbours. This also counts texture detail. The earlier threshold for nearly black pixels measures a different property. Neither check identifies the tester’s exact location.

## Check maximum settings

Start each run with a fresh WebGL context. This comparison used local Chromium with a 960 × 540 viewport, DPR 2, Ultra, 125%, Full detail, 2048 shadows and adaptive resolution off. Both paths rendered at 1920 × 1080 with reflections and multisampling enabled. The local mage retained 64,016 body and head triangles. Each row compares the same view at 35 seconds on `b0ecf32` and the patched build.

| Path | Draws before and after | Triangles before and after | Isolated bright holes in the brazier rim | Mage edge contrast before and after |
| --- | ---: | ---: | ---: | ---: |
| Desktop | 161 | 1,029,410 | 50 → 0 | 15.649 |
| Touch | 159 | 957,822 | 23 → 0 | 16.005 |

The 140 × 242 mage crop differed on 17 of 33,880 desktop pixels with a maximum channel change of 16/255, and on one touch pixel by 1/255. Edge contrast measures the mean absolute brightness change to neighbouring pixels. Both daytime sky samples contained zero pixels below 5/255. [The ruin test](../design/ruin-sightlines.md) covers the extra draws while a structure crosses the camera. These are visual regression checks in one scene. They cannot establish native GPU frame times, or rule out artifacts at other viewpoints.

## Retest on the tablet

[DD-050](../requirements/DD-050-displays.md) adds an intermediate 731 × 439 buffer at this viewport. That draws 23.5% more pixels than 658 × 395 and can cost GPU time. The emergency scale remains available. Replaying the aggregated frame buckets at uniform intervals from an already reduced buffer gave a single upward change about 19 seconds into the last minute. This estimates the controller's decisions only. A real device changes frame times as resolution changes.

Use [the tester steps](../../mobile/play/closed-test-feedback.md) to compare the same online route for a minute at Low and Automatic. Turn past the trees and brazier and watch a moving enemy. Repeat with Sharp image. Record the game clock, weather and whether the dots move with an object or remain fixed on the screen. A cropped screenshot without names or chat will help localize any remaining artifact. Compare frame percentiles and the actual buffer size before making a performance claim.

## Hosted verification · 23 December 2026

[Game commit ffbf903](https://github.com/mirdadusi/velthrain/commit/ffbf903) went live on [inspaired.tech](https://relax.inspaired.tech/velthrain/) at 18:44 UTC as 0.32.0, web revision `CR17pifP`. The release passed 984 game tests, including 160 Vaultbench scenarios, and 31 hosting checks. The realm was idle and retained its 200-player limit. A public readback matched all 22 checked web files byte for byte against the tested build.

A fresh Chromium context emulating a Czech tablet and Android wrapper 0.31.0 reloaded through the service worker and reported the new revision. Diagnostic consent started unchecked. Previewing and dismissing the report sent no data. With a disposable solo save, a legacy level 10 mage retained 11,458 / 22,973 XP after conversion and a second entry. A wounded level 3 seal wraith started at 59 / 118 HP and returned at 133 / 266 HP on both entries. The browser check touched no live character or account.

The browser checks also covered the three ordinary rifts, Ascended Crown, the first Abyss descent, both Othrys dungeons, street conversations and cathedral and observatory tours. The release bundle passed landscape aiming, tablet menus and the cache update test. Keep device frame-rate and visual acceptance open until a physical Redmi Pad SE retest.
