---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Continuous realm observation

[DD-080](../requirements/DD-080-observation.md) extends [the two-hour procedure](realm-endurance.md). The question is whether one live world can run all day without a slow receiver, a resource leak or a restart. Short tests and synthetic fixtures validate instrumentation. Only the complete [day report](../../tools/day-report.mjs) can establish a day on the tested machine. See [0.37.0 evidence](../evidence/stability-0370.md) for what has actually run.

## Run locally

Use the existing installation on a quiet computer. Keep it powered with the lid open. Avoid concurrent builds, battery use, changing source and other heavy workloads. On macOS `caffeinate -i` prevents idle sleep for the life of this command. A closed lid can still suspend the test. On another operating system use the normal local power controls.

```sh
# Fast path for development, about two minutes plus registration and muster
npm run test:observation

# Full qualification on macOS, in one quiet window
caffeinate -i node tests/observe-realm.mjs --through-day
```

As an alternative on a Mac, use `node tests/observe-realm.mjs --through-day --wait-for-power` without an outer sleep inhibitor. It records `waiting-for-power`, checks for external power once per minute for at most 24 hours and allows sleep while waiting. Wall time includes sleep. On power it checks the original source and disk reserve, then starts its own idle sleep protection. A lid closure can still interrupt the run. The first active power failure ends the sequence. There is no automatic retry. To cancel a detached wait, verify the PID in the private status file still belongs to this supervisor and send it SIGTERM. Do not start a second sequence concurrently.

Choose a single path. For a two-hour check use `--through-two-hours`. The [supervisor](../../tests/observe-realm.mjs) always starts with a 120-second mixed Alderwick rehearsal. A longer sequence starts a fresh two-hour world after that passes. A day requires a passing two-hour result and adequate storage. The final 86,400-second run starts a fresh world and keeps it alive for all 144 intervals. Setup time is additional. Every stage uses 200 generated accounts, one isolated server, one generator and direct WebSockets on loopback. Account creation, travel, casts and shutdown use the normal server code. The rehearsal alone seeds the evening start. No external service, billable runner or live account is involved.

The command prints a private directory under `test-results/`. Read `status.json` for state, current duration, PID, candidate fingerprint and Node version. Each stage has its own progress log, observation journal, measurement with restore row and, on success, a report. A status of running after an unexpected host interruption is insufficient. Verify the process and heartbeat age. Stop deliberately with Ctrl+C in the foreground. Preserve the partial logs. Start a fresh run after interruption.

```sh
# Run from the game root using the directory printed by the supervisor
node tools/day-report.mjs "$RUN/120-watch.jsonl" "$RUN/120-play.jsonl" --rehearsal
node tools/day-report.mjs "$RUN/7200-watch.jsonl" "$RUN/7200-play.jsonl" --require-two-hours
node tools/day-report.mjs "$RUN/86400-watch.jsonl" "$RUN/86400-play.jsonl" --require-day
```

## What moves between processes

```mermaid
sequenceDiagram
  participant R as Local supervisor
  participant G as 200 client sockets
  participant H as Disposable server
  participant J as Private journal
  R->>G: Start a stage with a fixed seat limit
  G->>H: Register, refuse seat 201, muster
  loop Measured play
    G->>H: Sample controls at 30 Hz
    H-->>G: Per-player world updates
    H-->>G: Five-second aggregate over process IPC
    G->>J: Resource heartbeat and receiver intervals
  end
  G->>H: Stop and verify checkpoint
  H-->>G: Matching progress count
  G->>G: Reload accounts and match every hero
  R->>J: Reconcile journal with final result and restart
```

[The fixture](../../tests/realm-capacity.mjs) sends resource pulses over the existing local child-process channel. A separate reply emitter prevents a pulse from satisfying a save or stop request. Counters reflect the [host collector](../../src/server/realm-ops.js). Pulse fields include elapsed time, PID, cumulative steps, save count and maximum duration for the period, peak queued bytes, remaining space, world file bytes, warnings, failures and connection changes. Each process contributes resident memory, used heap and CPU. CPU is process time divided by wall time. It can exceed 100% on multiple cores. Reported MiB use 1,048,576 bytes.

The [journal](../../tools/realm-observation.mjs) opens a fresh private file exclusively, limits writes to 32 MiB and retains no messages, credentials, character records or account names. Each write goes to the OS before the next record. A power loss can truncate the file. The report rejects incomplete lines and missing samples. The supervisor compares the code fingerprint around each stage. The [shared fingerprint](release-checks.md#freeze-once-and-check-often) now covers the host and browser entries, Vite configuration, public assets, source, tests, tools and package manifests. The status includes the successful stage IDs in order. Use `npm run release:check -- --day DIRECTORY` to check the frozen web output and replay the evidence. Record the Git revision, machine and runtime separately. A checksum cannot detect an edit reverted between checks.

## Thresholds and failure behavior

If the private status file reports `off-ac-power`, the Mac lost external power. Even a full battery triggers this guard. A `disk-reserve` reason means the journal or temporary volume could not meet the free space requirement. Earlier supervisors reported a combined error. Check the last heartbeat and local power history when reviewing those runs. Only allowlisted resource reasons go into the status file. Keep detailed errors in the private logs. A stage halted by either guard supplies partial evidence only.

| Window | Evidence and rejection rule |
|---|---|
| Each update | Keep bounded histograms per receiver for the entire run, each travel phase and the current interval. Carry the last timestamp across a boundary so one long gap cannot become two short ones. Check the final silent tail. |
| Every five seconds | Reject a stale or non-monotonic heartbeat, different host, lost socket, reconnect, skipped delivery, failed save or critical alert. Keep noncritical warnings visible for review. The generator stops after six seconds without a pulse. A supervisor also checks power, disk and the age of the journal. |
| Every ten seconds | At least 190 mages must move, cast and reach the scheduled area. Position is sampled midway through each window. Keep failures even when subsequent movement succeeds. |
| Every ten minutes | Each receiver must sustain at least eight updates per second, p95 below 200 ms and a maximum gap below one second. Validate world speed between 99% and 101%. Record p99 and the longest gap. The short rehearsal ends with one partial interval. |
| End of stage | Reconcile all receiver frame totals, server windows, elapsed time, steps and save totals with the second evidence file. Check [the full workload](../requirements/DD-006-capacity.md), all original heroes, their persisted fields and a successful final save. A day includes 120 attacks in alternating towns. The two-hour check requires ten. |

The full-run memory summary retains up to 122 observations per ten-minute bucket, then summarizes them. Keep twelve buckets for two hours and 144 for a day. The last sample belongs to the last bucket even when IPC adds milliseconds. Earlier code could create a thirteenth bucket. Compare hourly minima of server RSS, server heap, generator RSS and generator heap in that order. Investigate sustained growth after warm-up alongside external memory, array buffers and queue peaks. A successful delivery report does not certify the absence of a leak. View aggregate and interval results together.

Before starting a day, take twelve times the two-hour log sizes and measured peak world bytes, plus a separate checkpoint and copy, leaving 2 GiB spare. Maintain at least 2,144 MiB on the temporary and journal volumes. The larger projection wins. Space checks do not delete data. A full drive, saturated journal or unavailable filesystem blocks the run. The temporary server is stopped and its synthetic world removed on normal cleanup. A timed-out process is terminated only within that disposable job.

[Regression tests](../../tests/realm-observation.test.js) inject an omitted sample, mixed runs, a failed receiver, a wrong restore, storage pressure, an interrupted interval and a missing final siege. [Executable examples](../../tests/observation-steps.js) distinguish a short report from a complete day. Reconnect and [interrupted upgrade](../evidence/recovery-0360.md) are separate experiments. Public admission still requires independent encrypted evidence.
