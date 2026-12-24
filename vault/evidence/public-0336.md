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
