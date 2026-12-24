---
type: note
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Saving character progress · 0.33.3

The [previous two-hour run](endurance-0332.md) passed every activity window. It also exposed a 535.6 ms gap between received updates and a 398.8 ms synchronous save near the same time. That run lacked separate file timings. It cannot tell us whether the pause came from encoding, writing, waiting for storage or other work on the host.

## What changed

* [Progress rules](../requirements/DD-075-progress.md) now distinguish an unchanged hint from a puzzle reset. In the Othrys example, three wrong positions and a correct one required four immediate writes. The same four replies now need one write. The reward remains 460 gold.
* The simulation marks valid talent and mastery choices even if the player sees no accompanying message. A successful choice now saves before the next broadcast. A retry preserves the selected option and its original cost.
* [Preparing the save](../design/progress-commit.md#capturing-the-world-header) no longer needs a deep copy of every encounter. Small synchronous rosters encode in a single pass. Private staging, file flush, close and rename still precede publication.
* [Monitoring](../design/realm-ops.md#find-the-cost-of-a-synchronous-save) retains the slowest synchronous attempt separately from the longest update interval. A short healthy window cannot hide the earlier measurement. This adds no player data to public endpoints or to submitted diagnostics.

## Comparing the writers

Run `node tests/checkpoint-pairs.mjs` on a quiet machine with Git, tar and the [0.33.2 baseline](https://github.com/mirdadusi/velthrain/commit/0515f6f1ffa8ab6e3b106f1dace17672bd578dd5) in local history. The [paired exercise](../../tests/checkpoint-pairs.mjs) exports that revision into a temporary directory, advances one game with 200 moving and casting mages in Rookhaven and feeds both writers each frame. It alternates which one goes first. Timings exclude 12 warm-up writes per version. The experiment stresses saves with 160 measured pairs. Real gameplay saves less frequently.

Both final checkpoints were 371,014 bytes on the development Mac under Node 26.15.1. The parsed snapshots matched after excluding only `savedAt`. Each loader recovered all 200 heroes, profiles, positions, progression, health, mana and the final progress ID. The fixture generated 3,440 casts. This is the small roster format. Test mature rosters separately with [the scale exercise](../../tests/roster-scale.mjs).

On 24 December 2026 UTC, three consecutive runs of the checked-in exercise gave the following timings. Each pair of columns follows the same order. CPU is process time per save. Wall time includes waiting for the host and storage.

| Run | Median ms, old → new | p95 ms, old → new | Maximum ms, old → new | Mean CPU ms, old → new | Faster new saves |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 6.911 → 6.717 | 10.968 → 9.907 | 15.501 → 14.213 | 4.186 → 4.063 | 88 / 160 |
| 2 | 7.938 → 6.927 | 13.134 → 12.302 | 624.243 → 48.358 | 4.963 → 4.082 | 103 / 160 |
| 3 | 8.662 → 7.106 | 12.601 → 10.258 | 17.307 → 17.297 | 5.342 → 4.187 | 115 / 160 |

The median of the three run medians fell from 7.94 to 6.93 ms, about 13%. The newer writer was faster in 306 of 480 pairs. Its median file flushes took 2.88–3.25 ms. Total CPU time per save averaged 4.83 ms before and 4.11 ms after. CPU p95 was higher in two of the three runs. Writing second was usually faster for both versions. One extreme pause on the older writer cannot establish how either version behaves over hours.

### Mature roster

`node tests/roster-scale.mjs --gameplay --assert-budget` passed. With 2,048 accounts, 8,192 heroes, 221,184 drops and 200 active mages, the 24 gameplay saves took 14.1 ms at the median and 22.3 ms at p95. The first full save cost 271.6 ms and the post-login write cost 33.3 ms. Reloading 14,851,995 bytes took 307.2 ms. The exercise rechecked profiles, balances, slots, drops and the marketplace. The 50 ms target applies to the gameplay p95. Cold saves and loading this much data can still interrupt play.

## What survives a failure

The [choice and puzzle examples](../../tests/progress-steps.js) first failed with four writes instead of one and no immediate save for either character choice. The [operator example](../../tests/ops-steps.js) first failed because the slowest save had no independent history. A [comparison with the old encounter projection](../../tests/roster-progress.test.js) counted two complete world copies for a synchronous and a scheduled capture. The new implementation uses zero full map copies on those paths and still isolates a solo save.

Run `node --test tests/progress-crash.test.js tests/checkpoint-writer.test.js`. All 14 checks passed. For potion consumption, a talent point and a mastery choice, the [host process](../../tests/progress-crash.test.js) exits abruptly on either side of the commit. Reopening the party and signing in with the original token recovers the last published value in all six cases. A [simulated failed flush](../../tests/checkpoint-writer.test.js) also leaves the original balance and a closed file descriptor. Retrying commits the new balance once. This covers a process exit on a local filesystem. Power failure, disk loss and competing writers remain outside the test.

## Rehearsals

Use the [two-town commands](../capacity.md#reproduce-the-blood-moon-checks) on a disposable realm. Each rehearsal lasts 120 seconds and requires 190 of 200 mages to move, cast and reach the assigned area in every ten-second window. Test each condition separately. The position sample uses the first received state from the fifth second onward in each window.

### First pair using the previous combat routine

| 200 players | Rookhaven | Alderwick |
| --- | ---: | ---: |
| Minimum moved / cast / positioned | 200 / 197 / 189 | 200 / 200 / 199 |
| Worst receiver p95 / p99 | 106.5 / 110.7 ms | 107.5 / 112.9 ms |
| Longest receiver gap | 153.0 ms | 175.4 ms |
| Slowest save / flush within it | 34.4 / 9.1 ms | 101.7 / 93.3 ms |
| Observed deaths / revivals | 3 / 3 | 0 / 0 |
| Result | Failed activity | Passed |

Rookhaven missed the position target in the 30–40 second window. The sample began near world second 425.1, about 2.4 seconds before the attack began at 427.5. Eleven mages were alive and still in combat at other waystones. The three deaths and revivals are totals for that ten-second interval. The report did not identify those mages or their original waystones.

In Alderwick the largest server interval was 137.9 ms. It included 47.6 ms between callbacks, 2.8 ms in simulation and 87.5 ms broadcasting, with no synchronous save. The slowest checkpoint ended 29.5 seconds later. It spent 2.1 ms preparing, 1.9 ms writing, 93.3 ms flushing and 4.4 ms publishing 436,304 bytes. Time waiting to run on the host can contribute to any of these phases. The tick budget warning requires separate attention from the save peak.

### Ordinary combat on the road

Previously the simulated mages used their stronger starter spells only during an active town attack. The [revised journey](../design/realm-endurance.md#what-changes-during-the-run) also uses those spells when the server reports combat on the road. It spreads Frost Nova casters across all twelve travel groups and records where a combat lock blocks an arrival. The new example initially failed because none of the groups used Frost Nova outside an attack. The game rules, threshold, sampling point, positions and spell request rate are unchanged. Keep both sets of results because the simulated players changed tactics.

| Repeat, 200 mages per town | Rookhaven | Alderwick |
| --- | ---: | ---: |
| Minimum moved / cast / positioned | 200 / 200 / 200 | 200 / 200 / 200 |
| Successful ten-second windows | 12 / 12 | 12 / 12 |
| Fireball / Frost Nova / potion events | 1,891 / 183 / 27 | 2,186 / 206 / 1 |
| Worst receiver p95 / p99 | 106.9 / 111.8 ms | 107.0 / 111.9 ms |
| Longest receiver gap | 150.5 ms | 184.0 ms |
| Deliveries / saves | 240,000 / 253 | 239,800 / 195 |
| Slowest save / flush within it | 51.4 / 42.2 ms | 19.5 / 3.5 ms |

Both towns were defended. Both repeats ran 2,400 steps at 100% speed with zero skipped sends, failed saves, unexpected disconnects or deaths. Each refused player 201 and restored the original 200 heroes on shutdown. The largest Alderwick server interval still included 73.5 ms in broadcast. These are short local trials. They cannot establish how often a half-second interruption will recur.

## Encrypted delivery on inspaired.tech

The [independent procedure](../capacity.md#run-the-generator-on-a-separate-machine) used a fresh temporary realm on the hosting machine. Caddy and the game listened only on loopback. A separate Mac generated 200 clients over an SSH tunnel. The live game and its saves were outside this exercise. We checked for active game connections before starting and during the run, then removed the fixture.

The first attempt ended before registration. The host clock was slightly ahead of the generator, so the newly issued local certificate was not yet valid. The fixture now waits up to five seconds for its start time before admission. Normal TLS verification remains enabled.

The retry passed. All 200 received chat, moved and cast in all six ten-second windows. Player 201 was refused. Each client received 598–599 updates at 100% world speed, with zero unexpected disconnects. All 200 accounts reloaded. The server used 46.3% of one core and peaked at 216 MiB. The outgoing game payload averaged 31.9 Mbit/s. The generator sampled at 29.7 Hz and sent six control packets per second per mage. A separate solo browser journey ran on the generator Mac during this trial.

The pooled p95 gap was 177.8 ms against the 200 ms target. This is a one-minute distributed test through a tunnel. It cannot establish individual delivery during a long siege, actual mobile latency or capacity above 200. Keep public admission at 200.

## Browser checks

The local release build used web revision `B-V8SN8I`. Run each check as `node tests/NAME-browser.mjs` after `npm run build`. The desktop browser simulated touch. These results leave physical Android and iPad frame times open.

* `reconnect`, `roster` and `trade` verified interrupted sessions, alternate characters and saved trade settlement. `cache` replaced a cached module and atlas. `mobile-startup` verified delayed language loading and recovery from a failed download.
* `diagnostics` and `local-profile` checked consent, local measurements and Czech and English output. `tablet-menus` recorded 9–19 ms from input to the next frame over eight taps. No long task was reported in this sample.
* `ascent` covered talent growth, mastery at level 100, the Ascended Crown and mobile rotation. All 30 taps in `responsiveness` began the local spell pose before confirmation. The table shows ten observations per delay, in milliseconds.

| Added round-trip delay | Pose median / max | Confirmation median / max |
| ---: | ---: | ---: |
| 0 | 15.8 / 17.4 | 56.0 / 72.6 |
| 80 | 16.4 / 17.8 | 124.7 / 154.3 |
| 150 | 15.6 / 17.3 | 202.8 / 238.5 |

The six expedition suites `othrys`, `dhoram`, `mireth`, `norrveil`, `avara` and `lethra` passed on desktop and simulated phone layouts. They covered quest progression, reloads, stations, dungeons and timed controls. Separate tests of the [server save decisions](../../tests/progress-signals.test.js) check the difference between unchanged feedback and a reset. All 16 browser suites passed. The release build also passed 1,066 automated checks including 177 Vaultbench examples. The [source map](../guide/source-map.md) covers 751 entries and the runtime scan found no unreachable modules or import cycles.

## Hosted verification on 24 December 2026 at 10:59 UTC

[Release source](https://github.com/mirdadusi/velthrain/commit/8fcfd1583c40f77cedc9a414aea2dd9903ca8b7b) was deployed with the realm idle. The protected backup verified before and after the change. The hosting build matched the tested index. Its 1,066 game tests, 21 Relax tests and 10 hosting checks passed. All 22 public files checked matched the local build byte for byte. Seven host modules matched their local checksums. The service reported ready with zero warnings, diagnostics available and a 200-player limit.

A Czech touch browser using the Android 0.32.0 user agent loaded 0.33.2 (`CCR0Q1cN`) before deployment. Closing and reopening in the same profile loaded 0.33.3 (`B-V8SN8I`) with service worker control. Under the Android 0.31.0 user agent, a legacy solo save restored a level 10 mage with 11,458 of 22,973 XP and a wounded wraith with 133 of 266 HP on two successive entries. Diagnostic consent remained off and no report was submitted. No Play bundle changed. Physical tablet testing and a new two-hour observation on this version remain separate checks.
