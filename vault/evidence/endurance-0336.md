---
type: note
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Two-hour trials · 0.33.6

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
