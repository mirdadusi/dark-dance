---
type: note
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Two-hour Ubuntu run · 0.33.3

**Failed the [DD-006](../requirements/DD-006-capacity.md) delivery check on 24 December 2026 UTC.** [GitHub job 159389572289](https://github.com/mirdadusi/velthrain/actions/runs/51571040858/job/159389572289) ran [b2f452d](https://github.com/mirdadusi/velthrain/commit/b2f452d0713afa5b44b3221a4c7a79c20941839d) on a standard GitHub-hosted Ubuntu 26.04.1 runner with Node 24.24.0. The game and 200 simulated clients shared that machine and used direct loopback WebSockets. The job started at 11:01:29. Play began at 11:02:08 and ended at 13:02:08. Both generator and strict reporter exited 1. This test ran outside the live service.

## What passed and what failed

All 720 ten-second windows met the movement, casting and arrival targets. The server refused player 201. The clients observed all ten scheduled attacks, five in each town, with zero observed deaths or revivals. They sent 2,784,928 cast requests and 43,731 travel requests. The simulation advanced 7,194 seconds in 7,200 seconds of play, about 99.92% speed. The monitor recorded 143,880 steps, 14,377,800 delivery attempts with zero skipped sends and 3,770 saves with zero failures. The separate shutdown checkpoint succeeded. All 200 original heroes matched on reload.

| Phase | Worst player p95 | Worst player p99 | Longest gap | Receivers missing a target |
| --- | ---: | ---: | ---: | ---: |
| Travel | 102.8 ms | 106.0 ms | 4,440.2 ms | 200 |
| Crowd | 102.6 ms | 106.2 ms | 352.1 ms | 0 |
| Overall | 102.7 ms | 106.1 ms | 4,440.2 ms | 200 |

Every player failed the travel delivery check. A per-player gap of at least one second is disqualifying. The public log retained aggregate peaks and failure counts. It cannot tell us each player's exact interruption or how many individual stalls occurred.

## Where the time went

The worst server interval ended at 11:15:15.365 UTC, 786.765 seconds after play began. It lasted 4,417.1 ms. The callback spent 1.2 ms in simulation, 0 ms broadcasting and **4,376.4 ms in a synchronous gameplay checkpoint**. That successful 521,134-byte write took 2.4 ms to capture, 0.2 ms to write, **4,373.5 ms to flush** and 0.3 ms to publish. The longest receiver gap ended 786.779 seconds after play began. The peaks are consistent with a shared event loop blocked by the disk flush. The measurement cannot distinguish storage contention from a suspended virtual machine or identify the exact reward.

The server reported clock, save latency, tick budget and event loop warnings. The longer 4,622.1 ms background save was asynchronous. Its duration alone does not measure time blocking a game update. The [earlier Mac run](endurance-0332.md) passed with a 535.6 ms maximum. Different machines and revisions prevent a direct regression claim.

## Decision

Keep the live limit at 200. Preserve the one-second threshold and save rewards before showing them. A fast average or a successful restart cannot excuse the failure. The [follow-up](delivery-0334.md) adds an isolated stall warning and measures the next routine write from completion. These changes prevent an immediate repeat write and make long waits easier to find. They cannot guarantee the first flush completes within budget.

The next architectural test should delay a real flush in one disposable room while another continues to play. Isolate that room's in-flight checkpoint from new actions, welcome messages, disconnects, shutdown and older background writes. Verify crash recovery and single publication before using an asynchronous barrier. The current [routine writer](../../src/server/checkpoint-writer.js) coalesces and supersedes requests. Passing its promise to the synchronous reward check would release uncommitted changes. A full two-hour repeat on the new revision is still required to claim endurance.

Reproduce with the [local procedure](../capacity.md#local-endurance). The original manual job kept its raw pair only on the runner. Its final report remains in the linked job log. Use the [zero additional cost policy](../workflow.md#zero-additional-cost) for every follow-up.
