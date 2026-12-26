---
id: DD-076
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Tell a stalled realm from a healthy one

An operator can check the running server over a private terminal, even when the game cannot answer public requests. The server publishes a single aggregate snapshot outside the site. Keep names, identifiers, packet contents, chat, diagnostic reports and credentials out of it. Keep public liveness and player counts compatible.

Flag one synchronous save of at least one second in the current window even when the p95 stays low. A successful slow write keeps the service ready. A background operation of the same duration must not trigger the synchronous stall warning. Clear the alert in the next healthy window, retaining the existing private peak history.

Measure asynchronous [gameplay checkpoints](DD-075-progress.md) at completion separately from synchronous barriers and periodic background writes. Count each attempt once, including failures, and retain its slowest phase breakdown for the existing five-minute history. Warn after an asynchronous attempt of at least one second. Its elapsed wait must never be charged as time blocking an update. Older private reports without these fields remain readable.

For a [two-hour local rehearsal](DD-006-capacity.md), show server memory throughout play. Keep a bounded record of resident memory, used and allocated heap, external memory and array buffers. Distinguish warm-up from the trend during the second hour. A complete report requires measurements from all twelve ten-minute intervals. Never force garbage collection during the trial or infer a leak from the first and last sample alone. Shorter tests must remain usable without claiming a two-hour trend.

When a delayed public file requires an extra copy, count one logical checkpoint and one extra write in its completion window. The dashboard must still open a snapshot without that count.

A separate disposable reconnect rehearsal may inspect whether closed sockets, listeners and per-peer scene caches remain reachable after repeated returns. Keep that intrusive measurement outside ordinary gameplay, the production dashboard and the timed endurance run.

On request, a local rehearsal can time the parts of an authoritative update. Keep the work from the same callback as the worst server pause together, including all catch-up steps. Preserve the slowest simulation separately even when no pause reaches the existing reporting threshold. Exclude admission, saves and broadcasts from the phase totals. Keep the trace bounded, anonymous and absent from the normal server, public status, saves and game packets.

## Acceptance criteria

```gherkin
Scenario: A failed public save stays visible until that realm recovers
  Given a monitored realm with one active mage
  When a realm checkpoint fails and a party checkpoint succeeds
  Then the dashboard reports the failed realm until its own checkpoint succeeds

Scenario: An idle map is different from a stale monitor
  Given a fresh snapshot of an empty realm
  When the operator checks it immediately and again after sixteen seconds
  Then the empty map starts ready and the stale report demands investigation

Scenario: A pause is still visible after the host recovers
  Given a short realm update that finished late after a long gap
  When the next five seconds of play run on time
  Then the dashboard stays ready and separates the earlier wait from update work and synchronous saves

Scenario: One long save among many quick ones
  Given a successful four-second reward save followed by a hundred fast commits
  When the operator checks that window and a later window with only a slow background write
  Then only the first window warns of a blocking save and the latest world stays available

Scenario: A slow asynchronous reward save leaves the host free to update another room
  Given an operator watching a party update while the Vale saves a reward
  When the asynchronous reward flush completes after four seconds
  Then the dashboard reports a delayed reward without charging that wait to the host update

Scenario: A damaged save stays protected on startup
  Given an unreadable public world in a private game directory
  When the host binds its port and reports readiness before any login
  Then public admission is closed and the original file survives shutdown

Scenario: Identify a slow flush after a different update becomes the largest pause
  Given a gameplay checkpoint that spends most of its time flushing the file
  When a longer simulation and a slower background save follow
  Then the operator can still see the gameplay save phases until the private history expires

Scenario: A long wait can overshadow an expensive fight
  Given a local trace of two simulation steps during a late fight
  When another callback waits longer but simulates faster
  Then the longest gap keeps its own timings and the expensive fight stays identifiable
```

Load an existing public save only after a successful bind and before the first simulation interval. A duplicate launch must leave the running world alone. Hosts without a public save still create it on demand. A damaged public save must leave private parties usable.

Keep one recent worst interval visible for up to five minutes, even after a healthy sampling window. Distinguish time spent inside the update from the time between callbacks. Show synchronous checkpoint time within each part. Leave the cause open and calculate alerts from current conditions only. Keep the existing private file and publication schedule.

For a measured game update, total the time handling inputs and simulating active rooms separately from the time building and submitting broadcasts. Count synchronous commits separately. Keep the two optional timings together and preserve older snapshots that lack both. Disabled monitoring must need no extra clock reads.

Keep the slowest measured synchronous save over the same five minutes independently of the worst update. Show duration, encoded bytes, success, gameplay or general checkpoint and the time preparing, writing, flushing and publishing it. Include a failed attempt up to its point of failure. Never include a path, player, action payload or room code. Preserve historical snapshots without the breakdown. A slow background save must not replace this measurement.

## Recoverability

An operator can capture the last committed public world and all party checkpoints to a separate private location and rehearse restoring a named generation. A missing public save or a failed restore must preserve the previous recovery point. Bound the number of copies. Exclude diagnostic submissions, staging files and operator snapshots.

## Decisions

[Private realm monitoring and alert thresholds](../design/realm-ops.md) · [Local simulation timing](../design/simulation-trace.md)

## Implementation

[Local workload](../../tests/realm-capacity.mjs) · [Step boundaries](../../src/core/sim.js) · [Timing collector](../../tests/simulation-trace.js)

[Host lifecycle](../../server.js) · [Room measurements](../../src/rooms.js) · [Window and publication](../../src/server/realm-ops.js) · [Private dashboard](../../src/server/realm-dashboard.js) · [Local launcher](../../tools/realm-ops.mjs) · [Backup and rehearsal](../../src/server/realm-backup.js)

## Verification

[Timing isolation, phase attribution and simulation parity](../../tests/simulation-trace.test.js)

[Fresh host restore, rollback and simultaneous reconnects](../evidence/recovery-0336.md) · [Retained session checks](../evidence/recovery-0336.md#do-closed-sessions-stay-in-memory)

[Operator scenarios](../../tests/ops-steps.js) · [Metrics, private files and dashboard checks](../../tests/realm-ops.test.js) · [Isolated recovery checks](../../tests/realm-backup.test.js)

[Memory sampling and evidence checks](../../tests/realm-endurance.test.js) · [Reading memory trends](../design/realm-ops.md#read-the-endurance-memory-series)

[Two-hour Ubuntu run and blocking flush](../evidence/endurance-0333.md)
