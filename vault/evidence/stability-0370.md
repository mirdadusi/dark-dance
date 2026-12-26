---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Stability and performance · 0.37.0 candidate

26 December 2026 UTC. Base [a80fed5](https://github.com/mirdadusi/velthrain/commit/a80fed5). Local M2 Pro, Node 26.15.1, Chromium 159 with ANGLE Metal and an existing Playwright WebKit build. The [system map](../guide/stability.md) identifies source paths, owners and how to repeat the checks. The public limit remains **200 simultaneous players**.

## Regression evidence

| Problem | Before | Candidate check |
|---|---|---|
| Inspecting faces and armor repeatedly | The close-up geometry received zero disposal events when its last cached garment was evicted. After 48 inspections 384 buffers and 48 vertex arrays remained in each replay. | The [mirror replay](../../tests/inspection-browser.mjs) used 24 combinations twice. Active buffers stayed at 80 on reduced detail and 56 on full. Arrays stayed at 10 and 7 respectively. The [shared wearer check](../../tests/inspection-steps.js) verified that an active original can still be drawn. Counts describe live handles in this test context. They cannot establish driver memory in bytes. |
| Moving toward a wall with a clear camera path | A 48 cm lens margin reached beyond the mage. Fourteen market facades in Rookhaven and Alderwick reduced the desired 7.65 m distance to 5.63 m. | The [camera examples](../../tests/contact-steps.js) retained the clear distance on all fourteen. The [grid and taper](../design/tree-sightlines.md#approaching-a-wall-in-landscape-view) preserved obstructions between the eye and mage. All eighteen [rendered contact poses](../../tests/contact-browser.mjs) passed on both detail presets. |
| Registration during a gameplay write | A valid registration could immediately receive `saving` while another player earned progress. | The [socket test](../../tests/progress-isolation.test.js) let a single request complete after a short save. [Admission](../design/admission.md) still denies unsafe or overdue operations. Tests covered disconnects, stale authorization and a replaced password. |
| Monitoring for a full day | The previous report rejected a full day and looked for ten sieges. A final timer sample could enter an extra bucket if observation used the wrong limit. | The [synthetic day](../../tests/realm-observation.test.js) reconciled 144 intervals, 17,280 pulses, 120 sieges and all receiver totals. Removing a window failed the check. This fixture verifies the counters only. |

## Browser and device matrix

All fifteen selected Chromium suites passed. They exercised inspection, contact, trees, the viewport, full detail, controls, landscape cameras, mobile safety, tablet menus, startup, both languages, reconnect, public play, responsiveness and cache replacement. The 1920 × 1080 [full-detail view](../../tests/ultra-clarity-browser.mjs) retains the full mage, shadow map, environment lighting and multisampling. The six WebKit suites covered viewport restoration, controls, languages, tablet menus, startup and cache replacement. Chromium applied page zoom. WebKit replayed viewport and visibility changes. Neither engine can reproduce every hardware or system gesture.

The [sustained route](../design/sustained-play.md) uses one synthetic connection, six nearby mages and a fixed sequence of Rookhaven, Crypt, Veilfall and Sanctuary. The host moves the group directly between stops. Each 90-second run covered three circuits with 36 casts. These are client timings. The server workload is different from the multi-client exercise.

| Chromium on M2 Pro | Draw buffer | Frame p95 / p99 | Longest frame | Frames ≥250 ms | Tap to send p95 |
|---|---|---|---:|---:|---:|
| Redmi layout, Low | 822 × 494 | 16.7 / 16.8 ms | 233.3 ms | 0 | 30.6 ms |
| Mac, full | 2880 × 1800 | 16.7 / 16.8 ms | 316.6 ms | 1 | 32.4 ms |

The Low peak occurred in the first Crypt sample. The Mac peak occurred in the first Rookhaven sample. The first draw calls at those visits began 50.8 and 27.9 ms after receipt respectively. The largest gaps between draw submissions were 244.3 and 324.5 ms. Neither visit had a recorded browser task of at least 50 ms. The original measurements do not identify the exact time or cause of either gap. Keep both outliers in the release decision.

Physical Redmi Pad SE, iPad Pro, Android phone and iPhone checks remain open for this revision. Repeat the [tablet minute](../guide/frame-time.md#measure-one-minute-on-a-tablet) followed by twenty minutes per setting including rotation, heat, suspension and spell input. The original iPad Pro zoom defect was confirmed clear by the reporting player before this candidate. No native package change is required by these code changes.

## Locating a slow first arrival

The [timing probe](../design/sustained-play.md) now records both sides of the largest draw gap, time in each callback, time between them, buffer creation and deletion, program links and overlapping long tasks. The [probe regression](../../tests/sustained-profile.test.js) covers a measurement spanning the preceding scene.

Two 60-second repeats with that probe produced a longest frame of 50.0 ms on Low and 66.7 ms at full detail. Neither reproduced the original two outliers. The largest draw gap in each repeat came at Veilfall. Low spent 55.1 ms in the new callback before the first draw, full spent 62.3 ms. There were 92 and 99 new buffers respectively. Both gaps overlapped a long browser task. These forced arrivals bypass map hints.

The next experiment focused the actual waystone for 350 ms before submitting travel using the [map profile](../../tests/travel-profile.mjs). Both profiles ran on the same Mac. Times are milliseconds. The active column excludes the menu and transition, where rendering intentionally slows.

| First Veilfall visit | Low first draw | Low longest active gap | Low new shader links after receipt | Full first draw | Full longest active gap |
|---|---:|---:|---:|---:|---:|
| Initial preview | 49.1 | 60.5 | 10 | 21.7 | 24.2 |
| Independent waterfall preparation | 47.1 | 63.6 | 10 | 21.2 | 22.5 |
| Independent preparation and focus fix | 23.3 | 25.3 | 0 | 21.4 | 22.9 |

The scheduling change alone passed the [blocked tile example](../requirements/DD-060-crossings.md) but provided no clear browser speedup. Two additional Low checks at 350 ms and one at 700 ms still linked ten programs after arrival. A local event trace showed focus on travel action 10 at 2,789 ms followed by pointer entry on action 12 at 2,799 ms. The correct preview had begun at 2,790 ms and was replaced at 2,799 ms. It restarted on activation at 3,145 ms. The [focus fix](../design/travel-preparation.md#focus-and-scroll) kept that first request. The final profile linked no new programs after arrival at either waterfall on either setting. Wyrmwater first draws were 21.9 ms on Low and 22.9 ms at full detail. These are individual runs. The result applies to prepared map travel. Direct teleports and the original intermittent spikes remain separate risks.

## Local load

The first 120-second rehearsal began at 10:04:48 UTC. All 200 clients received 1,200 updates each. The 201st connection was refused. The world clock held 100%, with 33.1 Mb/s of application payload and no unexpected disconnections. The slowest receiver p95 was 106.1 ms, p99 was 112.9 ms and the single longest gap was 162.3 ms. The group observed the Alderwick attack. The final checkpoint restored all 200 heroes and matched all 200 progress records. Twenty-four monitor samples recorded no warnings. Subsequent changes added world size accounting and shutdown protection.

The [continuous procedure](../design/day-observation.md) requires its own rehearsal, a two-hour check and a fresh uninterrupted 24 hours. An independent encrypted run, public capacity increase and host replacement remain separate decisions. No public workload or paid runner was used.

## Candidate verification

After the map fix, all 1,299 repository tests passed with no skips. The separate Vaultbench behavior run passed 226 examples, which are also covered by the repository suite. Both browser lists above passed again. The production web build, localization, generated source map and Vaultbench consistency checks passed. The [module audit](../guide/stability.md) found 464 source files, including 429 reachable from the browser and 126 from the host, with 95 in both. The remaining four belong to operator commands. It reported no cycles or unreachable modules.

## Supervised rehearsal

[Candidate b03192f](https://github.com/mirdadusi/velthrain/commit/b03192f47ae21cafe45026a4b9739a9db729b845) began measured play at 10:26:37 UTC on 26 December. The 120-second rehearsal passed. All 200 sockets stayed connected, seat 201 was refused, the group encountered the Alderwick siege and the final save restored all 200 heroes and progress records. The monitor recorded 24 samples, 239,200 deliveries, 197 successful saves, zero critical alerts and no registration retries. Clock speed was 99.7%. The worst receiver p95 was 106.1 ms, p99 was 112.7 ms and the longest gap was **433.7 ms**.

Two samples near the first minute carried warnings for clock speed, late ticks and event loop delay. The slowest measured server update took 126.8 ms, of which 123.6 ms was broadcast. The slowest progress save spent 366.9 ms flushing in the writer. These are separate observations. The trace cannot attribute the full delivery gap to either operation. Check both again in longer runs. The supervisor advanced to the two-hour stage at 10:28:37 UTC. Only a separate verified report for each duration can qualify the longer stages.

## Two-hour result and interrupted day

The local two-hour run of [b03192f](https://github.com/mirdadusi/velthrain/commit/b03192f47ae21cafe45026a4b9739a9db729b845) passed on 26 December 2026. A second invocation of the [independent report reader](../../tools/day-report.mjs) checked the original measurement and restart against the journal. Both the synthetic clients and disposable server ran on the M2 Pro over direct loopback WebSockets.

| Check | Observed |
|---|---|
| Measured interval | 10:29:08 through 12:29:08 UTC, 12 complete ten-minute intervals, 1,440 pulses |
| Simulation | 100% speed, ten scheduled sieges, 200 mages, no registration retries |
| Network | 14,396,200 deliveries, worst individual p95 105.5 ms, p99 110.5 ms, maximum gap 323.2 ms |
| Storage | 3,796 saves, no save failures, final save 10.9 ms, all 200 heroes and progress records matched |
| Timing | Six samples reported warnings across clock, tick budget and loop delay. No critical alerts or lost connections |
| Memory | Server resident peak 295 MiB. Hourly resident minima were 138.2 and 137.0 MiB. Heap minima were 23.5 and 24.7 MiB. Ten-minute lower heap estimates ranged from 28.6 to 32.9 MiB. This duration cannot establish long-term memory stability. |

The separate 24-hour attempt stopped at **15:21:24 UTC**. The Mac power log showed battery power at 15:21:17. The last pulse recorded 9,033 MiB free, 200 connected clients and 10,302 seconds of play. Seventeen complete intervals were available with a maximum gap of 530.4 ms. There was no final measurement or restore row. The [supervisor](../../tests/observe-realm.mjs) rejected this run. These intervals cannot count toward a later attempt.

On the next revision the supervisor records power and disk interruptions separately. The [full procedure](../design/day-observation.md) requires a fresh run on external power with the exact code under consideration. Keep the public cap at 200. No result here establishes performance on a remote encrypted connection.
