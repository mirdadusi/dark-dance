---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Checkpoint and stall measurements · 0.33.1

On 23 December 2026 the development Mac ran the [roster fixture](../../tests/roster-scale.mjs) on local storage with Node 26.15.1. The previous [0.33.0 record](production-033.md) describes the initial problem. See [DD-075](../requirements/DD-075-progress.md) for what the server promises to players.

## Saturated roster

Each run created 2,048 accounts, 8,192 heroes, 221,184 drops and 200 active mages. Each measured 24 writes, then reopened the approximately 14.85 MB public save and compared balances, profiles, character slots, loot and market records. Each reward write still flushes the entire file before publication. The 50 ms interval is the budget for a complete simulation step, including work outside storage.

| Matched gameplay workload | Run 1 p95 | Run 2 p95 | Run 3 p95 | Median run p95 |
| --- | ---: | ---: | ---: | ---: |
| Re-encode every account | 38.4 ms | 36.8 ms | 48.0 ms | 38.4 ms |
| Reuse unchanged offline accounts | 37.2 ms | 24.3 ms | 25.1 ms | 25.1 ms |

Run `node tests/roster-scale.mjs --gameplay` followed by the same command with `--full`, three times. Both change live balances. The latter takes the full transaction path on the same revision. The median of run p95s fell 35%. The per-run maximum for the optimized path ranged from 25.9 to 37.9 ms. The separate first write after login still took 34.2–52.7 ms. Keep that cold cost visible. Restoring this extreme world still takes hundreds of milliseconds.

Run the fixture without options to also credit an offline account and a benched character in every iteration. Before the changes three runs of that workload measured 58.6, 40.6 and 40.2 ms p95. One later run measured 35.9 ms. This is a separate, more expensive workload with fewer repeats. The asynchronous version (`--assert-budget`) spent 4.7 ms p95 on capture and 41.2 ms p95 through publication.

[The equivalence tests](../../tests/roster-progress.test.js) compare every field except capture time to a fresh archive. Other checks force an offline sale to fail, retry it, switch slots, expire account restrictions, cancel stale background captures and restore through a deletion across the 256-account threshold. The [drop codec test](../../tests/drop-pages.test.js) changes a restored coordinate to verify that a stale compressed page is discarded.

## Local delivery

The [mixed workload](../design/realm-endurance.md) ran 200 moving and casting clients for 180 seconds in a separate loopback process. This run exercised the new stall monitor and report check on the development checkout during the change. It preceded the last drop-list improvements. With 200 accounts it stayed below the 256-account cache threshold. The stock cap rejected client 201.

All 200 heroes reloaded. The server observed 3,601 steps, 71 saves and 359,800 sends. It skipped zero deliveries. The final shutdown save succeeded in 9.1 ms. The worst receiver p95 was 105.1 ms and p99 was 109.9 ms. The 259 ms peak ended at 71.272 s. The strict report correctly refused to qualify this shorter capture as a two-hour trial.

The worst server interval ended at 71.226 s and lasted 164.5 ms. The monitor measured 87.5 ms outside the update, which includes normal timer wait, and 77.0 ms in the update, including a 73.6 ms synchronous save. The two peaks were close together. This does not account for every millisecond of client delay. The [operator dashboard](../design/realm-ops.md) keeps the largest recent stall visible after the current alert clears.

Keep admission at 200. No physical tablet or sustained 1,000-player result follows from these checks.

## Independent encrypted trial on inspaired.tech

With the public server idle, [the independent fixture](../capacity.md#run-the-generator-on-a-separate-machine) ran for 60 seconds with 200 seats on the target machine. The development Mac ran the generator. Separate loopback WebSockets, Caddy, SSH forwarding and a temporary directory kept test accounts off the live service. The test stopped at the existing ceiling and rejected client 201.

All 200 clients received chat, moved and cast in all six ten-second windows. There were no unexpected disconnects. The clock advanced at 99.9%. Each receiver obtained 599–601 updates. The pooled p95 gap was 171.9 ms, under the 200 ms threshold. The estimated outgoing payload was 30.9 Mbit/s. The reported peak server RSS was 216 MiB. The temporary server reloaded 200 accounts and its staging directory was removed.

This is a one-minute external trial through a single SSH transport. It measures pooled delivery. The local mixed test examines each receiver separately. A slow connection can be hidden in a pooled percentile. Neither trial qualifies a higher admission ceiling.

## Hosted checks on 23 December 2026 at 20:51 UTC

[The first 0.33.1 deployment](https://github.com/mirdadusi/velthrain/commit/18ee04339afd6c6a54025ce967ce4e1369e01e0c) passed 1,031 automated tests including 170 behavior examples. Eight browser checks covered reconnects, character selection, trading, diagnostics, local profiling, cache updates, mobile startup and tablet menus. The backup passed a restore rehearsal before and after deployment. The game, Relax menu and hosting checks passed. All 22 public HTML, script, style, manifest and worker files checked matched the local build.

A Czech touch browser with the Android 0.32.0 user agent and an active service worker updated from 0.33.0 (`DzOnCSGz`) to 0.33.1 (`CH5TLCTo`) on reopening online. With the 0.31.0 user agent, two solo entries preserved a migrated level 10 hero and a half-health wraith. The profile controls worked with diagnostic consent off. No report was sent. These checks cover browser behavior only.

## Investigating the startup pause

The first five-second sample after restart recorded a 462.3 ms interval with zero public players. It ended about 1.4 seconds after startup. The measured update and its synchronous saves took less than 0.1 ms. The dashboard cleared the current warning and kept the earlier peak visible. This timing suggested checking what the first moderation poll did between updates.

With a saved world, the previous [room manager](https://github.com/mirdadusi/velthrain/blob/18ee04339afd6c6a54025ce967ce4e1369e01e0c/src/rooms.js#L700) restored and indexed it synchronously about one second after launch. A local comparison used fresh Node processes and a loopback HTTP listener with no players. Each recorded two seconds after binding. For the saved case a separate process first wrote a synthetic world with one offline hero. Peak intervals are the largest differences between consecutive simulation starts, excluding the initial load.

| Local host, three starts each | Time to listening callback | Peak interval per run |
| --- | ---: | ---: |
| Previous order, empty directory | 2.2–2.6 ms | 52.3, 51.8, 52.0 ms |
| Previous order, one saved hero | 2.2–2.6 ms | 171.5, 172.6, 164.8 ms |
| Restore before clock, empty directory | 2.2–2.4 ms | 52.2, 52.4, 53.0 ms |
| Restore before clock, one saved hero | 95.5–102.8 ms | 52.4, 52.2, 52.4 ms |

This moves a real cost into startup. It does not measure large-roster startup time or identify every contributor to the hosted pause. [DD-076](../requirements/DD-076-realm-ops.md) also tests the failure path. The damaged-save example incorrectly reported ready before the fix. Tests cover a rejected bind, an already listening host, a restored character, and continued private play while a bad public save remains untouched.

## Hosted startup verification on 23 December 2026 at 20:59 UTC

[The startup change](https://github.com/mirdadusi/velthrain/commit/ec07a3011105f01c7745b6d9a7adbd06b5e253e2) passed 1,036 tests including 171 executable scenarios. Four browser checks repeated reconnect, roster, account recovery and trading. Deployment repeated the game tests and passed 21 Relax and 10 hosting checks. The deployed room manager matched the tested source byte for byte. All 22 public files checked still matched. The browser repeated the solo save and local profiling checks with the same web revision. The backup passed verification again.

The public realm was empty. The private dashboard showed readiness at launch and at five, ten and fifteen seconds. The first three windows recorded 99, 100 and 101 steps respectively. No warning or qualifying stall appeared. This is one idle restart. The 200-player encrypted trial above preceded the startup change. The stricter [two-hour check](../design/realm-endurance.md) requires its own completed run and successful character reload. Physical Redmi Pad SE verification remains open.
