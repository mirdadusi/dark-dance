---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Check a realm from the operator terminal

[DD-076](../requirements/DD-076-realm-ops.md) separates three questions. Can the server answer HTTP? Can this host accept realm clients? Is the process keeping time, delivering updates and saving their progress?

`/health` answers the first question. The existing `/realm-status` reports public availability and population. Use the private dashboard for the third. A green report by itself proves neither persistence after a power cut nor a player capacity. Use the [capacity trials](../requirements/DD-006-capacity.md) to qualify a build.

## Bind and restore

The HTTP listener owns the port before [rooms](../../src/rooms.js) open a saved public world. A host that is already listening starts immediately. A pending launch that loses its port starts no simulation, WebSocket handler or moderation timer. This prevents a second launch on the same address from acting on the first server’s save. Operators must still give different hosts separate data directories.

Restore and index the saved roster before starting the simulation clock and reporting readiness. This moves the cold read into startup. Count it when measuring time until the host answers. Keep creation on demand for empty directories and skip public restoration on private hosts. When restoration fails, keep the file intact, refuse public sign-ins and report unavailable until restart. Private parties can still operate. Stop the service and verify the backup before restoring, then restart and check both availability and the dashboard.

## Read the dashboard

The [server](../../server.js) enables monitoring by default for a published public realm. Set `VELTHRAIN_OPS=0` to disable or `VELTHRAIN_OPS=1` to include a local host. The server and reader use the same `VELTHRAIN_DATA_DIR`. The reader also supports `DARK_DANCE_DATA_DIR` and defaults to `~/.dark-dance/worlds`. For development, friends or LAN hosts with a separate directory, pass the matching path.

```sh
node tools/realm-ops.mjs --watch
node tools/realm-ops.mjs --data-dir "$HOME/.dark-dance/dev-worlds" --json
```

On the production host the [dashboard](../../src/server/realm-dashboard.js) ships with the server code. Use the configured SSH host alias in place of `GAME_HOST`. Run the reader with the service identity and keep this terminal private.

```sh
ssh -t GAME_HOST 'cd /srv/relax-dark-dance/current && sudo -n -u relax-dark-dance /usr/bin/node src/server/realm-dashboard.js --data-dir /var/lib/relax-dark-dance --watch'
```

If systemd isolates the dynamic user’s state directory, an authorized administrator can run the packaged reader against the same directory using `sudo -n /usr/bin/node /srv/relax-dark-dance/current/src/server/realm-dashboard.js --data-dir /var/lib/relax-dark-dance --json`. Keep file and directory permissions private.

One-shot exit codes are 0 for ready, 1 for ready with warnings, 2 for unavailable or critical and 64 for incorrect arguments. A job that polls the JSON should examine both the exit code and alert lists. Watch mode refreshes every five seconds until interrupted. The server logs alert changes and recovery. No alerts leave the machine automatically.

## Interpret the measurements

The [collector](../../src/server/realm-ops.js) samples five-second windows between reads. It counts every observation and preserves the peak. For each timing series p95 and p99 use the latest 256 values in the window. An initial empty window has no measured work. Online and capacity refer to the public realm. Update work, deliveries, disconnects, save attempts and process resources cover the host.

| Signal | Meaning |
| --- | --- |
| Clock | Number of fixed 50 ms steps divided by elapsed wall time, expressed as a percentage of the nominal 20 Hz. Catch-up steps count separately. |
| Update | Duration of a host update, including any catch-up work, across active rooms. Maximum lateness measures overrun relative to the next deadline. |
| Save barrier | Elapsed time at the [synchronous checkpoint](../../src/server/party-store.js) for operations such as trades. |
| Progress save | Elapsed time to complete an asynchronous [gameplay checkpoint](progress-commit.md). Affected players may wait for publication while other rooms continue advancing. |
| Background save | Elapsed time through completion of a [scheduled save](../../src/server/checkpoint-writer.js), including queued work. Superseded jobs do not count as errors. |
| Save age | Time since the last successful public commit in this process. Idle periods can be long. Only active time without success counts toward overdue status. |
| Delivery | Skipped sends out of attempted deliveries and the largest sampled WebSocket output queue in bytes. This cannot measure latency at the player’s screen. |
| Departures | In-game closes, with codes 1006, 1011 and 1013 counted separately. Resumed sessions count successful ticket returns. |
| Process | CPU time as a percentage of one core, resident memory and observed p99 event-loop delay at a 20 ms sampling period. |
| Disk | MiB available to the process on the data volume. |

### Compare reward latency with host work

The collector counts a completed asynchronous gameplay checkpoint once in `progress`. Its elapsed time can overlap many updates. Exclude that duration from `barrier`, `background` and both synchronous subtotals of `worstStall`. CPU work actually performed inside an update still contributes to the measured update time. The longest asynchronous attempt has its own `slowestProgress` record with the [same phase fields](#find-the-cost-of-a-synchronous-save) and expiry as synchronous saves. In that record `flushMs` spans the wait for the file handle to finish syncing, including worker scheduling and the delay before the callback runs. A failure still increments the global failure count. Only a successful public write can clear a public failure. The dashboard reads older files that have neither progress field.

The [endurance aggregate](../../tools/realm-endurance.mjs) includes completed progress attempts in the total save count and reports `progressSaves`, `longestProgressMs` and the slowest attempt separately. Compare the receiver gaps with the clock and the duration of a delayed save before assigning a cause. Summaries contain only fixed labels and numeric timings.

### Read the endurance memory series

The [previous trial](../evidence/endurance-0335.md#storage-and-progress) measured 169 MiB of resident memory near the start and 327 MiB at the end. Two points cannot distinguish startup allocations, later growth or a temporary spike. During a [local endurance trial](../capacity.md#local-endurance), the [disposable server](../../tests/realm-capacity.mjs) samples its own process every five seconds and once at the end. Registration and the separate client process are excluded. No extra production timers, files or forced garbage collections are involved.

The [aggregator](../../tools/realm-endurance.mjs) groups samples by elapsed server time into ten-minute intervals. For each measure the [report](../../tools/capacity-report.mjs) shows the lower tenth percentile, median and largest observed sample in MiB. Read the lower values alongside the median to see whether typical troughs keep rising across garbage collections. Five-second sampling can miss brief peaks. RSS covers resident memory across the process. Used heap and allocated heap describe JavaScript memory. External memory includes array buffers. These columns overlap and must never be added together.

After the first hour, compare each pair of ten-minute intervals and divide the change by the time between them. The median of those fifteen slopes estimates growth in MiB per hour for the lower tenth percentile and the median separately. This limits the influence of one unusual interval. Inspect the whole series alongside both rates. If the heap troughs keep rising, reproduce the workload on a disposable process and inspect retained objects. If RSS grows while used heap levels out, check allocated heap, external memory and native allocations before assigning a cause. A flat trend over an hour cannot rule out a slower leak.

The strict two-hour check requires twelve complete intervals, each with at least 100 observations under the existing six-second maximum monitoring gap, and one memory sample per health observation overall. The final partial observation belongs to the last interval. Missing evidence fails the check. Growth estimates are diagnostic values to review independently of the delivery result. Use the original checker for historical captures without this series.

The [automated tests](../../tests/realm-endurance.test.js) include warm-up, a short spike, continued growth and incomplete evidence. On 24 December 2026 a twenty-second local trial with eight clients collected four observations and restored all eight characters. Its `serverHealth.memoryMiB` record contained one partial interval. This verifies collection and leaves the second-hour trend unmeasured.

### Look for retained sessions

Use the opt-in [recovery rehearsal](../../tests/recovery-drill.test.js) with a disposable child process. Observe live peers, sockets, the per-peer hero baseline and visible row map through weak references. A second observation without disconnecting must still see the same peers. After each full reconnection wave the next observation should find the replacement population and no reachable previous sessions. Compare total open listeners, sent data waiting in WebSocket buffers and heap use after explicit collection. This test does not measure frame timing. Never enable forced collection on a real host or the ordinary two-hour test.

### Investigate a pause after recovery

The optional **Recent peak** section and JSON field `worstStall` show the longest qualifying interval between two host update completions. A five-second window can look healthy again by the time an operator opens the terminal. The peak survives across windows and has no effect on readiness, warnings, exit codes or log alerts. Read the file with the dashboard packaged with the running server. The new reader accepts earlier schema 1 files, while a 0.33.0 reader rejects the extra field.

The collector uses the same [monotonic timestamps as the room loop](../../src/rooms.js). It considers an interval when the completion gap reaches 100 ms, the update itself reaches 50 ms or the completion misses its next deadline by at least 50 ms. It keeps one candidate in each of 60 preallocated five-second buckets and reports the largest gap, preferring the latest tie. Candidates expire as the wall clock advances, after roughly 295 to 300 seconds. A restart clears the in-memory history. No extra timers or disk writes are involved.

| Peak field | How to read it |
| --- | --- |
| `at` | Completion time in Unix milliseconds. The terminal prints UTC. Check snapshot freshness before interpreting the time. |
| `gapMs` | Elapsed time since the previous callback finished. The first update measures only its own duration because the preceding interval is unknown. |
| `outsideMs` | Time from the previous completion to this update's start. This includes the normal timer wait, incoming requests and any delay before the host ran the next update. |
| `updateMs` | Elapsed time inside the host update across rooms. This and `outsideMs` add up to `gapMs` within rounding. |
| `simulationMs` | Time consuming inputs and advancing combat, movement and world state. Includes all fixed steps executed in the measured callback across active public and private rooms. |
| `broadcastMs` | Time gathering events, projecting the scene, encoding packets and submitting them to WebSockets inside this update. A broadcast in a later asynchronous save callback occurs between updates and can contribute to `outsideMs`. Delivery over the network, asynchronous compression and rendering happen separately. |
| `outsideBarrierMs`, `updateBarrierMs` | Time already included in the respective part during synchronous checkpoint attempts, including failed attempts. A background save can run concurrently, so its completion time is excluded from both subtotals. |
| `steps`, `lateMs` | Fixed simulation steps and overrun relative to the next deadline for that same callback. The [clock](../../src/server/realm-clock.js) can discard long backlogs. A recovered deadline can show zero overrun after a long pause. |

Read `simulationMs`, `broadcastMs` and `updateBarrierMs` as separate parts of `updateMs`. The simulation measurement ends before committing rewards. Broadcast timing starts after the commit. The difference also covers room bookkeeping, trade checks, idle world advances, background save scheduling and rounding. Times accumulate across rooms before rounding to tenths of a millisecond. If at least one phase runs, the reader gets both fields. A zero can indicate skipped work or a duration below the display precision. Both fields are absent on older reports and on callbacks with no active room phases. Use the dashboard bundled with the host because the 0.33.1 reader rejects the added fields. Disabling monitoring avoids the extra clock reads.

For example, the [executable scenario](../../tests/ops-steps.js) observes a 268 ms gap with 260 ms outside the update and 8 ms inside. Synchronous commits occupied 70 ms outside and 4 ms inside. Start by inspecting work between callbacks and host scheduling. For an interval dominated by update time, profile the simulation, save barriers and packet assembly. These are elapsed times. They cannot establish whether a disk operation, garbage collection, CPU contention or another event caused the pause. A freeze on one player's screen also needs client and delivery evidence.

## Slow public file

An optional extra write count records [delayed public copies](progress-commit.md#public-simulation-and-a-delayed-file) per observation. Count one logical save when its publication succeeds or both copies fail. Duration ends at publication. For a winning second copy the write phase includes the wait before it started. Cleanup of a late file is outside that latency. A high count calls for investigation of storage and worker contention even if delivery is smooth. One delayed file can be masked. Two concurrent stalls or a volume outage can still stop a room.

## Alert policy

These are initial operator thresholds. They do not automatically restart the host, change admission limits or modify rewards.

| Severity | Trigger | Operator response |
| --- | --- | --- |
| Critical | Missing, invalid, stopped or more than 15 seconds old, or clock over 5 seconds ahead | Verify service status, host time, private file access and writer logs. A missing file can mean monitoring was disabled. |
| Critical | Public access off, unresolved public save failure or over 15 active seconds without a successful public save | Inspect logs and storage. Avoid restarting a process that still holds unsaved data. Confirm a subsequent public commit before closing the incident. |
| Critical | Data volume unavailable or less than 128 MiB free | Restore headroom for the next checkpoint. Preserve worlds, recovery data and current backups. |
| Warning | Less than 1 GiB free, a failed save of any kind or barrier p95 at least 50 ms | Inspect volume growth and synchronous commits. A private party save cannot clear a failed public commit. |
| Warning | `save-stall` when the current synchronous maximum reaches 1,000 ms | Inspect [save phases](#find-the-cost-of-a-synchronous-save) and compare the latest completion time with the receiver peak. A lone long commit can leave p95 unchanged. Successful saves keep the host ready. The warning clears on rotation. |
| Warning | `progress-delay` when the current asynchronous gameplay maximum reaches 1,000 ms | Compare the affected room's delivery timing with the slowest progress save. The warning clears on rotation. A completed slow write alone keeps the service ready. |
| Warning | Update p95 at least 40 ms, overrun at least 50 ms, or clock outside 99–101% over at least four seconds | Compare update work, commits and delivery pressure before adjusting the player cap. |
| Warning | CPU at least 85% of one core or raw loop p99 at least 70 ms | Compare with persistent load and process contention. |
| Warning | Any skipped delivery or three abnormal departures in a window | Check queue size, bandwidth, session recovery and player-side measurements. |

## Failure and privacy boundaries

The only output file is `realm-ops.json` in the private data directory. Each write stages a mode 0600 file beside it, then renames it. One write can be active at a time. Shutdown publishes a final stopped marker. A crashed process leaves its last sample, which the reader marks stale after 15 seconds. The collector logs a write failure and retries on a later interval. Existing samples can remain apparently healthy until the stale deadline.

The collector never writes names, room codes, account keys, addresses, messages, uploaded diagnostics or individual packets. Only the current snapshot and its bounded recent peaks go to disk. The reader rejects unexpected fields, non-private permissions, symlinks and oversized files. It opens no game checkpoint and requires no public route. Keep the report out of player exports and public assets.

## Verification

Run `node --test tests/realm-ops.test.js` and `node --test --test-name-pattern=DD-076 tests/behaviour.test.js`. [The focused tests](../../tests/realm-ops.test.js) check bounded windows, pressure and recovery, CLI permission checks, invalid snapshots and a disposable loopback host when a web build exists. [The examples](../../tests/ops-steps.js) distinguish a quiet realm from a stalled writer and prove that only a public save can clear its failure signal. The checks do not prove external alert delivery, restoration time or physical network capacity.

The local 0.33 run passed six operator checks and two Vaultbench examples. A real WebSocket registered a temporary mage, received a state update and closed normally. The monitor recorded commits, simulation work, delivery and departure without the name, ID or return ticket. On a separate loopback server, both the snapshot and staging URL returned 404. The public status retained its original fields and a graceful exit wrote a stopped marker. The disabled server created no report.

The local run with peak reporting passed ten operator checks and three Vaultbench examples. The loopback test counted a start for each measured host update. The deterministic checks exercise a long update, an overdue short update, suspension with a reset deadline, a gap spanning a sampling boundary, peak expiry and rejection of extra fields. These examples use synthetic timings. They do not measure the production host.

The [isolated load harness](../../tests/realm-capacity.mjs) can call `resetStalls()` between callbacks after admission. This clears peaks, the previous completion and any unassigned checkpoint time. Drain the warm-up counters with `sample()` separately. Normal server sampling preserves peaks across windows.

The asynchronous [operator example](../../tests/ops-steps.js) completes a four-second flush during a short interval between two recorded callbacks in a synthetic trace. The collector reports a 4,010 ms progress attempt and a 100 ms callback interval, with zero synchronous save time in either part of that interval. Its original failure showed the progress completion being counted as a blocking barrier. Seven DD-076 examples and 38 focused operator, endurance and survey tests passed after separating the measurements. The synthetic timing verifies attribution. Use [the workload procedure](../capacity.md#local-endurance) for actual player delivery.

### Find the cost of a synchronous save

In 0.33.3 the optional `slowestSave` records one attempt, independent of `worstStall`. Compare their completion times before connecting the two. A slow simulation can win the update peak even when another tick contained a long save. The host tracks one maximum per five-second bucket for the same 60 buckets and resets both histories together after benchmark admission. The [endurance report](../../tools/realm-endurance.mjs) retains the longest measured attempt from the run. Neither peak changes readiness.

| Private measurement | Boundaries |
| --- | --- |
| `at`, `totalMs`, `ok`, `gameplay` | Wall time at completion, total monotonic elapsed time, success and whether the room used the gameplay checkpoint. General saves include account operations and shutdown. |
| `captureMs`, `bytes` | Through encoding and byte counting, including validation and superseding older work. Zero bytes if encoding never completed. |
| `writeMs` | Size check, staging file preparation, exclusive open and data write. |
| `flushMs` | Time inside the synchronous file flush. |
| `publishMs` | Closing the flushed file, rename and bookkeeping. |

Elapsed times include any process scheduling delay. On failure, charge the remaining time including cleanup to the interrupted phase and show zero for phases never entered. Values round independently to tenths of a millisecond. The reader accepts older reports and validates the whole optional record before printing it. The public endpoints and wire protocol remain unchanged.

## Capture and rehearse a recovery point

Run [the backup command](../../src/server/realm-backup.js) in a separate Node process. Choose a pre-existing, dedicated directory with mode 0700 owned by the operator running the command, outside both the checkout and live data. The operator needs read access to the private worlds. Keep the backup volume encrypted and outside the public file tree. The tool writes ordinary checkpoint files and its own private manifest. It performs no encryption or remote transfer.

The following Linux example assumes the protected directory already exists. With a dynamic service user, an authorized administrator can run the packaged reader against the private state directory. Use explicit paths to avoid capturing the wrong game.

```sh
cd /srv/relax-dark-dance/current
sudo -n /usr/bin/node src/server/realm-backup.js create \
  --data-dir /var/lib/relax-dark-dance --backup-dir /var/backups/velthrain --keep 3
sudo -n /usr/bin/node src/server/realm-backup.js verify \
  --backup-dir /var/backups/velthrain
```

- A successful command prints a generation ID, count of worlds and verification result. `verify` opens the newest generation, or pass `--snapshot ID` to rehearse a specific one. Verification works without the live directory. A nonzero exit needs operator attention. Keep the generation ID paired with the exact server release and game revision.
- Creation requires an existing public save. It selects only the committed public checkpoint and up to 256 named party checkpoints. It excludes diagnostics, review queues, pending writes and monitoring files. The public file can be up to 32 MiB and each party up to 1 MiB. The command checks for 512 MiB of free space plus a 2 MiB margin beyond the checkpoint bytes. Concurrent disk use can still exhaust storage.
- The writer publishes each game checkpoint by rename. Reading its open descriptor captures a complete file even while the game is active. Different parties can represent slightly different times. If the set of world filenames changes during capture, retry. A backup does not include pending writes or in-memory rewards. For a coordinated upgrade or incident, stop writes first and preserve the matching release and state as described in [the rollback rehearsal](../guide/safe-return.md#upgrade-and-rollback-rehearsal).
- In a private staging directory the command writes mode 0600 copies and a manifest containing the game version, filenames, byte counts and SHA-256 checksums. It reads them back and invokes the real [party and public loaders](../../src/server/party-store.js) on every copy. This exercises the save schema, character roster, market and calendar restoration without touching live state. Checksums detect damaged copies. Protect the manifest and files together.
- A verified generation is published by rename. Rotation removes only older recognized generations after checking their inventory and hashes. The default retains three successful generations. `--keep` accepts one through five. Allow space for one extra copy during creation, up to 1,152 MiB of raw worlds at the default count. This policy does not prune deployment snapshots, external copies or failed rotations. A crash or I/O error may leave extra files. If `.velthrain-backup.lock` remains, first confirm no job is running. Preserve and inspect the staging directory privately before clearing that lock. Never discard an earlier verified copy to make a failing run pass.
- A dry restore loads the worlds into isolated process memory. To restore service, first preserve the failed state and rehearse the matching binary with an isolated copy of the world files. Check real account entry, inventory, offline payouts and return tokens in that controlled environment. Reconcile later account deletions, credentials, moderation and trades before admitting anyone. An old generation can contain earlier credentials and deleted accounts. The tool never installs a backup over the live world.

### Optional schedule

No job is installed automatically. After a successful manual rehearsal, a host administrator can schedule the same create command using a restricted systemd service and timer or the authorized backup operator's crontab. For example, this runs every six hours at minute 17 in host local time.

```text
17 */6 * * * /usr/bin/node /srv/relax-dark-dance/current/src/server/realm-backup.js create --data-dir /var/lib/relax-dark-dance --backup-dir /var/backups/velthrain --keep 3
```

Check the destination mount before writing. Run away from upgrades and peak play. Monitor the job's exit and the age of the last verified generation separately from the dashboard. A six-hour interval can lose six hours of changes even if every job succeeds, and longer when a run fails. Set the interval and retention to the accepted loss window, private data policy and available storage. A same-host generation cannot protect against loss of that host. Keep a separately protected off-host copy and rehearse a restore from it before promising a recovery time.

[Four disposable checks](../../tests/realm-backup.test.js) recovered public gold and a private return token, rejected tampering, invalid accounts, missing public data, unsafe paths and overlapping jobs, and confirmed bounded rotation preserved unrelated files. These checks used synthetic saves only.

## Stage a recovery copy

[DD-078](../requirements/DD-078-recovery-drill.md) adds an isolated staging command to the [backup tool](../../src/server/realm-backup.js). Use it before a restore, upgrade or rollback. The command never chooses a live data path, changes routing, starts a game or removes an existing save.

### Local rehearsal targets

Use `npm run test:upgrade` with local Git history to check each previous version separately. The [release procedure](release-checks.md#rehearse-switching-versions) also switches a private browser origin between two production builds. See [0.37.2](../evidence/qualification-0372.md) for measured local times.

For a process failure with the committed files intact, the rehearsal allows **zero missing confirmed account or inventory changes**. Aim to bring up a replacement listener, complete the sign-in and reconciliation checks, or prove a pre-admission rollback in **30 seconds** per exercise on the small local fixture. Record measured durations separately. A routine position change may roll back to the last periodic save. The normal three-second interval can extend during storage trouble.

For host loss the latest usable copy sets the loss window. Measure from its recorded capture time through the last known write. A six-hour schedule alone cannot guarantee a six-hour loss bound. No off-host recovery time or loss guarantee has been demonstrated. Keep the realm closed when a later deletion, credential change, payout or trade cannot be ruled out or resolved. See the [disposable rehearsal](../evidence/recovery-0360.md) before proposing a service target.

### Procedure

1. Close admission, stop writes and preserve the incident data, its release identifier and any newer records independently. When storage is full, first inspect outstanding progress and restore usable headroom. Restarting during an uncommitted reward can discard that result. Never fill a real disk to test an outage.
2. Locate a trusted, complete generation and its corresponding program version. If the original committed data survived, capture and verify a fresh generation from those stopped files. If recovering after a host loss, inspect the separate protected copy and its provenance. Checksums by themselves cannot establish whether a file came from the expected operator or whether newer records are missing.
3. Choose an existing private parent directory on protected storage outside the checkout, backup tree and live save directories. Run the following in a private shell using the operator account. Set `BACKUPS` to the backup root, `GENERATION` to the chosen generation ID, `LIVE_DATA` to the live saves path and `RECOVERY_PARENT` to the private parent. The tool checks for overlap with live saves when that directory exists. On a replacement host specify the intended live path and keep it separate even if it is still missing. Never point a server at the backup or a partially staged directory.

```sh
set -eu
workspace=$(mktemp -d "$RECOVERY_PARENT/velthrain-restore.XXXXXXXX")
node src/server/realm-backup.js verify --backup-dir "$BACKUPS" --snapshot "$GENERATION"
node src/server/realm-backup.js stage --data-dir "$LIVE_DATA" --backup-dir "$BACKUPS" --snapshot "$GENERATION" --stage-dir "$workspace"
```

The workspace must be empty, private and owned by the operator. Under the same exclusive backup lock used for rotation, staging accepts only the explicitly named newest generation in that root. Verification of older generations remains available. A newer but damaged generation blocks staging. A root containing only old backups cannot detect later changes on another volume. Never hide newer generations to make a stale copy pass.

The backup process checks sizes and free space, copies each world with private permissions into a unique hidden directory, reads back the bytes against the original manifest and exercises both loaders. It removes the manifest from the writable copy, syncs the directory and publishes the complete set as `$workspace/worlds` by rename. Only use the output after a successful exit. If interrupted, preserve the workspace and investigate the lock. A new attempt requires a fresh workspace. Never reuse an interrupted copy. A crash after the rename may leave a ready-looking directory without a successful exit.

4. Start the intended release on the staged copy with external access blocked. Keep other writers off this directory. Verify availability, intended roster and character slots, private party entry, old ticket rejection, expected account deletions, credential changes, escrow, sales, both sides of trades, moderation and quest progress. Use authorized test identities where available. Never expose private logs, credentials or backup identifiers in public evidence.
5. If an upgrade fails **before admitting writes**, stop the candidate and rehearse the matched previous release on another fresh copy of the pre-upgrade generation. After accepting writes, the old copy can no longer be trusted as current. Reconcile from the latest complete committed set and verify the resulting balances and identities. Do not mix individual account rows or replay purchases. If no compatible release or trustworthy current set exists, keep admission closed while the incident is investigated.
6. Restore service only after the private verification and a deliberate operator decision. Keep the failed state and protected source generation available under the ordinary retention policy. Record the time to the first successful login and to the final reconciliation separately from staging.
