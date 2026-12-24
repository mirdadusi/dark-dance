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

## Continuous local run

The Mac ran the [first candidate](https://github.com/mirdadusi/velthrain/commit/5e3defe6ec3d5973f6e6159f32a9a096ccb777eb) with 200 players over direct loopback for 1,200 seconds. The command followed the [local procedure](../capacity.md#local-endurance) with `1200` seconds and no strict two-hour flag. Both attacks happened naturally on the same calendar. Rookhaven and Alderwick were defended. All 120 windows passed. At least 200 moved, 196 cast and 195 reached their assigned stone in each interval. All 200 received 11,998 updates. The worst receiver p95 was 105.3 ms, p99 was 108.7 ms and the longest gap was 234.0 ms.

The world ran at 100% speed over 24,001 steps with one type of warning, clock speed. The 781 saves had zero failures. The slowest synchronous checkpoint took 31.9 ms, including 25.4 ms in the flush. There were zero skipped sends or unexpected disconnects. The final checkpoint and 200-hero restoration passed. This observation preceded the [Ubuntu failure analysis](endurance-0333.md) and its follow-up timer change. It cannot qualify as a two-hour run.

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

The original [Ubuntu run](endurance-0333.md) logged a Node 20 compatibility warning for its setup actions. The follow-up pins [checkout 7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1) and [setup-node 7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0) by commit, keeps Node 24 and explicitly disables automatic package manager caching. Both YAML files were parsed locally and the pinned definitions checked. The updated jobs have not been dispatched. The original run had zero artifacts. At completion the repository reported zero active Actions cache bytes.

## Follow-up after the Ubuntu result

The four-second disk flush exposed an expired save deadline. A simulated 4,376 ms blocking write left the old deadline 1,376 ms in the past. Both the success and error paths now leave a full 3,000 ms before the next routine attempt. See [save timing](../design/progress-commit.md#after-a-long-flush). A new durable event can still require an immediate commit.

The [operator example](../../tests/ops-steps.js) inserts one 4,376.4 ms synchronous save followed by 100 two-millisecond writes. The p95 is only 2 ms. The current window now reports `save-stall`. A later 4,622 ms background operation alone does not trigger it. The [boundary test](../../tests/realm-ops.test.js) distinguishes 999.9 ms from 1,000 ms even after the slowest sample falls out of the percentile ring. The strict report now includes total and flush time in its aggregate summary.

After these changes the build retained `BklSNL_2`. All 1,085 automated checks passed, including 182 Vaultbench examples and the abrupt-exit recovery tests. The browser results above were collected on the first candidate.

## Controlled flush delay

Two fresh 60-second distributed runs on the Mac used 200 active clients with direct WebSockets and 30 Hz control samples. In the second run, a disposable test process waited 1,100 ms before its first real synchronous flush during measurement. The wait simulated slow storage. The actual write, flush and publication still ran.

| Observation | Normal | Delayed flush |
| --- | ---: | ---: |
| Worst receiver p95 | 106.5 ms | 106.5 ms |
| Longest update gap | 126.0 ms | 1,190.9 ms |
| Receivers missing a target | 0 | 200 |
| World speed | 100% | 98.4% |
| Longest synchronous save / flush phase | 11.9 / 6.1 ms | 1,117.0 / 1,111.6 ms |
| Matching heroes on reload | 200 | 200 |

Both runs passed all six activity windows with zero disconnects, missed sends or failed saves. In the delayed run the new warning appeared. The 1,162.8 ms server interval ended at 20.435 seconds and the peak receiver gap ended at 20.464 seconds. The generator and report rejected that run for clock, delivery and server health. The same p95 in both runs shows why individual peaks matter. This verifies detection and recovery. The initial pause remains reproducible.

### Repeat only in a local disposable fixture

Use Bash from the checkout. The temporary Node preload affects only the benchmark child and still calls the real flush. The delayed run should exit unsuccessfully. Keep both captures out of Git.

```bash
(
set -eu
umask 077
ulimit -n 4096
export VELTHRAIN_REALM_SIZE=200
mkdir -p test-results
scratch=$(mktemp -d "$PWD/test-results/334-delay.XXXXXXXX")
trap 'rm -r -- "$scratch"' EXIT
cat > "$scratch/slow.mjs" <<'JS'
import fs from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
// Apply only inside the disposable realm-capacity server after registration.
if (process.argv[2] === '--server' && process.argv[1].endsWith('/tests/realm-capacity.mjs')) {
  const sync = fs.fsyncSync
  let armed = false, delayed = false
  process.on('message', msg => { armed = msg === 'start' })
  fs.fsyncSync = fd => {
    if (armed && !delayed) {
      delayed = true
      console.error('Injected single 1100 ms delay before real file flush')
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,1100)
    }
    return sync(fd)
  }
  syncBuiltinESMExports()
}
JS
for mode in normal slow;do
 f=$(mktemp -d "test-results/flush-$mode.XXXXXXXX")/sample
 echo "$f"
 args=()
 if [ "$mode" = slow ];then args=(--import "$scratch/slow.mjs");fi
 trial_result=0
 node "${args[@]}" tests/realm-capacity.mjs 200 60 30 --play --soak > "$f.jsonl" 2> "$f.log" || trial_result=$?
 test -s "$f.jsonl" || { tail -12 "$f.log";exit 1; }
 report_result=0
 node tools/capacity-report.mjs --soak "$f.jsonl" >"$f.report" 2>&1 || report_result=$?
 echo "$mode generator $trial_result reporter $report_result"
 head -3 "$f.report"
 tail -6 "$f.report"
 if [ "$mode" = normal ];then test "$trial_result" = 0 && test "$report_result" = 0 || exit 1
 else
  grep 'Injected single' "$f.log"
  grep 'save-stall' "$f.report"
  test "$trial_result" = 1 && test "$report_result" = 1 || exit 1
 fi
done
)
```
