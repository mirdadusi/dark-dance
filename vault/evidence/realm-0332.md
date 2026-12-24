---
type: note
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Crowded cities and the Blood Moon · 0.33.2

## What the two-hour run established

The first full run **failed the activity requirement** in [DD-006](../requirements/DD-006-capacity.md). It ran [0.33.1](https://github.com/mirdadusi/velthrain/commit/a1377714e43cca99da959b3f60c3cfeb9b78c020) on 23 December 2026 UTC. The development Mac ran both processes on Node 26.15.1. A disposable public realm admitted 200 players over direct loopback WebSockets and rejected player 201. Registration, final save and reopening were outside the timed interval. The test did not use the hosted game.

| Two-hour measure | Observed |
| --- | ---: |
| Simulation steps and clock speed | 144,000 at 100% |
| Updates per player | 71,981 |
| Delivery attempts and skipped deliveries | 14,396,200 and 0 |
| Unexpected disconnects | 0 |
| Worst receiver p95 and p99 | 109.7 ms and 117.1 ms |
| Longest receiver gap | 345.3 ms |
| Server CPU, as a fraction of one core | 32.2% |
| Peak server resident memory | 341 MiB |
| Outgoing game payload | 27.3 Mbit/s |
| Measured saves and failures | 3,160 and 0 |
| Final checkpoint and matching heroes on reload | Succeeded, 200 of 200 |
| Ten-second windows passing every activity target | 715 of 720 |

Each window required at least 190 mages moving, 190 casting and 190 alive near their assigned destination. All movement checks and all 360 crowded windows passed. Five distributed windows missed the position target and three of those missed the casting target. The following counts are measured per window. They cannot be added to count unique players.

| Start in seconds | Cast | In place | Dead | In combat | Waiting for travel |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 420 | 200 | 141 | 21 | 22 | 16 |
| 1,860 | 198 | 148 | 8 | 39 | 5 |
| 3,300 | 145 | 73 | 0 | 108 | 19 |
| 4,740 | 139 | 81 | 2 | 116 | 1 |
| 6,180 | 165 | 74 | 0 | 102 | 24 |

All five misses were 1,440 seconds apart. Of 483 missed positions, 387 were in combat, 31 dead and 65 waiting for travel. None were too far from a waystone. In the next interval after each miss, 194 to 200 mages were in place. The complete run observed 710 deaths and 710 revivals. Averages conceal the recurring problem.

The server warned about clock speed, late steps, saves and event-loop delay in individual windows. The longest server interval ended at 7,130.022 seconds. It included 290.1 ms inside the update and no synchronous save. The longest client gap ended at 6,154.931 seconds. Neither peak coincided with the five misses. The [faster nearby-player selection](nearby-0332.md) addresses routine work. These measurements do not identify the cause of the rare long update.

## Reproducing the travel problem

The [world calendar](../../src/core/almanac.js) starts at 06:45 and advances an hour every 30 seconds. At 21:00 [the raid](../../src/world/vigil.js) targets Rookhaven on odd days and Alderwick on even days. Rookhaven is attacked at world second 427.5 and every 1,440 seconds after that. The old recording contains no raid marker or starting world time. The timing matches a siege during the final seconds of the Rookhaven crowd phase, but the recording alone cannot prove the cause.

A [fixed-step replay](../../tests/realm-siege.test.js) started at world second 411 with the crowd due to disperse twenty seconds later. The Rookhaven attack began about 16.4 seconds into the replay. At the next position sample 77 mages had reached their destination, 121 were in combat, and two were waiting for travel. Only 162 cast in the ten-second departure window. Keep this regression case. The real game must continue to prevent fast travel during combat.

## Rehearsals

Use the [local commands](../capacity.md#reproduce-the-blood-moon-checks) and the [measurement rules](../design/realm-endurance.md). The revised journey places the crowd at the threatened town before the attack and measures the entire fight and departure. This changes the workload. It cannot retroactively qualify the earlier run or certify travel at arbitrary times. The public combat rules are unchanged.

Two preliminary 120-second rehearsals used Arc Bolt alone with the revised schedule. Rookhaven failed with 189 arrivals in the 40–50 second window. Three mages were in combat and eight were waiting for travel. There were 87 observed deaths and 87 revivals. Alderwick passed all windows, but the recording showed no city victory. These were local tests with development work in progress. Both reloaded all 200 heroes.

The repeat rehearsals used the same route, admission limit and thresholds. During a live attack only, the clients could substitute Fireball or Frost Nova at the normal cast cadence and use potions. No player received extra items, mana, immunity or access to privileged commands. Both town defenses succeeded. All twelve windows in each rehearsal passed. All 200 heroes reloaded in each case with zero unexpected disconnections, skipped deliveries or failed saves. Both runs measured 100% simulation speed.

| 200 players over 120 seconds | Rookhaven | Alderwick |
| --- | ---: | ---: |
| Minimum moved / cast / positioned per window | 200 / 200 / 200 | 200 / 200 / 193 |
| Fireball / Frost Nova events | 1,200 / 100 | 1,723 / 150 |
| Potion events | 15 | 4 |
| Observed deaths | 0 | 0 |
| Worst receiver p95 / p99 | 107.8 / 116.7 ms | 108.0 / 134.7 ms |
| Longest receiver gap | 182.8 ms | 618.2 ms |
| Fewest messages per player | 1,199 | 1,193 |

These are individual measurements during development. The second rehearsal included the new [phase timings](../design/realm-ops.md). It raised save, tick and event-loop warnings. A receiver gap of 618.2 ms would be noticeable in play, even though it passed the existing one-second interruption limit. At 111.736 seconds the longest server interval ended after 451.5 ms. It spent 101.1 ms outside the update and 350.4 ms inside. Input and simulation occupied 330.8 ms across two steps. The callback included no broadcast or synchronous checkpoint. The largest synchronous save elsewhere took 266.4 ms.

The receiver peak ended at 111.764 seconds. The close timing warrants profiling simulation and host scheduling together. Phase timings measure elapsed time and can include pauses when the operating system runs another process. A subsequent Mac load check showed substantial background activity. The measurement cannot distinguish CPU work, garbage collection and scheduling delay. Preserve this result and repeat on a quiet machine. Neither short check qualifies a new population ceiling.

## Independent delivery on 24 December 2026 UTC

The latest server code with both timing fields ran on an isolated copy on the two-core inspaired.tech host. Node 22.23.2 and Caddy 2.11.4 served encrypted WebSockets through one SSH connection to the Mac. All listeners were local to their machines. The [independent procedure](../capacity.md#run-the-generator-on-a-separate-machine) used a fresh temporary directory. The regular realm was empty. The fixture refused player 201 and removed its temporary files on exit.

The one-minute distributed run passed. All 200 received chat, moved and cast in all six windows. No unexpected disconnects occurred. Each received 590–592 updates. The clock advanced at 100.2% and the pooled p95 gap was 132.5 ms. The host averaged 51.6% of one core with 218 MiB peak resident memory. Outgoing game payload was 31.6 Mbit/s. The generator sampled at 28.9 Hz and sent 5.8 inputs per player per second. The fixture reopened 200 accounts.

This tests a separate path from the mixed workload. It uses a pooled percentile and a short distributed journey. It cannot establish individual delivery during a siege, mobile rendering performance, 1,000-player capacity or a two-hour pass. The public cap stays at 200.

## Hosted verification on 24 December 2026 at 00:10 UTC

[Release source](https://github.com/mirdadusi/velthrain/commit/2dbe45a225ada68212a40dd4582e30e0d45cc2f4) passed 1,049 automated tests including 173 behavior examples. The nine browser checks covered reconnects, character selection, trades, caching, mobile startup, diagnostics, profiling, tablet menus and the response to casting. Deployment repeated the game tests and passed 21 Relax and 10 hosting checks. The verified backup reopened before and after deployment. The four changed server modules matched the source checksums. The private dashboard showed readiness and no warnings in the first five-second sample.

The desktop browser simulated touch. In the tablet menu test, the next frame followed a tap in 13–19 ms across eight samples. For casts, the local pose appeared before server confirmation on all thirty taps. Each row measures ten taps under one latency setting. Times are milliseconds.

| Added round-trip delay | Median local pose | Slowest local pose | Median confirmation | Slowest confirmation |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 17.5 | 18.7 | 52.6 | 72.7 |
| 80 | 17.0 | 20.2 | 129.0 | 139.4 |
| 150 | 16.8 | 18.3 | 209.2 | 222.0 |

The hosted game serves 0.33.2 (`CCR0Q1cN`). All 22 public files checked matched the local build. A persistent Czech tablet browser profile using the Android 0.32.0 user agent picked up the new version from 0.33.1 (`CH5TLCTo`) after closing and reopening. The 0.31.0 user agent restored a legacy level 10 solo save and a half-health wraith across two entries. Diagnostic consent remained off. No report was sent. Physical verification on the Redmi Pad SE remains open.
