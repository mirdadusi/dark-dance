---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Rendering at fixed detail · 0.34.0

## What the tests establish

The [0.34.0 milestone](../roadmap.md#034--rendering-and-mobile-performance) compares the 0.33.6 reference `BWcbdWP1` with `CwYrl6eq`. On 25 December 2026 the [browser exercise](../../tests/render-profile.mjs) used Chromium 159.0.8154.113 with ANGLE Metal on an Apple M2 Pro MacBook. A disposable host and one level-ten account ran on the same machine. The two Mac Ultra runs kept a 2880 × 1800 drawing buffer and multisampling. Two Low runs emulated landscape touch input at 1097 × 659 CSS pixels, with an 822 × 494 drawing buffer and no multisampling. Automatic resolution was disabled for measurement. The game defaults did not change.

**The Redmi Pad SE still needs a hardware trial.** A separate run forced the compact drawing buffer of 658 × 395 seen in the original tester report. The Mac rendered every route. This tests the layout and cost of the scene on that GPU. It cannot measure an Android WebView, tablet heat, touch hardware or sustained frame rate. The [tablet protocol](../guide/frame-time.md#measure-one-minute-on-a-tablet) is the follow-up.

## Reproduce

Use the same browser build and power mode. Close other tests. Use a new label on each run to avoid overwriting the private local summaries. No remote account or service is required. Each pass opens a fresh browser, signs into a temporary local realm twice in the same context and observes the second session. Caching stays enabled. This exercises the browser HTTP cache on loopback. The service worker has its [own regression check](../../tests/cache-browser.mjs).

```bash
set -eu
df -h .
npm run build
for n in 1 2
do
  for setting in redmi mac
  do
    npm run profile:render -- "$setting" "trial-$n"
  done
done
npm run profile:render -- compact trial-1
node tests/forest-transfer.mjs
node tests/local-profile-browser.mjs
node tests/tablet-menus-browser.mjs
```

For a historical comparison build the reference separately and run the same harness against its production bundle. The reference is [fa727a2](https://github.com/mirdadusi/velthrain/commit/fa727a20c41a103aa1e2ba16dac88d4194a56758). The two versions have identical gameplay and realm protocols. The measurement harness was introduced with 0.34.0. Keep JSON files under the ignored `test-results/` directory. They contain aggregate timing, display and renderer details. No credential, account, chat or raw packet is retained.

## What changed in play

The [ground calculation](../design/ground-sampling.md) now reuses the exact ground sample. [Rook paths](../../src/render/world/fauna.js) reuse one set of 25 cells for the same position grid and world time. The birds still animate their wings on each frame. [Forest uploads](../../src/render/world/visibility.js) keep unchanged transforms on the graphics card. [Magic Schools](../design/school-portrait.md) shares an unfinished character build across compatible selections and spreads the same face images across frames. No lower detail preset, texture replacement, changed draw distance, smaller model or slower animation was used to obtain these measurements.

The route starts in Sanctuary at dawn, stands still for 3.5 seconds, walks north for 2.45 seconds, then casts and switches Magic Schools tabs. Each run confirmed 14.21–14.50 m of travel, eight cast events, three hits and eight menu interactions. The walking distance and timing vary slightly with scheduling. Table entries give run one and run two in the same order. Times are milliseconds. Cold and cached entry start at sign-in submission and end at playable HUD. The other columns are the longest animation callback intervals during each phase.

| Device profile | Version | Cold entry | Cached entry | Standing | Walking | Combat | Menu |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low touch | 0.33.6 | 1730 / 1631 | 2065 / 1452 | 16.8 / 16.8 | 16.8 / 16.8 | 16.8 / 16.8 | 50 / 50 |
| Low touch | 0.34.0 | 1615 / 1615 | 1430 / 1434 | 16.8 / 16.8 | 16.8 / 16.8 | 16.8 / 16.8 | 16.8 / 33.3 |
| Mac Ultra | 0.33.6 | 1766 / 1669 | 1601 / 2001 | 16.8 / 16.8 | 250 / 16.8 | 16.8 / 16.8 | 116.6 / 100 |
| Mac Ultra | 0.34.0 | 1684 / 1699 | 1468 / 1484 | 16.8 / 16.8 | 16.8 / 16.8 | 16.8 / 16.8 | 33.4 / 50 |
| Compact touch | 0.34.0 | 2113 | 1417 | 16.8 | 16.8 | 16.8 | 33.4 |

One old Ultra walk averaged 54.69 fps with a 16.8 ms p99 and a single 250 ms interruption. The other old walk and both new walks held 60 fps. That is why the profiler reports the maximum separately. It would take repeated longer routes to establish that the hitch has been eliminated. The menu had shorter worst gaps, but maximum click-to-next-frame time changed from 15.5–17.2 ms across reference trials to 18.1–18.7 ms on the paired new routes. A short gap between a click and the next callback does not measure when the portrait is fully drawn.

## Where the time went

| Walk | Mean draw calls | Mean triangles | Scene p95 | GPU p95 |
| --- | ---: | ---: | ---: | ---: |
| Low reference | 74.6 / 74.1 | 247,979 / 247,397 | 2.1 / 1.6 | 4.3 / 3.8 |
| Low candidate | 74.2 / 74.3 | 247,456 / 247,385 | 1.8 / 1.9 | 4.8 / 4.4 |
| Ultra reference | 139.3 / 139.3 | 993,303 / 997,079 | 1.9 / 1.6 | 15.3 / 10.4 |
| Ultra candidate | 139.1 / 139.2 | 996,526 / 996,067 | 1.8 / 1.8 | 9.9 / 11.1 |

The first new Ultra walk had 1.3 ms p95 for the camera and world, 0.5 for actors, 0.2 for effects and labels, 0.2 for matrices and 1.3 for WebGL submission. The observed world-update p95 was 52.3 ms. CPU and GPU work can overlap. Percentiles from separate distributions cannot be summed. The GPU timer sampled only seven draws in that walk. The small increase in Low GPU p95 is worth retesting. The evidence supports less redundant CPU work and fewer uploads. It does not show a general increase in GPU speed.

The new Low runs transferred about 16.4 MB on cold navigation and the new Ultra runs 18.0 MB. Each reported 3,945 bytes on cached navigation. Entry still takes appreciable time with a warm HTTP cache. The browser metrics include heap readings and task, script and layout durations. For example, the first Ultra walk used 453.3 ms of browser task time over about 2.65 seconds. Used JavaScript heap went from 32.25 to 37.71 MiB. Changes between two heap readings include allocation and garbage collection. They do not measure total allocations or retained objects. Texture and geometry counters give object counts. Driver memory in bytes remains unmeasured.

## Allocation sampling

Run `VELTHRAIN_SAMPLE_ALLOCATIONS=1 npm run profile:render -- mac allocations` and repeat with `redmi`. This extra Chromium pass samples JavaScript allocations every 32 KiB on average, including objects already collected during the phase. The harness keeps totals and discards call stacks. Sampling affects timing, so the frame comparison above excludes both passes.

| Profile | Standing | Walking | Combat | Magic Schools |
| --- | ---: | ---: | ---: | ---: |
| Mac Ultra, estimated MiB (samples) | 62.71 (1,997) | 77.55 (2,464) | 89.00 (2,813) | 84.44 (2,652) |
| Low touch, estimated MiB (samples) | 39.19 (1,251) | 59.43 (1,889) | 68.82 (2,172) | 9.63 (257) |

These are totals for one pass per profile. Walking took 2.66 seconds on both. Magic Schools took 1.59 seconds on Ultra and 1.94 seconds on Low. The high allocation rate during the Ultra menu warrants a longer test across repeated openings. A single pass cannot establish a leak or identify which objects survive.

## Identical forest transforms

The [forest replay](../../tests/forest-transfer.mjs) warms the same cells and checks 80 views while walking 28 metres and turning. It reconstructs the GPU buffer from the requested upload ranges at each step. The visible matrices, mesh order and counts produce the same SHA-256 digest on both revisions on this machine. Initial buffer creation and driver overhead are outside this calculation.

| Preset | Visible instances across frames | Upload ranges before → after | Matrix bytes before → after |
| --- | ---: | ---: | ---: |
| Low | 177,707 | 1,185 → 823 | 11,248,448 → 9,748,224 |
| Ultra | 548,612 | 1,185 → 824 | 34,726,272 → 32,505,664 |

The Low digest was `92ece71c06fd7d74da7ff5f845c926d4da34e5fa430bf4ed37eef95ab8144081`. Ultra produced `c2c5eaae7a0eb31a8f3e347bdf50d8008adcc7e42147a906474813b5bb1dd309`. Keep CPU replay separate from browser draw counts and frame times. Fewer matrix transfers do not imply fewer visible trees or fewer draw calls.

## Regression coverage

The release passed 1,135 Node tests, the 189 behavior examples and four vault checks. The source guide covered 767 entries. All 15 focused browser suites passed locally, covering tablet menus, local profiling, diagnostics, mobile startup, controls, caching, Ultra clarity, trees, landscape, monster rendering, doors, weather, mobile safety, responsiveness and reconnects.

The [DD-050 example](../requirements/DD-050-displays.md) initially failed because the scene had no separate actor stage. The [forest check](../../tests/scenery.test.js) and [bird test](../../tests/long-roads.test.js) initially lacked an instance writer and a snapshot cache. The new tests check a long outlier, changing live counters, hidden transfers, scale restoration, clock reversal and cell changes. The [localized browser test](../../tests/local-profile-browser.mjs) checks the narrow layout, a restricted GPU timer and the unchanged report boundary. See [DD-070](../requirements/DD-070-responsiveness.md) for portrait cancellation and first-use timing.

Keep the next change focused on visible geometry and actor cost during travel through a dense street, while retaining the same high-detail reference. The earlier CPU counters were too coarse to assign the one observed 250 ms gap to a specific cause.

## Live rollout

On 25 December 2026 UTC, [build 2cbb615](https://github.com/mirdadusi/velthrain/commit/2cbb615150304864238dab2f2f3ebf6acc5ef1c0) replaced 0.33.3 on [the public realm](https://relax.inspaired.tech/velthrain/). The hosting checkout repeated all 1,135 game tests and passed 31 Relax and integration tests. All 92 deployed web files matched the local build by SHA-256. The public menu, game, worker, manifest, status and versioned entry script responded successfully.

The realm was idle during the switch. The outgoing server saved on shutdown. Both loaders verified the private backup before the new server started. The complete roster, marketplace and progress records matched the backup before and after the one-time removal of 43 retired runtimes. This recovered about 1.06 GB on the server. Only 0.34.0 remains installed. The operator retained a checksum-verified runtime archive of 0.33.3 locally and kept the private save backup separate on the host.

Three dashboard readings before cleanup and three after reported ready, zero save failures and no warnings. The limit stayed at **200 simultaneous players**. This was an idle rollout using the existing hosting allowance. The [200-player endurance evidence](endurance-0336.md) comes from an isolated run. No production load test or new paid infrastructure was used.

After cleanup, Chromium reached the Czech sign-in screen and live population indicator twice in a fresh tablet-sized context. Both navigations loaded 0.34.0 with the service worker active and no script exceptions or failed HTTP responses. The browser reported 2,488,245 bytes of resource transfers on first visit and 2,463 on reload. These measurements end at sign-in. They exclude in-world assets. Existing [mobile clients](../../mobile/README.md) fetch this game at launch. No native binary or store release changed.
