---
type: note
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Two-hour trials · 0.33.6

**Passed the isolated 200-player test on the [third run](#third-run-passed-all-720-intervals).** The first two runs completed the full two hours and restored all characters. Both failed travel activity. These are three distinct results.

| Run | Passing ten-second intervals | Worst gap | Failed saves | Matching complete characters | Verdict |
| --- | ---: | ---: | ---: | ---: | --- |
| [First](#first-run-failed-the-activity-requirement) | 717 / 720 | 127.5 ms | 0 | 200 / 200 | Failed |
| [Second](#second-run-failed-two-arrival-checks) | 718 / 720 | 121.5 ms | 0 | 200 / 200 | Failed |
| [Third](#third-run-passed-all-720-intervals) | 720 / 720 | 123.8 ms | 0 | 200 / 200 | Passed |

Test the [DD-006 requirements](../requirements/DD-006-capacity.md) using the [manual workflow](../../.github/workflows/endurance.yml). Run the game and 200 simulated mages on one standard GitHub-hosted Ubuntu runner, with disposable accounts and loopback WebSockets. Refuse player 201. Alternate dispersed travel with crowded towns. Every ten seconds at least 190 distinct players must move, at least 190 must cast and at least 190 must be near their assigned destination at the five-second observation. Preserve every interval, including departure and combat. Reopen the world and compare each saved character against the expected progress under its account.

The [previous release](endurance-0335.md) passed its own run. This version adds the [server memory series](../design/realm-ops.md#read-the-endurance-memory-series). The [delayed file](public-0336.md), [trade and sale](economy-0336.md) and [rollback and reconnect](recovery-0336.md) tests are separate from continuous play. No host capacity increase, paid runner, persistent cache, artifact upload or live deployment is part of this test.

## First run failed the activity requirement

[Job 159585202893](https://github.com/mirdadusi/velthrain/actions/runs/51629551611/job/159585202893) on [cabf8ba](https://github.com/mirdadusi/velthrain/commit/cabf8bacbaa819e1157b21d97c0c40d36f951296) measured 16:58:06–18:58:06 UTC on 24 December 2026. Both generator and strict reporter failed after 7,200 seconds. There were ten scheduled attacks and 717 successful intervals out of 720. Three consecutive intervals during the Alderwick rally missed the same requirement.

| Seconds | Moving | Casting | At destination | In combat at Sanctuary |
| --- | ---: | ---: | ---: | ---: |
| 4,830–4,840 | 200 | 192 | 189 | 11 |
| 4,840–4,850 | 200 | 189 | 189 | 11 |
| 4,850–4,860 | 200 | 189 | 189 | 11 |

All 33 missing observations concerned combat. No missing mage was dead, outside all waystones or waiting for an eligible journey. The counts do not identify individual players or enemies. They cannot prove that the same eleven mages were caught three times.

| Workload | Worst player p95 | Worst player p99 | Longest gap |
| --- | ---: | ---: | ---: |
| All | 103.5 ms | 107.6 ms | 127.5 ms |
| Dispersed | 103.5 ms | 107.3 ms | 127.5 ms |
| Crowd | 103.6 ms | 107.9 ms | 120.7 ms |

Each player received 72,000 updates. The simulation recorded 144,001 steps at 100% speed and the server recorded 14,400,200 delivery attempts, zero skips and no unexpected disconnects. The 3,862 saves included 1,812 progress writes. The longest progress write took 20.2 ms. No second write, failed save, warning or critical alert occurred. The final save succeeded and 200 identities and 200 complete account-bound progress records matched after reopening.

### First run memory

The 1,440 observations cover the server process only. Read each cell as p10, median and maximum in MiB. The last row gives the estimated hourly change in p10 and median during the second hour. External memory includes array buffers.

| Minutes | Samples | RSS | Used heap | Allocated heap | External | Array buffers |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0–10 | 119 | 243.4 / 296.8 / 305.3 | 40.1 / 67.2 / 107 | 167.2 / 176.2 / 209.4 | 5.2 / 8.5 / 18.3 | 1.3 / 4.6 / 14.4 |
| 10–20 | 120 | 301.9 / 303.2 / 313.2 | 40.7 / 65 / 113.8 | 163.6 / 173 / 210 | 5.3 / 8.3 / 18.6 | 1.3 / 4.4 / 14.7 |
| 20–30 | 120 | 313 / 316.1 / 320.9 | 36.4 / 62.9 / 115.7 | 164.4 / 174.5 / 205.9 | 4.8 / 7.6 / 16.8 | 0.9 / 3.7 / 12.9 |
| 30–40 | 120 | 322.1 / 324.9 / 328.1 | 39.7 / 63.4 / 125.2 | 167.3 / 174.7 / 208.3 | 5 / 7.8 / 17.6 | 1.1 / 3.8 / 13.6 |
| 40–50 | 120 | 323.3 / 324.9 / 327.4 | 38.8 / 69.4 / 115.7 | 166.7 / 175.7 / 197.6 | 5.4 / 8.4 / 14.9 | 1.4 / 4.5 / 11 |
| 50–60 | 120 | 323.8 / 325.1 / 329 | 43.3 / 64.9 / 124.8 | 163.3 / 172.7 / 214.5 | 5 / 7.9 / 18.9 | 1.1 / 3.9 / 15 |
| 60–70 | 120 | 324.1 / 325.7 / 329.1 | 43.5 / 63 / 118.4 | 166.2 / 173.2 / 202 | 4.8 / 7.6 / 16.4 | 0.8 / 3.7 / 12.4 |
| 70–80 | 120 | 324.6 / 326.2 / 335.5 | 40.8 / 67 / 114.5 | 164.7 / 175.8 / 211.4 | 5.4 / 8.8 / 19.5 | 1.5 / 4.9 / 15.5 |
| 80–90 | 120 | 328.7 / 331.5 / 337.3 | 42.7 / 67.7 / 125.2 | 166.3 / 176.1 / 216.3 | 5 / 8.4 / 19.4 | 1 / 4.5 / 15.5 |
| 90–100 | 120 | 330.3 / 332.4 / 336.4 | 39.9 / 69.7 / 131.4 | 164.7 / 174.5 / 213.3 | 5.1 / 8.2 / 18.3 | 1.1 / 4.2 / 14.3 |
| 100–110 | 120 | 330.7 / 332.2 / 336.1 | 43.9 / 67.3 / 133.6 | 167.2 / 178.6 / 214.7 | 5.5 / 8.8 / 18.6 | 1.5 / 4.8 / 14.6 |
| 110–120 | 121 | 330.5 / 332.3 / 336.3 | 44 / 71.2 / 118.7 | 167.1 / 177.2 / 214.6 | 5.3 / 8.8 / 18.9 | 1.3 / 4.8 / 15 |
| Hour two | MiB/h | 8.8 / 7.9 | 0.6 / 7 | 1.5 / 4.8 | 0.6 / 1.2 | 0.6 / 0.9 |

RSS rose from 155 to 334 MiB across the endpoints. Its median stayed between 332.2 and 332.4 MiB during the final 30 minutes. The second-hour lower estimates still rose slightly for used heap and buffers. Review those trends with the [separate session retention experiment](recovery-0336.md). Two hours cannot exclude a slower leak.

## Reproducing the missed arrivals

A [deterministic test](../../tests/realm-siege.test.js) placed 17 level-four mages near two wraiths in Sanctuary. After stopping fire, all 17 were still short of the destination at 5, 15 and 25 seconds. Even the [immediate retry after combat](https://github.com/mirdadusi/velthrain/commit/726c9a1e803ed57ef60e32858f7ad03774b23b4d) could not help while hits kept renewing combat.

The [simulated clients](../../tests/realm-route.mjs) now read nearby attack warnings and request a jump as they withdraw. They take a [wider path](../../tools/realm-endurance.mjs) during that danger period, within the same five-metre waystone radius. The server still decides whether each jump and journey succeeds. The test checks arrival at all three times. A separate late siege still demonstrates a failed departure. No change to the game, opponents, clock, destinations, sampling, activity targets or strict reporter was needed after the first run.

The packed server broadcast replay used real serialized frames and the normal input filter. With 74 jump requests, one mage was short at five seconds and all had arrived at 15 and 25 seconds. Requests do not imply successful jumps. The server still enforces the cooldown.

In a separate 120-second rehearsal, a gameplay file stalled for 4,379 ms during the Alderwick siege. The server completed 77 other flushes including the identical copy. Worst receiver p95 was 107.6 ms and the longest gap was 188.9 ms. All 200 arrived and cast in all 12 windows. All 200 complete records matched after restart. This rehearsal needed no jump requests. Only the forced encounter reproduced sustained attacks reliably.

## Second run failed two arrival checks

[Job 159653234068](https://github.com/mirdadusi/velthrain/actions/runs/51649966821/job/159653234068) on [e95c7e6](https://github.com/mirdadusi/velthrain/commit/e95c7e6ebdffed3d77703e1279084f6347ee807e) measured 19:09:22–21:09:22 UTC on 24 December 2026. All 720 intervals met the movement and casting requirements. Only 718 met the arrival requirement. Both generator and reporter failed. All ten scheduled attacks appeared. No death, revival, failed save or unexpected disconnect occurred. The rejected 201st client stayed out.

| Seconds | Moving | Casting | At destination | In combat | Waiting for travel |
| --- | ---: | ---: | ---: | --- | ---: |
| 2,580–2,590 | 200 | 200 | 173 | 22 at Alderwick | 5 |
| 4,320–4,330 | 200 | 200 | 184 | 15 at Rookhaven | 1 |

Alderwick was still under siege in the first interval. It was defended during the interval. The second interval showed no active siege. The earlier Sanctuary miss did not recur. Observations identify the current lock but cannot attribute it to incoming or outgoing damage.

| Workload | Worst player p95 | Worst player p99 | Longest gap |
| --- | ---: | ---: | ---: |
| All | 102.1 ms | 105.0 ms | 121.5 ms |
| Dispersed | 102.1 ms | 104.5 ms | 121.5 ms |
| Crowd | 102.1 ms | 105.3 ms | 115.1 ms |

The clock held 100% over 144,000 steps. All 200 received 72,000 updates each, with zero skipped deliveries. The 3,694 saves included 1,620 progress writes with a maximum of 18.6 ms. There were no second writes, critical alerts or warnings. The final save succeeded and 200 identities and 200 complete character records matched. GitHub reported no artifacts for either run and zero bytes in active caches.

### Second run memory

The same 1,440 observations and units apply. Endpoints were 164 and 331 MiB RSS.

| Minutes | Samples | RSS | Used heap | Allocated heap | External | Array buffers |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0–10 | 119 | 258.9 / 281.5 / 304.5 | 41 / 61.9 / 119.3 | 161 / 169 / 206.7 | 5 / 7.6 / 17.6 | 1.1 / 3.6 / 13.7 |
| 10–20 | 120 | 303.5 / 305.1 / 309.3 | 39.2 / 57.9 / 105.2 | 164 / 170.2 / 210.9 | 4.7 / 7.3 / 18.4 | 0.8 / 3.4 / 14.4 |
| 20–30 | 120 | 308.3 / 311.3 / 316.2 | 38.4 / 61.3 / 98 | 162.7 / 168.3 / 190 | 5 / 7.2 / 12.9 | 1 / 3.2 / 8.9 |
| 30–40 | 120 | 316.1 / 318.7 / 322.9 | 37.9 / 67.9 / 119.6 | 162.2 / 170.2 / 212.6 | 4.8 / 7.5 / 18.9 | 0.9 / 3.6 / 15 |
| 40–50 | 120 | 320.5 / 321.4 / 324.9 | 36.2 / 61.6 / 114.3 | 166.6 / 172 / 196.1 | 5.1 / 7.5 / 15 | 1.2 / 3.6 / 11.1 |
| 50–60 | 120 | 320.9 / 323.2 / 326.9 | 41.3 / 62.4 / 103.8 | 165.5 / 170 / 188.8 | 5 / 7.4 / 13 | 1.1 / 3.4 / 9.1 |
| 60–70 | 120 | 323.8 / 324.8 / 329.3 | 39.7 / 64.7 / 95.4 | 162.6 / 170.7 / 187.7 | 4.9 / 7.2 / 13.8 | 1 / 3.2 / 9.9 |
| 70–80 | 120 | 323.4 / 324.9 / 327.8 | 39.3 / 64.3 / 110.7 | 163.7 / 171.3 / 201.5 | 4.8 / 7.5 / 16.1 | 0.9 / 3.6 / 12.2 |
| 80–90 | 120 | 324.2 / 325.5 / 330.5 | 37.5 / 64.8 / 127.7 | 165 / 171.6 / 216.4 | 4.8 / 7.5 / 19.7 | 0.8 / 3.5 / 15.8 |
| 90–100 | 120 | 325.2 / 326.5 / 331 | 39.4 / 62.5 / 98.9 | 163.8 / 170.4 / 198.5 | 4.9 / 7.6 / 15.1 | 0.9 / 3.6 / 11.1 |
| 100–110 | 120 | 324.4 / 325.8 / 329.2 | 38.8 / 65.3 / 104.3 | 164 / 170.2 / 190.8 | 5 / 7.7 / 13.2 | 1 / 3.8 / 9.3 |
| 110–120 | 121 | 325.2 / 328.3 / 338.5 | 41.1 / 66 / 127 | 165.1 / 174.1 / 211.9 | 4.9 / 7.8 / 19.9 | 0.9 / 3.8 / 16 |
| Hour two | MiB/h | 2 / 3.6 | 0.3 / 1.6 | 2.1 / 1.8 | 0.1 / 0.6 | 0 / 0.6 |

Median RSS rose more slowly in hour two than in the first trial. The used-heap p10 growth estimate was 0.3 MiB/h and the buffer p10 estimate was flat. Neither observation establishes a long-term memory bound. Keep the 24-hour check on the [roadmap](../roadmap.md).

## Projectiles in flight at departure

The [simulation](../../src/core/sim.js) starts a five-second combat lock when an attack hits. A mage who saw no combat on the last frame could still fire just before leaving. A hit after the departure boundary can keep travel locked past the arrival check. A [regression test](../../tests/realm-siege.test.js) put a stationary target near Rookhaven half a second before departure. Only 33 of 48 reached the destination on time under the previous strategy. With a two-second margin for projectiles, all 48 arrived. This verifies one mechanism that can explain a miss. It cannot reconstruct the exact enemies from an anonymous run.

The [revised schedule](../design/realm-endurance.md#what-changes-during-the-run) moves the 60 nominal cast slots into the first 28 seconds for mages changing destinations. Those staying behind defend for the full phase. Each mage still uses the server's normal movement, cooldown, damage and travel rules. No deadline, route, admission limit or pass threshold changed. Real requests depend on travel, combat and timer drift. The first run sent 2,795,404 requests and the second sent 2,798,727. Subsequent runs also count each caster’s own received cast events. The change in timing prevents a direct comparison of server speed.

A 120-second rehearsal in Alderwick recorded 43,438 spell requests and 43,399 received cast events. All 200 mages arrived and cast in all 12 intervals. All received 1,200 updates each. The worst receiver p95 was 107.3 ms and the longest gap was 125.4 ms. All 200 characters matched after restart.

## Third run passed all 720 intervals

[Job 159714500029](https://github.com/mirdadusi/velthrain/actions/runs/51668421109/job/159714500029) ran [092fd25](https://github.com/mirdadusi/velthrain/commit/092fd2558364a9507fa8be1314bf50e1c6b852aa) with Node 24.24.0 on a standard public Ubuntu runner. Measured play lasted 7,200 seconds from 21:17:09 to 23:17:09 UTC on 24 December 2026. Both the generator and the strict reporter passed. [DD-006](../requirements/DD-006-capacity.md) therefore passes for this isolated 200-player workload.

All 720 ten-second intervals met the separate movement, casting and arrival minimums. All ten scheduled sieges appeared, alternating Rookhaven and Alderwick. The 201st player was refused. There were 2,822,140 cast requests, 2,822,070 observed casts by their owners, 43,737 travel requests after setup, no jump requests, no deaths and no revivals. This run exercised ordinary journeys and did not verify evasive jumps under repeated strikes. Keep the separate combat regression above. The total request volume exceeded both earlier attempts. The altered timing and different encounters prevent a claim that the server got faster.

| Workload | Worst player p95 | Worst player p99 | Longest gap |
| --- | ---: | ---: | ---: |
| All | 104.2 ms | 108.1 ms | 123.8 ms |
| Dispersed | 104.2 ms | 108.2 ms | 123.0 ms |
| Crowd | 104.1 ms | 108.0 ms | 123.8 ms |

All 200 clients received 72,000 updates each. The server recorded 14,400,200 delivery attempts, including the boundary frame. There were no skipped deliveries or unexpected disconnects. The clock held 100% over 144,001 steps. The application payload averaged 29.7 Mbit/s over loopback. This excludes the cost of a real encrypted Internet path.

The server recorded 3,628 saves, including 1,542 progress writes. The longest progress write took 19.2 ms. There were no second writes, failed saves, critical alerts or warnings. The final save succeeded. All 200 original identities and all 200 complete records matched after the host reopened its private world. Deliberate slow storage belongs in the [separate experiment](public-0336.md).

### Third run memory

Again there were 1,440 observations. Resident memory rose from 170 to 326 MiB across the endpoints.

| Minutes | Samples | RSS | Used heap | Allocated heap | External | Array buffers |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0–10 | 119 | 293.8 / 297.6 / 310.5 | 40.8 / 76.1 / 129.8 | 160.7 / 184.7 / 218.7 | 4.8 / 7.4 / 12.1 | 0.9 / 3.5 / 8.2 |
| 10–20 | 120 | 303 / 304.7 / 308.2 | 43 / 75.1 / 133.3 | 167.1 / 185.8 / 220 | 4.9 / 7.7 / 11.9 | 1 / 3.8 / 8 |
| 20–30 | 120 | 306.7 / 308 / 310.6 | 45.3 / 79.3 / 132.8 | 167.5 / 181.9 / 219.3 | 5.1 / 7.5 / 12.2 | 1.1 / 3.6 / 8.3 |
| 30–40 | 120 | 312.7 / 314.2 / 320.3 | 41.8 / 79 / 130.4 | 167.6 / 183 / 218.7 | 4.8 / 7.8 / 12.5 | 0.9 / 3.9 / 8.6 |
| 40–50 | 120 | 315.4 / 323.9 / 327.3 | 40.4 / 79 / 136.7 | 168.7 / 184.8 / 222.1 | 4.8 / 7.9 / 11.9 | 0.9 / 4 / 8 |
| 50–60 | 120 | 323.7 / 325 / 328 | 50 / 76.9 / 137.8 | 165.7 / 182.7 / 219.9 | 4.9 / 7.7 / 12.4 | 1 / 3.8 / 8.5 |
| 60–70 | 120 | 324.2 / 325.5 / 329.1 | 43.3 / 83.3 / 134.8 | 171.8 / 188.4 / 221 | 5.2 / 8 / 12.4 | 1.3 / 4.1 / 8.5 |
| 70–80 | 120 | 324.2 / 325.8 / 330.6 | 42.4 / 81.2 / 132.5 | 168.5 / 182.8 / 223.3 | 5 / 7.7 / 13.8 | 1.1 / 3.8 / 9.8 |
| 80–90 | 120 | 324.4 / 326 / 328.8 | 45.1 / 76.9 / 133.7 | 169.3 / 183.3 / 220.7 | 5.1 / 7.5 / 12 | 1.2 / 3.6 / 8.1 |
| 90–100 | 120 | 325 / 326.3 / 333.2 | 45.2 / 75.3 / 129 | 164 / 185.5 / 221.7 | 4.8 / 7.7 / 13.7 | 0.9 / 3.7 / 9.7 |
| 100–110 | 120 | 325 / 326.6 / 331.1 | 54.4 / 81.5 / 131.6 | 167.8 / 185.5 / 221.2 | 4.9 / 7.7 / 12.2 | 1 / 3.8 / 8.3 |
| 110–120 | 121 | 325.4 / 326.9 / 332.3 | 47.7 / 82.1 / 137.7 | 168.9 / 186 / 223.1 | 4.9 / 8 / 13.1 | 1 / 4.1 / 9.1 |
| Hour two | MiB/h | 1.6 / 1.7 | 7.5 / -1.4 | -3.5 / 3 | -0.4 / 0 | -0.4 / 0 |

In hour two the resident median rose from 325.5 to 326.9 MiB. The estimated lower-decile used heap rose by 7.5 MiB/h while the median declined by 1.4 MiB/h. The ten-minute lower decile peaked at 54.4 MiB and fell to 47.7 MiB. Buffer and external medians had no estimated growth. This mixed signal and the [reconnect experiment](recovery-0336.md) support watching heap use in a longer run. They cannot rule out a slow leak.

## Release decision

Proceed to the [0.34 profiling work](../roadmap.md#034--rendering-and-mobile-performance) with these baselines. Keep admission at 200. No change to the server or game client was made between the three attempts. The passing run qualifies the revised mixed load on a single machine. It cannot certify 1,000 players, the live host, an Internet route or frame rates on a tablet.

All three jobs used the guarded public workflow and standard runners under [GitHub's Actions billing rules](https://docs.github.com/en/billing/concepts/product-billing/github-actions). GitHub reported zero artifacts for each job and zero active cache bytes at the final check. No paid service, private runner or budget change was used. The included compute, traffic and storage allowance for a fresh hosted trial remains unverified. No load or deployment was sent to inspaired.tech.
