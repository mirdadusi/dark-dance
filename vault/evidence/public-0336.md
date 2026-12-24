---
type: note
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# A slow file in a 200-player Vale · 0.33.6

On 24 December 2026 UTC, on the development Mac, a disposable server and generator used direct loopback WebSockets. The [preload](../../tests/delayed-file.mjs) delayed the first gameplay file by 4,374 ms before its real flush. The delay occurred inside the timed interval. No real accounts or public service were involved. The previous [0.33.5 replay](isolation-0335.md#controlled-replay) concerned a different party.

## Reproduction

Run in Bash with existing dependencies on an idle development machine. Keep only the test records you need in the ignored results directory.

```bash
set -eu
ulimit -n 4096
export VELTHRAIN_REALM_SIZE=200
mkdir -p test-results
out=$(mktemp -d test-results/delayed.XXXXXXXX)
node --import ./tests/delayed-file.mjs tests/realm-capacity.mjs 200 60 30 --play --soak \
  > "$out/trial.jsonl" 2> "$out/driver.log"
grep 'Delayed file released' "$out/driver.log"
node tools/capacity-report.mjs --soak "$out/trial.jsonl"
```

The test fails if the injected wait is missing, unfinished or lacks a successful real flush of an identical copy. The normal two-hour workflow runs without this preload.

## First measurement

The 60-second distributed test passed all six activity intervals. Player 201 was refused. One held file finished after 4,381 ms. The same bytes were flushed independently while it waited. The longest logical gameplay checkpoint took 84.8 ms. All 200 clients received 599 updates. Their worst individual p95 was 106.5 ms and p99 was 111.7 ms. The peak update gap was 194.9 ms. The world clock ran at 99.9%. No disconnections, skips, save failures or alerts occurred. All 200 original hero IDs and full persisted character records matched after the separate shutdown checkpoint.

## Failure boundaries

[DD-075](../requirements/DD-075-progress.md) first failed its two new executable examples because the simulation had no way to advance while saving. A [real file test](../../tests/public-persistence.test.js) also failed waiting for the second file. It now exercises either completion order, two full-disk errors, a retry, an overlapping reward and a newer generation. The [implementation](../design/progress-commit.md#public-simulation-and-a-delayed-file) bounds both simulation steps and pending files. During an outstanding slow copy, subsequent commits use one writer. A storage-wide stall, a synchronous account or trade write or a blocked host can still pause the Vale.

The [economy exercise](economy-0336.md) covers interrupted transfers and offline escrow. The [recovery rehearsal](recovery-0336.md) checks both rollback generations and deliberate disconnects. Neither is throughput evidence for 200 concurrent transactions. The [normal workload](../capacity.md#local-endurance) must pass independently.

## Two-minute siege rehearsals

The same Mac ran four additional trials on 24 December UTC. All began with 200 new mages on disposable servers. Each followed twelve travel groups and a crowded defense, using the normal game rules. Every trial refused player 201. Each completed a successful shutdown checkpoint with all 200 original heroes and persisted characters matching. No unexpected disconnects or skipped sends occurred.

| Town and workload | Worst individual p95 / p99 | Longest gap | Clock | Minimum arrivals | Passed intervals |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rookhaven, first gameplay file held | 106.9 / 110.8 ms | 197.9 ms | 100% | 200 | 12 / 12 |
| Alderwick, file held during battle | 107.5 / 114.9 ms | 785.1 ms | 99.8% | 200 | 12 / 12 |
| Alderwick, original generator without injection | 105.3 / 111.6 ms | 156.9 ms | 100% | 186 | **11 / 12** |
| Alderwick, revised travel timing without injection | 107.0 / 114.5 ms | 184.1 ms | 100% | 199 | 12 / 12 |

Rookhaven's delay began during travel. An identical copy and nine further file flushes finished during the 4,379 ms hold. There was one extra write and no operator warning. For Alderwick, the preload armed 38 seconds into play and held a file at 40.822 seconds during the attack. An identical copy and 77 further file flushes completed before the held one finished 4,379 ms later. The host counted two extra writes across the whole run. The two physical files did not count as two rewards. Both towns were defended.

The Alderwick peak ended at 94.151 seconds, well after the deliberate hold. A 342.5 ms host interval ending at 93.757 seconds included 207.6 ms of simulation. A 257.5 ms gameplay checkpoint ended at 94.074 seconds and spent 192.2 ms in the closing and publication phase. Elapsed times can include host scheduling. The tick and event loop warnings merit investigation. The evidence cannot attribute the entire gap to a single cause.

### An arrival miss is a failed trial

The third trial failed the activity requirement even though delivery, clock and recovery passed. In the 60–70 second interval, 186 mages were at their destination at the five-second observation. Three were still in combat at Alderwick and eleven were waiting to travel. All 200 moved and cast and all arrived by the next observation. The required minimum stayed 190. This failure remains part of the evidence.

A [deterministic check](../../tests/realm-endurance.test.js) demonstrated that a simulated traveller whose combat lock clears between retry slots can wait almost one more second. The revised [load generator](../../tools/realm-endurance.mjs) can request travel immediately after it observes clearance at the stone. It still respects the server lock, the assigned destinations and the same five-second observation. A refused request can retry after at least a second. The fourth trial passed with a loop delay warning, with the worst five-second p99 at 85.9 ms. These are separate battles. The result cannot prove why each mage missed the earlier check. No change was made to gameplay or to the timed run already in progress on [cabf8ba](https://github.com/mirdadusi/velthrain/commit/cabf8bacbaa819e1157b21d97c0c40d36f951296).

Use the same Bash environment and the same report command as above with a different output filename per trial. Restore the original generator from that revision in a separate checkout to reproduce the original cadence. Use the current test preload for the optional 38-second arming time. Run one command at a time.

```bash
node --import ./tests/delayed-file.mjs tests/realm-capacity.mjs 200 120 30 --play --soak --mixed --siege=rookhaven > "$out/rookhaven.jsonl"
VELTHRAIN_DELAY_AT_SIEGE=1 node --import ./tests/delayed-file.mjs tests/realm-capacity.mjs 200 120 30 --play --soak --mixed --siege=alderwick > "$out/alderwick.jsonl"
node tests/realm-capacity.mjs 200 120 30 --play --soak --mixed --siege=alderwick > "$out/control.jsonl"
```

If the generator rejects a run, inspect its saved output with the reporter anyway. Preserve the verdict and the version that produced it.

## Local release verification

The 0.33.6 production build at [cabf8ba](https://github.com/mirdadusi/velthrain/commit/cabf8bacbaa819e1157b21d97c0c40d36f951296) produced web revision `BWcbdWP1`. Its 1,119 automated checks passed, including 188 executable Vaultbench examples across 76 requirements. The [source map](../guide/source-map.md) covers 761 entries. The notices check verified 178 asset paths and digests. The local inspaired.tech deployment script in check mode passed 1,119 game checks, 21 Relax checks and 10 hosting checks. The two build directories matched across 92 files. No live upload occurred.

All 53 scripts listed in `npm run test:browser` passed against this build after two test corrections. The first sequential pass completed 51 successfully. The [party restart test](../../tests/browser.mjs) allowed only 16 seconds for the disconnect message even though the client retries for up to 36 seconds. It now verifies the retry screen and bounded connection refusals during its deliberate outage, then checks manual recovery after the retry window. The [arena guide](../../tests/ring-browser.mjs) now expects the actual Arc Bolt prompt after jumping. Both scripts passed individually on the same build. The separate [brief interruption check](../../tests/reconnect-browser.mjs) also verified automatic return.

The tablet menu test reported 8–21 ms to the next frame over eight taps. The local spell pose began before confirmation on all 30 taps with 0, 80 and 150 ms of added round-trip delay. The browser cache test reused a module, fetched the next release and replaced a changed atlas. These desktop and emulated touch results cannot replace physical Redmi Pad SE, iPad or phone measurements.

The subsequent test-only changes, including the travel timing regression, passed 1,120 automated checks with all 188 Vaultbench examples. The gameplay and client source remained unchanged. After the [travel and casting regressions](endurance-0336.md), all 1,124 automated checks passed on the revision used for the successful two-hour run.
