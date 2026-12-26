---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Which part of an update took the time?

## Context

The [first Alderwick trial](../evidence/networking-0350.md#200-connected-clients-on-loopback) had an 893.2 ms delivery gap. The slowest server callback included 475.8 ms in simulation, and a delayed progress flush finished nearby. The earlier capture contains no direct evidence about which game operation took that time. A later fast run cannot explain the earlier spike.

## Decision

Enable the [collector](../../tests/simulation-trace.js) only with `--trace-simulation` on a local [capacity rehearsal](../../tests/realm-capacity.mjs) using `--soak`. Keep it out of the public host, independent generator, monitor file, saves, WebSocket messages and browser. The ordinary [game step](../../src/core/sim.js) accepts an optional marker callback. Markers use fixed names, take no game objects and sit outside actor loops. Without a collector they perform no clock reads.

The [host](../../src/rooms.js) supplies the existing monotonic start timestamp for each room. Accumulate elapsed time for every batch and room within the current callback. Count each call to the authoritative step once. One 50 ms call performs two physics slices to bound projectile travel. Waiting on a save, running the next room's checkpoint or broadcasting a result falls outside those timings.

| Field | Includes |
|---|---|
| `inputsMs` | Read queued commands and check duel, trade and travel restrictions |
| `worldMs` | Prepare the active mage list, advance the clock and scheduled world events |
| `playersMs` | Index targets, move mages, apply actions and cast spells |
| `dropsMs` | Award nearby personal drops |
| `enemiesMs` | Select exposed mages, build the local search index and update enemy AI |
| `projectilesMs` | Prepare contact indexes, advance shots and resolve collisions |
| `encountersMs` | Remove defeated enemies and update rifts, expeditions and clan wars |
| `eventsMs` | Finish the step and combine its events with earlier steps |
| `otherMs` | Remaining measured simulation time outside the markers |

Use the [existing stall history](../../src/server/realm-ops.js) to keep the phase totals for the **same callback** as each qualifying gap. A server gap includes time between callbacks as well as work in the update. A callback with no simulated step has no phase breakdown. An isolated run also retains one independent record of the largest simulation duration. The active accumulator, one overall maximum and at most 60 five-second stall entries bound memory regardless of run length. Reset after admission to discard authentication and warm-up. Never record an account, room, action, packet or identifier.

## Reproduce locally

Run from the repository root with a fresh result filename. Keep the two JSON lines together. Inspect the report even if the run misses a target.

```sh
VELTHRAIN_REALM_SIZE=200 node tests/realm-capacity.mjs 200 120 30 --play --soak --mixed --siege=alderwick --trace-simulation >test-results/trace-alderwick.jsonl
node tools/capacity-report.mjs --soak test-results/trace-alderwick.jsonl
```

In the first JSON line compare `delivery` and the phase of play with `serverHealth.worstStall`. Subtract `Date.parse(startedAt)` from the peak's `at` to estimate the ending offset in milliseconds. Use `worstStall.phases` to interpret that callback's `simulationMs`. The timing of `slowestSimulation` may differ and remains useful when there is no reportable stall. Compare `slowestProgress` independently. An asynchronous flush can overlap a simulation.

Durations use elapsed time and include any scheduler suspension or garbage collection between measurements. Round only when reporting, to tenths of a millisecond. Displayed totals can differ slightly from the sum of rounded parts. Repeat without tracing to compare against normal timing. Use the [capacity requirements](../requirements/DD-006-capacity.md) for admission decisions.

## Verification

The [DD-076 example](../requirements/DD-076-realm-ops.md) failed before the phase measurements existed. Its synthetic two-step fight spends 148 ms on enemies. A later 294 ms callback gap has only 3 ms in input processing. The test checks both records separately. [Focused checks](../../tests/simulation-trace.test.js) compare exact gameplay with and without tracing, verify the timing boundary and confirm the default snapshot stays unchanged.

A ten-second loopback smoke test on 26 December 2026 accepted three clients, refused a fourth and restored all three with matching progress. The traced peak was 2.9 ms. This checks integration only. See the [capacity procedure](../capacity.md#local-endurance) for performance testing.
