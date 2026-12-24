---
type: note
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Two hours with 200 players · 0.33.2

**Passed the local [DD-006](../requirements/DD-006-capacity.md) endurance check on 24 December 2026 UTC.** The development Mac ran a disposable realm and a separate generator over direct loopback WebSockets at [0515f6f](https://github.com/mirdadusi/velthrain/commit/0515f6f1ffa8ab6e3b106f1dace17672bd578dd5). The job began at 00:11:07. The realm admitted 200 players and refused player 201. Timed play began at 00:11:37.820 and lasted 7,200.01 seconds. Shutdown and reload finished by 02:11:38.

## Activity and delivery

All 720 ten-second windows passed, split evenly between distributed travel and crowds. Each window required at least 190 mages moving, 190 casting and 190 alive near their assigned destination. The respective minima were 200, 192 and 191. The realm reported all ten scheduled Blood Moon attacks and a successful defense on each distinct game day, five each at Rookhaven and Alderwick. Clients observed 12,992 Fireballs, 1,177 Frost Novas, 48 potion uses and zero deaths or revivals.

| Workload | Updates per player | Worst receiver p95 | Worst receiver p99 | Longest gap |
| --- | ---: | ---: | ---: | ---: |
| Distributed | 35,997 | 105.7 ms | 110.7 ms | 211.5 ms |
| Crowd | 35,991 | 105.5 ms | 110.0 ms | 535.6 ms |
| Overall | 71,988 | 105.6 ms | 110.3 ms | 535.6 ms |

The clock ran at 100% over 144,001 steps. All 200 received chat. The receivers recorded 14,397,600 updates, matching server attempts, with no skipped deliveries or unexpected disconnects. The server recorded 3,942 saves and zero failures. The separate shutdown checkpoint took 12.2 ms. All 200 original hero IDs matched on reload.

## Remaining pauses

The [monitor](../design/realm-ops.md) recorded no critical alerts across 1,440 samples. Individual windows raised clock, tick-budget and save-latency warnings. The longest server interval ended at 01:31:10.672 UTC, 4,772.852 seconds after the recorded start. Of 452.1 ms, 403.9 ms was inside the update, including 398.8 ms in a synchronous save. The longest client gap ended at 4,773.107 seconds on the generator's monotonic clock. Every receiver had a peak gap of at least 532.5 ms. The two clocks and aggregate peaks cannot establish the cause of each pause.

Server CPU averaged 26.5% of one core. Peak resident memory was 282 MiB and outgoing payload averaged 29.3 Mbit/s. Among 719 host readings timestamped during play at roughly ten-second intervals, median one-minute load was 19.78 (range 9.79–43.34) and median CPU idle was 53.7% (45.1–68.8%). These readings include other work on the Mac.

## Reproduce

Follow the [two-hour mixed procedure](../design/realm-endurance.md#running-a-private-trial-on-macos) at the linked revision. The generator and strict report both exited zero. Replaying the strict report on the original pair also returned zero. The [route](../../tests/realm-route.mjs) schedules defenders before each attack. [Departing during unexpected combat](realm-0332.md#reproducing-the-travel-problem) remains a separate case. Keep the public limit at 200. This local result leaves sustained hosted delivery, mobile rendering and higher populations unverified.
