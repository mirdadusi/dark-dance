---
type: note
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Individual delivery and recovery · 0.33.4

On 24 December 2026 UTC the working version based on [b2f452d](https://github.com/mirdadusi/velthrain/commit/b2f452d0713afa5b44b3221a4c7a79c20941839d) exercised the [per-player checks](../requirements/DD-006-capacity.md). Keep the existing 200-player admission limit. The [enemy comparison](nearby-0334.md) isolates the cost of building public data. The [owner replay](owner-0334.md) measures the size of private reward updates. Neither measures device frame rates.

## What the previous test missed

Two new [examples](../../tests/horizon-steps.js) failed against the earlier checker. The first gave 199 mages regular 100 ms updates and repeatedly delayed one mage. The pooled p95 was still 100 ms. That mage's p95 reached 200 ms, which fails the strict target. The second returned 200 accounts with one original hero missing. Matching account counts alone previously passed. Both cases now fail the appropriate check. The [report tests](../../tests/survey.test.js) also reject missing receivers, missing crowded phases, false summary values, partial monitoring, a failed shutdown write and a restore from a different run.

## Separate generator on the encrypted path

The [procedure](../capacity.md#run-the-generator-on-a-separate-machine) used disposable accounts and listeners on the hosting machine. A Mac generated the load through one SSH connection to loopback Caddy and WSS. There was no connection to the public game world. The fixture started only while the host's games were idle. Each temporary installation was removed after the process ended.

* An eight-player mixed minute passed all six windows. The worst receiver p95 was 113.6 ms, p99 was 143.8 ms and the peak was 163.4 ms. All eight heroes matched after restart.
* In the 200-player distributed minute, all 200 moved, cast and reached their assigned stone in all six windows. Each received chat and 599–600 updates. The simulation ran at 100% speed. The 201st player was refused. There were no unexpected disconnects or skipped sends. The monitor recorded 1,202 steps in 60.103 seconds and 33 saves with zero failures. The separate shutdown checkpoint succeeded in 4.7 ms. The restored roster matched all 200 original heroes.
* The pooled p95 was 175.9 ms. The worst individual p95 was **185.5 ms**, p99 was 209.5 ms and the longest gap was 240.7 ms. The gap ended 16.9 seconds into the run. The server's longest interval ended around 30.4 seconds, so it cannot explain that peak. There were tick budget and event loop warnings, with no critical alert. The longest interval was 144 ms with 77 ms spent on broadcast. Server CPU averaged 44.8% of one core, peak resident memory was 222 MiB and payload was 27.4 Mbit/s.

The [earlier encrypted minute](checkpoints-0333.md#encrypted-delivery-on-inspairedtech) measured only pooled delivery. The current generator actively approaches waystones and transmits more controls. Traffic and timing from these different routes cannot isolate the effect of either optimization. One SSH tunnel also couples all clients to the same transport.

The 200-player mixed encrypted follow-up stopped during registration when the [zero additional cost policy](../workflow.md#zero-additional-cost) was introduced. No measured interval started. The project contains no hosting allowance figures. Keep the missing evidence separate from the successful distributed minute.

## Local siege rehearsals

Two [rehearsals](../capacity.md#reproduce-the-blood-moon-checks) on the development Mac used 200 active clients each, direct WebSockets, 30 Hz control samples and two minutes of measured play per town. The server and generator shared the Mac. Both towns were defended. Every mage moved, cast and reached the assigned destination in each of the 24 ten-second windows. Both clocks ran at 100%. There were zero deaths, disconnects, skipped sends, failed saves, warnings or critical alerts. Both realms refused player 201, completed the final checkpoint and reloaded all 200 original heroes.

| Measurement | Rookhaven | Alderwick |
| --- | ---: | ---: |
| Worst receiver p95 / p99 | 106.7 / 111.0 ms | 106.9 / 113.1 ms |
| Longest receiver gap | 124.3 ms | 145.7 ms |
| Steps / delivery attempts | 2,400 / 240,000 | 2,401 / 240,200 |
| Saves / slowest synchronous save | 251 / 13.7 ms | 250 / 28.3 ms |
| Fireball / Frost Nova / potion events | 2,019 / 195 / 14 | 2,190 / 208 / 7 |

These are short checks of the candidate. Keep them separate from a continuous two-hour observation on another revision or machine.

## Browser and build verification

The local 0.33.4 build produced web revision `BklSNL_2`. All 1,082 automated checks passed, including 180 Vaultbench examples across 76 requirements. The [source map](../guide/source-map.md) covers 753 entries. The runtime scan found no import cycles or unreachable modules. The license check verified 178 asset paths and digests.

All 12 browser suites passed against the local production build. To repeat, run `npm run build` and then `node tests/NAME-browser.mjs` for each suite.

* `reconnect`, `roster`, `trade` and `market` checked session recovery, characters and settlement. `ascent` and `rifts` exercised progression, rewards and saved marks.
* `cache`, `mobile-startup`, `diagnostics` and `local-profile` checked cached updates, startup failures, consent and local measurements.
* `tablet-menus` measured 9–18 ms from input to the next frame over eight taps. No long task was reported in this sample. In `responsiveness`, all 30 taps started the local spell pose before confirmation. Each row represents ten taps.

| Added round-trip delay | Pose median / max | Confirmation median / max |
| ---: | ---: | ---: |
| 0 ms | 16.4 / 19.6 ms | 65.8 / 67.9 ms |
| 80 ms | 16.2 / 18.9 ms | 133.8 / 166.0 ms |
| 150 ms | 16.5 / 17.9 ms | 193.3 / 217.9 ms |

These are desktop browser results with simulated touch. Physical Redmi Pad SE frame time, graphics and sustained mobile delivery remain unverified.

## Cost and reporting

The [workflow tests](../../tests/cost-policy.test.js) failed before the public visibility condition and the separate generator's cost check were added. Both GitHub jobs now require explicit public visibility on standard Ubuntu. They save no Actions artifact or dependency cache. The [strict checker](../../tools/capacity-report.mjs) can write a short job summary with numeric results and predefined check names. [Automated checks](../../tests/realm-endurance.test.js) cover a pass, failures, an incomplete pair and excluded private fields. These controls apply to this revision. Account billing and the terms of a third-party host remain outside the codebase.
