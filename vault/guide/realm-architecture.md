---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Who owns a mage, a command and a saved world?

[Architecture](architecture.md) · [Follow one spell](network.md) · [Server operations](../design/realm-ops.md) · [Source index](source-map.md)

Imagine a mage drinks the last potion just as the connection drops. The player's screen may still show a full bottle. To find the correct balance, trace three separate facts. Did the host apply the command? Did it commit the resulting state? Did this browser receive a new view? The answers can differ.

## Process boundaries

```mermaid
flowchart TD
  Input[Browser or mobile controls] --> Mode{Session}
  Mode -->|Solo| Local[Browser simulation]
  Local --> Save[Origin storage]
  Local --> Screen[Presentation and HUD]
  Mode -->|Online| WS[WebSocket]
  WS --> Gate[Admission and socket ownership]
  Gate --> In[Per-player input]
  In --> Sim[Authoritative room simulation]
  Sim --> Commit{Durable change?}
  Commit -->|Yes| Disk[Commit reward checkpoint]
  Disk -->|Success| Budget[Check queue for this reader]
  Disk -->|Failure| Hold[Freeze affected room and retry]
  Hold --> Disk
  Commit -->|No| Budget
  Budget -->|Ready| View[Project shared scene and private fields]
  Budget -->|Blocked| Skip[Forget baseline and skip state]
  View --> Read[Rebuild client state]
  Read --> Screen
```

This diagram follows gameplay. Account transactions, trades and periodic movement saves take the separate paths below. The host checks a reader's queue before spending work on its view.

| State | Owner and lifetime | Consequence for a developer |
|---|---|---|
| Solo world | [Browser session](../../src/main.js) and its local `dd.solo` snapshot | The page advances [the shared rules](../../src/core/sim.js). A menu stops the regular solo loop. A menu action can still run one short step. No public account receives these changes. |
| Public Vale | [One room](../../src/rooms.js) in the Node host, restored from the configured data directory | Each online character appears once in `world.players`. Profiles and dormant saves belong to the separate account roster. A doorway changes who sees the character. |
| Invitation party | A separate world chosen by its five-letter code | Up to eight connected mages share its game state. Save the private return token to recover the same mage. Party combat and loot stay in that world. |
| Command authority | One [socket owner](../../src/server/realm-ownership.js) per online mage per room | Check the peer object on input and close. A late close from an earlier connection cannot remove the replacement. |
| Presentation | The device's reconstructed state, predicted pose and effect queue | Drawing a potion animation cannot award health. A new welcome replaces the view and resets prediction. |

[The HTTP entry point](../../server.js) serves the game, exposes health and availability, and attaches the room manager. The manager starts after the host owns its listening port. It loads an existing public save before starting the clock. A damaged public save blocks public entry while the HTTP listener may still answer. A missing file allows a fresh realm to start on demand. Check the directory and service identity before treating an empty roster as lost data.

There is one writer per data directory. Each world runs in memory. All rooms on this host share one JavaScript event loop. Splitting a crowd into visible areas reduces replication work. It leaves combat, scheduling and durable state in the original process. A synchronous save or expensive calculation can delay other rooms. Running a second host against the same directory would create independent simulations and conflicting writers.

## Admission and trust

The client submits intent. The host supplies the player ID from the connection, looks up the current mage and checks whether the action is legal. Inspect [the connection handler](../../src/rooms.js) before extending the protocol.

* Published hosts check the configured HTTPS origin. A proxy must preserve the matching host and WebSocket upgrade. The optional forwarded address is used for limits only through an explicitly trusted loopback proxy that overwrites that header. The public admission path also checks the origin independently of invitation credentials.
* [Authentication](../../src/server/citizens.js) limits requests and allows up to three concurrent password derivations. An authenticated roster can wait for [character choice](../../src/server/characters.js) without reserving a seat. Up to four saves share one account identity. Selection checks the current account, active owner, suspension, slot and capacity again.
* During a brief gameplay write, [admission](../design/admission.md) can wait on the same socket before authentication, after password derivation or at roster selection. Each logical write admits up to eight waiters and retains its original 300 ms deadline. A failed write cannot release a welcome. A closed roster cannot claim a mage.
* The party invitation permits a new join when required. The personal token resumes one particular mage. Public return tickets live in process memory, rotate after successful return and can survive a qualifying disconnect for 40 seconds. A sign-out revokes the ticket. A host restart requires public sign-in again.
* Keep player messages, raw socket captures, proofs, invitations, tickets, private reports and saves out of the documentation and routine logs. [Moderation](../../src/server/moderation.js) and [optional diagnostic submissions](diagnostic-reports.md) have separate storage and review paths.

## The lifetime of one command

Read [the clock contract](../requirements/DD-001-clock.md), [controls](../../src/net/control-channel.js), [input acceptance](../../src/server/realm-input.js) and [movement prediction](../../src/client/prediction.js) side by side.

| Input or clock | Lifetime | Reason and test |
|---|---|---|
| Stick direction | The browser samples online controls on a 30 Hz timer. Steady movement refreshes around 160 ms. A button can send between samples. Host motion expires after more than 300 ms without a direction sample. | Idle connections need little traffic. A button-only action preserves the steering lease. [Traffic checks](../../tests/traffic.test.js) |
| Jump, cast and menu actions | One pending jump flag, one pending cast with its aim, up to eight valid actions in arrival order. Consume at most one from each group per host step. | A short tap survives a neutral sample. New casts can replace a pending cast. A full action queue cannot grow further. |
| Host simulation | [Clock](../../src/server/realm-clock.js) targets 50 ms steps. Run at most four overdue steps per callback. Beyond 20 overdue steps reset the deadline. | Each 50 ms step runs two 25 ms simulation slices. Apply one-shot actions once. Bound catch-up work so sockets can run. |
| Local visual response | Hold up to 32 sent directions. Replay from the last host position using shared collision rules. Limit projection to 300 ms after the snapshot. An unconfirmed opening gesture expires after 350 ms. | The owner-only `ack` identifies the consumed movement sample. Check the resulting state or matching cast event separately to confirm an outcome. [Response examples](../../tests/response-steps.js) |
| Delivery | Ordinarily one broadcast per update. Above 128 public players, combine two steps for about 10 deliveries per second. During backlog the threshold can rise to four or eight pending steps. | Keep one-shot events until the broadcast. The browser can draw many frames between messages. [Delivery contract](../requirements/DD-008-delivery.md) |

During a short write the input path can separately defer up to eight non-input messages per connected peer. A pause or failure discards buffered work. A disconnect releases socket ownership immediately. [Reconnect](../../src/net/reconnect.js) retries only the return request for up to 36 seconds. It never resends a purchase, potion action or password.

## Who sees the result?

A **baseline** is the last state the sender expects this reader to have reconstructed. A **patch** changes that state. It is safe to omit a value only when the receiver has the right baseline.

```mermaid
sequenceDiagram
    participant H as Host
    participant A as Mage A
    participant B as Mage B
    H->>A: Welcome and first reset
    H->>B: Welcome and first reset
    H->>A: Changes since previous view
    Note over H,B: B has too much data queued
    H->>H: Forget B's baseline and skip B
    H->>A: Continue normal delivery
    Note over H,B: B drains the queue
    H->>B: Reset with current zone, hero and drops
```

1. [Zone selection](../../src/server/world-zones.js) uses the same interior boundaries as simulation. [The broadcaster](../../src/server/realm-stream.js) builds occupied zones once per broadcast. Above 64 mages it groups them in six-metre cells. The shared list keeps up to twelve mages within 48 metres of the cell centre. The search ends after a complete ring fills the list. Previous neighbours get a small preference to reduce flicker.
2. Same-zone friends within range, duel and trade partners, siege participants and selected encounter roles can add rows. Enemy and projectile visibility use separate rules. A hostile bolt can still matter when its caster is outside the list. [Region clocks](../../src/server/region-stream.js) hide sibling fights. [Crossing tests](../../tests/zone-steps.js) cover changes between views.
3. [Public patches](../../src/net/scene-delta.js) reuse encoded rows only for compatible prior membership and packing. [Private hero fields](../../src/net/hero-snapshot.js), personal drops and private events are added per recipient. An empty drops array clears the list. Omission retains it. [Party patches](../../src/net/party-stream.js) instead preserve the shared map, all party drops and exact enemy order.
4. [Continuity](../../src/net/continuity.js) checks the previous broadcast token and viewer identity. A missed projection requires a full baseline. The [delivery gateway](../../src/server/delivery-gateway.js) stops state delivery at 256 KiB queued, resumes at 64 KiB or less and terminates a still-blocked connection after five seconds. A single state or welcome above 1 MiB closes the connection. Draining restores current state without replaying missed effects.
5. The client decodes [packed effects](../../src/net/packed.js), then [reconstructs the view](../../src/net/stream.js). Apply removals before replacements. Preserve the previous state long enough for menu and HUD comparisons. Try [three deliveries in memory](network.md#reconstruct-three-deliveries-without-starting-a-server) to see a reset without using a host.

## What survives a restart?

| Path | Commit boundary | Failure behavior |
|---|---|---|
| Solo | The browser deep-copies the world and writes to local storage about every 2.5 seconds and on additional lifecycle events. | A storage warning means the latest change may be missing on reload. |
| Routine online movement | Normally scheduled about every three seconds. The [ordered writer](../../src/server/checkpoint-writer.js) combines queued requests and captures the latest state at the head of the queue. | A newer durable action supersedes stale work. A sudden process loss can lose movement since the last checkpoint. |
| Gameplay reward or consumed potion | [Progress commit](../../src/server/progress-commit.js) holds events and client-visible state until publication. Public play can advance up to four additional steps. A second durable change stops advancement and requires a follow-up save. | On failure freeze the room, clear buffered commands and retry the unpublished batch. Other rooms can advance while file I/O is pending. |
| Account creation, character switch or trade settlement | An explicit checkpoint completes before success. Inspect [character selection](../../src/server/characters.js), [trading](../../src/server/trade.js) and [market](../../src/server/market.js) for staged state and rollback. | A failed transaction must leave ownership and balances consistent. [Economy recovery tests](../../tests/economy-recovery.test.js) |
| Recovery, deletion or a conduct decision | The host commits profile changes before acknowledging a reset, erasing a player or enforcing a new restriction. Pending cases belong to the private checkpoint. The [operator queue](../../src/server/review-inbox.js) stays outside backup generations. | A failed review write restores the case and keeps the decision queued. Each attempt rechecks the filing deadline. See [restricted account recovery](safe-return.md#recover-a-restricted-account) and [the restore test](../../tests/commons.test.js). |

[The store](../../src/server/party-store.js) captures active heroes separately from the world and encodes dormant entries in the roster. A gameplay write uses private temporary files, flushes and closes the file, checks ownership and publishes by rename. If a public file is slow with multiple players, one additional copy of the same captured bytes may start after 75 ms. Only one can publish. This costs storage and cannot fix a saturated volume. [Save ordering](../design/progress-commit.md) explains why synchronous transactions invalidate cached offline entries.

For [public defenses](../design/field-combat.md#public-caravan-and-gate-defenses), the server keeps one number on the active character. `vigilRun` starts at zero. A successful hit records the world day for a road ambush and its negative for a gate attack. The marker travels through the existing private hero update and checkpoint. A hit alone uses the normal save cadence. An earned reward uses the progress commit. A crash before a routine checkpoint can lose an uncommitted hit.

[Resuming a hero](../../src/core/sim.js) accepts the marker only on the same saved hero ID during that exact active event. The account can use one ID for several slots. [Slot selection](../../src/server/characters.js) takes the selected character's own record. A fresh join ignores an imported marker. Older saves start without credit and a new hit establishes it. A stale marker is harmless because the current event must match. A restart after victory cannot issue the bonus again. Public neighbors see the shared outcome with no participation field or personal receipt. The host must protect its private files. A manually rewritten server checkpoint is outside the client trust boundary.

Rolling back to 0.37.0 restores proximity sharing and discards this optional field when the hero next joins. Keep the current committed balances and world outcome. Check [character switching](../../tests/characters.test.js), [defender privacy](../../tests/defense-credit.test.js) and [socket recovery](../../tests/defense-network.test.js) in a disposable world.

In the potion example, an unprocessed command spends nothing. A committed use survives even if its confirmation was missed. After a process interruption the last successful file determines what can be recovered. Check the restored count before trying again. Never infer a second action from a missing animation.

## Trace the potion in a disposable world

Use the repository's existing dependencies and run from the game root. The [isolation fixture](../../tests/progress-isolation.test.js) uses temporary files, local WebSockets and an explicit release signal on one file flush. It never needs a real account.

```sh
node --test --test-name-pattern='Registration on one socket|A slow public write' tests/progress-isolation.test.js
node --test tests/realm-ownership.test.js tests/party-stream.test.js tests/owner-updates.test.js
```

1. In the first test watch the owner's inventory in memory and the count loaded by `first.read()`. Disk still contains three potions while the new count is waiting. The arriving player has an open socket but no welcome.
2. Follow `release(true)` into `publishProgress` in [rooms.js](../../src/rooms.js). The released frame contains one potion use. The persisted count becomes two. The waiting registration succeeds on that same connection.
3. In the slow test the write outlasts the admission deadline. The original registration receives `saving`. A later explicit registration can use the name. For a debugger walkthrough avoid long pauses in these timing tests. The [two-write example](../../tests/progress-steps.js) isolates the commit sequence from sockets.
4. Inspect the second command when changing identity or replication. These tests cover a stale owner's departure, the invitation stream's shared state and public owner changes after a missed send.

## Diagnose and release

| Symptom | First observations | Verification |
|---|---|---|
| The home page loads but entry fails | Compare `/health` version with `/realm-status` availability, capacity and online count. Check WebSocket origin, proxy prefix, roster and save warnings. | [Admission tests](../../tests/progress-isolation.test.js) and [credential races](../../tests/recovery.test.js) |
| One player freezes | Compare local frame times, received updates and queue skips. Look for an owner reset, dropped socket or stale acknowledgement. | [Queue checks](../../tests/delivery-gateway.test.js), [owner updates](../../tests/owner-updates.test.js) and [reconnect](../../tests/reconnect.test.js) |
| Many players freeze together | Compare receiver gaps with host clock, simulation, broadcast, synchronous saves and asynchronous progress timings. A long async flush can overlap useful work. | [Dashboard](../design/realm-ops.md#interpret-the-measurements) and [isolated simulation tracing](../design/simulation-trace.md) |
| A character or item is missing | Preserve the files. Check the selected mode and save directory, active slot, last completed checkpoint and market escrow. | [Storage ordering](../../tests/gameplay-storage.test.js), [backup tests](../../tests/realm-backup.test.js) and [recovery rehearsal](../evidence/recovery-0360.md) |

A published public host normally records private five-second [operator samples](../../src/server/realm-ops.js). Check the sample age and alert lists. A green HTTP response alone cannot establish gameplay health. Keep the public admission limit at **200** pending the [independent encrypted capacity test](../requirements/DD-006-capacity.md). The [local trials](../evidence/reliability-0360.md#connected-local-clients) used synthetic clients on the same computer.

Before switching versions, test a disposable copy with both readers, check the [schema rules](network.md#evolve-a-checkpoint-safely) and follow the [recovery procedure](../design/realm-ops.md#stage-a-recovery-copy). Check for active connections before stopping the writer. Verify the stopped save and preserve the prior program. After startup, compare health, expected roster, market and progression, then check a [returning browser with its old cache](platforms.md). If rollback is needed, reconcile later account removals, credential changes and trades before reopening. Restoring an older file blindly can undo confirmed changes.
