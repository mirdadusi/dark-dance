---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# City and combat visibility · 0.34.1

On 25 December 2026 UTC the [0.34.1 milestone](../roadmap.md#034--rendering-and-mobile-performance) compared [0.34.0 at 2ba1a10](https://github.com/mirdadusi/velthrain/commit/2ba1a10) with the new renderer. The production entry hashes were `CwYrl6eq` and `DTHq_FMD`. Chromium 159.0.8154.113 used ANGLE Metal on an Apple M2 Pro MacBook.

**Physical Redmi Pad SE verification is open.** The Low runs used touch emulation with 1,097 × 659 CSS pixels, a 1.75 device scale factor and an 822 × 494 drawing buffer. A separate production run used the 658 × 395 buffer from the original tester report. The Mac rendered every route. These results cannot predict sustained Android frame rate, WebView behavior, thermal throttling or Safari performance.

## What became cheaper

[Building selection](../design/scenery-visibility.md) reduced submitted masonry triangles on an 80-frame Rookhaven route by 8.7% at Low and 21.7% at Ultra. Low requested 27.3% fewer index bytes over 56 more transfers. Ultra kept its original index buffer. Those percentages describe the static building pass alone. Other geometry, shadow maps and postprocessing still consume frame time.

[Actor visibility](../design/actor-visibility.md) keeps movement, wardrobe, attack timing, equipment and particles current while omitting some hidden skeletons from the final matrix walk. Existing distance thresholds and quality options stayed unchanged. The local mage and attacks aimed towards the player retain their original presentation.

## Matched frames

The [visual comparison](../../tests/visibility-browser.mjs) places the same six other mages around the player in Rookhaven. It checks the street, a 180° reversal, market and gate. At Sanctuary it puts a monster behind the camera with an attack directed at the player. The test turns towards it and back again. Each capture reads both the final color and the label canvas. These checks use a fixed pose seed and finish the current staging slice to keep residents comparable. The image comparisons run separately from timing.

| Total for seven snapshots | Low before → after | Ultra before → after |
| --- | ---: | ---: |
| Player and enemy animation steps | 76 → 76 | 76 → 76 |
| Player and enemy root matrix walks | 76 → 43 | 76 → 76 |
| All submitted triangles | 2,625,120 → 2,616,984 | 9,552,637 → 9,444,419 |
| All draw calls | 690 → 690 | 1,200 → 1,200 |
| Mage head triangles per view | 22,666 → 22,666 | 22,666 → 22,666 |
| Largest number of changed pixels in one view | 45 of 406,068 | 146 of 5,184,000 |

All 14 label canvases matched exactly. The ground warning stayed visible in all three attack views per profile. No WebGL error occurred. Full shadows required the extra transforms on Ultra. The gate requires at least 99.98% equal pixels in every frame, limits maximum channel difference to 64 and limits the sum of each pixel's largest channel change to 0.002 times the pixel count. Rerunning the unmodified build against itself also gave small differences at shaded edges. The separate Ultra clarity test measured 64,016 hero triangles on both desktop and touch at 1920 × 1080 with multisampling, environment lighting and 2048-pixel shadows.

## Production build on a local realm

The [production route](../../tests/render-profile.mjs) used a temporary account and loopback host. Each run had one cold and one cached sign-in. The route walked about 14 metres from Sanctuary, cast eight times, confirmed three hits and opened Magic Schools. The frame interval remained at most 16.8 ms during standing, walking and combat in all six samples. The table shows milliseconds. A few sampled GPU readings have high variability.

| Profile | Version | Cold / cached entry | Walk scene p95 | Walk GPU p95 | Combat GPU p95 | Worst menu interval |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Low touch | 0.34.0 | 1683 / 1418 | 1.8 | 4.6 | 4.8 | 16.8 |
| Low touch | 0.34.1 | 1536 / 2365 | 2.7 | 5.9 | 3.1 | 33.4 |
| Low touch repeat | 0.34.1 | 1634 / 1419 | 2.3 | 3.9 | 5.9 | 33.4 |
| Compact touch | 0.34.1 | 1581 / 1415 | 1.9 | 2.6 | 2.9 | 33.3 |
| Mac Ultra | 0.34.0 | 1668 / 1501 | 2.1 | 10.5 | 11.5 | 33.4 |
| Mac Ultra | 0.34.1 | 1670 / 1450 | 2.0 | 11.0 | 11.3 | 33.4 |

The first Low cached sign-in took 2,365 ms despite transferring the same 3,945 bytes as the reference. The longer menu interval and variable GPU readings also warrant follow-up. Earlier [0.34.0 trials](rendering-0340.md) reached 50 ms in Magic Schools. These short measurements cannot establish a change in menu performance or a general increase in frame rate.

## Diagnosing a late shadow pause

The first candidate, `UcKOxqlQ`, reduced the geometry counts but the second Ultra camera turn had gaps of 66.7 and 83.4 ms in opposite test orders. The reference peaked at 50 ms. Instrumenting the stages located a 67 ms wait inside the render call. With production diagnostics settings, a WebGL uniform query on the new program blocked for 67.8 ms. The same issue was present on the previous build with a shorter delay.

Tracing program creation showed a skinned, back-face depth program linked during arrival and again at frame 391. The warm-up had released its only owner before a new character needed it. A temporary trial retaining just skinned depth materials removed that duplicate link. The release keeps [bounded, texture-free owners](../design/actor-visibility.md#keep-a-late-caster-ready) and removes them when shadows are disabled. The [loading regression](../../tests/loading.test.js) failed before the fix and passed afterward.

For the timing check the real view runs in Vite with production environment flags, normal staging budgets, six remote players and native animation callbacks. It does one warm-up rotation and two measured rotations of 180 frames each. The camera moves two degrees per callback and the animation clock advances by 1/60 s per frame. The test counts link requests without asking the GPU for their status. It omits screenshot readbacks, fixed pose overrides and internal actor hooks. The timing check repeats in reverse order. Time spent in the render call can include driver waits. The interval between browser callbacks includes additional scheduling and GPU work.

| Four measured rotations | Mean triangles per frame | Mean draws | Links after warm-up | Render p95 range, ms | Longest render call, ms | Worst callback gap, ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low 0.34.0 | 435,354 | 104.04 | 0 | 4.6–5.6 | 7.6 | 16.8 |
| Low 0.34.1 | 429,971 | 103.90 | 0 | 5.3–5.9 | 7.6 | 16.8 |
| Ultra 0.34.0 | 1,478,372 | 170.03 | 2 | 4.9–7.2 | 39.9 | 50.1 |
| Ultra 0.34.1 | 1,444,975 | 169.91 | 0 | 5.9–6.7 | 8.5 | 50.1 |

Across 720 measured frames for each entry, total submitted triangles fell about 1.2% on Low and 2.3% on Ultra. The late program link disappeared in both orders. The longest callback gap held steady and Ultra's p95 callback interval remained 33.3 ms. Low showed a small increase in render p95. The improvement is specific to the late stall and the work submitted. Smooth 60 fps throughout the city is still unproven.

## Selection cost

The [Node replay](../../tests/scenery-replay.mjs) measures an architecture update, including street activity, with no browser or GPU. Two warm-up laps precede 480 samples. The run order was reference, new, new, reference. Using native typed-array copies for contiguous changes reduced the initial Low prototype's median of about 0.13 ms to 0.09 ms. The more precise selection still adds CPU work during a moving shot. An unchanged camera can reuse the exact selection when the light volume is independent. A moving light always invalidates a combined test.

| Profile | Median per update before → after, ms | p95 before → after, ms |
| --- | ---: | ---: |
| Low | 0.069–0.070 → 0.090 | 0.088–0.098 → 0.116–0.118 |
| Ultra | 0.053 → 0.065–0.069 | 0.070–0.077 → 0.079–0.094 |

## Regression checks

The final source passed 1,150 Node tests, including 191 executable Vaultbench examples and four vault checks. The generated developer guide covered 772 entries. After correcting the shader lifetime, the Ultra clarity, monster rendering, landscape, trees, weather, mobile startup, reconnect and cache suites passed again alongside fresh paired image and timing comparisons.

The first street example failed with visibility forced on. The tests then caught an empty compact shadow pass reopening the previous full index and an unchanged camera redoing its box checks. All three passed after implementation. The [seeded index sequence](../../tests/scenery-visibility.test.js) covers 512 rapid cuts and detail changes, including frames skipped before transfer. The [wall tests](../../tests/actor-visibility.test.js) cover a visible shoulder, roof, gap, blended wall and camera near plane.

All 18 focused browser suites passed locally. Coverage included tablet menus, profiling, diagnostics, startup, controls, caching, Ultra clarity, trees, landscape, monsters, doors, weather, sky lighting, multiplayer, arena, mobile safety, responsiveness and reconnects. The tablet menu test reported 11–16 ms to the next animation frame. The city route exercised street conversation, the cathedral, the observatory and solo and online saves.

## Live rollout

On 25 December 2026 UTC, [build e5c9e01](https://github.com/mirdadusi/velthrain/commit/e5c9e0198ea878739e612f9d7fdcc78a814fafe5) replaced 0.34.0 on [the public realm](https://relax.inspaired.tech/velthrain/). The hosting checkout repeated all 1,150 tests and passed 31 Relax and integration checks. All 92 live web files matched the locally tested build by SHA-256. A fresh tablet-sized Chromium session reached the Czech sign-in screen and live population on both initial load and reload, with the service worker active and no script exceptions or failed HTTP requests.

The switch occurred while the server was idle. Both loaders verified the private backup. The complete roster, marketplace and progress records matched after the restart. Three consecutive dashboard samples reported ready, with no warnings or failed saves. The operator retained 0.34.0 for rollback. The two installed runtimes occupied 56 MiB combined.

The existing hosting allowance covered the rollout. There was no paid runner, public load test, native release or capacity increase. The limit remains 200 simultaneous players. Reopen the mobile app online for the hosted update. Physical Android performance remains the next verification step.

## Reproduction

Use an idle machine with the existing dependencies. Keep a temporary checkout of `2ba1a10` in `$REFERENCE`, with the same package installation. Run these commands separately from other tests. Give every production profile a fresh label. Compare both builds with the same new scripts. Keep summaries under the ignored `test-results/` directory and never commit a player trace.

```sh
df -h .
npm run build
node --test tests/actor-visibility.test.js tests/scenery-visibility.test.js
node tests/scenery-replay.mjs
VELTHRAIN_SCENERY_TIMING=1 node tests/scenery-replay.mjs
node tests/visibility-browser.mjs "$REFERENCE"
NODE_ENV=production VELTHRAIN_VISIBILITY_TIMING=1 node tests/visibility-browser.mjs "$REFERENCE"
NODE_ENV=production VELTHRAIN_VISIBILITY_TIMING=reverse node tests/visibility-browser.mjs "$REFERENCE"
for preset in redmi mac compact
do
  npm run profile:render -- "$preset" city-trial
done
```

For baseline Node comparisons put a copy of the new `scenery-replay.mjs` in the temporary reference's `tests/` folder. Browser comparisons load the specified reference directly. Run the production profile in each checkout after building its matching bundle. On the [physical tablet](../guide/frame-time.md#measure-one-minute-on-a-tablet), repeat at Low in landscape and record the actual buffer, frame p95, longest gap, thermal state, visible attack cues and any changes when turning back towards the market.
