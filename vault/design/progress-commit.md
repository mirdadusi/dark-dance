---
type: decision
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Save the reward before showing it

[DD-075](../requirements/DD-075-progress.md) covers the public Vale and private parties. The client can animate a spell immediately. Only the server can settle the outcome. A client entering a room receives the authoritative balances, drops and boss state in its welcome.

## What failed

Previously [the room loop](../../src/rooms.js) attempted a checkpoint for a rift reward and continued into network delivery even if the write failed. A winner could see the mark, a spectator could see the cooldown and a restarted host could still be fighting the same boss. Ordinary gold and loot could also be visible until the next routine save without ever reaching disk.

## Isolate the room during a gameplay write

The [previous Ubuntu failure](../evidence/endurance-0333.md) blocked every room in a disk flush. Hold one pending event batch per affected room. No other world must wait for that promise. Keep the existing 20 Hz clock. Private parties wait for their own write. The public Vale can advance within the limits below. Bound short catch-up work. A long storage pause must never cause unbounded simulation or fabricated network updates.

Do not grant admission, consume a return ticket, mutate social or economic state or expose a new character roster while its room has unpublished progress. Recheck after password verification. The ordinary input buffer can hold a brief tap. Discard buffered commands when a wait becomes a pause or the write fails. A departure immediately releases its socket. Suppress stale private events and notify contacts only after publication. A synchronous shutdown snapshot supersedes pending work, including callbacks arriving after a new process starts.

The [room loop](../../src/rooms.js) accepts the usual bounded inputs during a short wait. It can defer up to eight other messages per connected player in arrival order. At the first simulation update after 300 ms of waiting it shows a pause notice, clears pending commands and stops buffering. A paused room resumes without replaying missed actions. A short wait can accrue up to four steps. Each later update still advances at most four steps. Other parties have their own pending records. The public Vale is a single room, so a delayed Vale checkpoint can still delay everyone in the Vale.

During a short wait, [public sign-in, registration and character selection](admission.md) can stay on the original socket until the whole batch commits. The same 300 ms deadline applies to that batch. The room still refuses entry if storage pauses or fails.

## Public simulation and a delayed file

Keep two boundaries distinct. Simulation can advance from an immutable capture. Network publication must wait for durable progress. Advance at most four additional public steps while a write is pending, stopping at the first new durable result. Hold the events and acknowledgements. When the first succeeds, commit any new progress with a fresh ID before showing both results together. Do not advance again during that follow-up or while recovering from an error. On failure retain the whole unpublished event list and retry the current authoritative state without repeating any action. Limit catch-up to four steps. Earlier steps already simulated never run twice.

When several mages share the public realm and the first file remains unfinished for 75 ms, allow one extra stage containing the same immutable bytes. This is a hedged write. Both paths use the same permission, size check, flush, close and exclusive publication rules. Only the first successful publication can win. Bound the outstanding extra work across the store, including a slow loser. A late file may only remove its own stage. Preserve one logical write in the monitor. No arbitrary command deduplication is implied.

This choice targets an isolated slow file. A saturated volume can stall both paths. Keep the existing pause and retry for that case. The cost of the second stage can reach one additional 32 MiB public file. Never start a chain of replacements. Private rooms and a lone public player keep a single writer.

### Incremental storage decision

A journal of changed heroes alone cannot recover the world. The same step can change shared cooldowns, ground drops, quest triggers, market ownership, clan state and offline characters. Journal records would need atomic cross-record commit IDs, ordering with the synchronous account path, a bounded replay, compaction, backup coverage and rollback. A journal still needs a durable flush. For 0.33.6 keep the existing single-file reader and compare the bounded second write against the old delay. Revisit incremental storage if capture cost or repeated volume-wide stalls exceed the budget. Prove equivalence with the full roster before changing the reader.

## One batch at a time

1. The host applies up to four 50 ms steps in a catch-up. The [event rules](../../src/server/progress-commit.js) select batches containing spoils, purchases, upgrades, quest progress, world outcomes and consumable use. A rift victory counts even when the last eligible contributor falls. A Tideweave heal consumes no potion. Movement, damage, telegraphs and non-consuming travel retain routine saves every three seconds.
2. Assign one opaque progress ID per selected batch. The [store](../../src/server/party-store.js) supersedes an older [background write](../../src/server/checkpoint-writer.js), captures the world and roster together, checks the byte limit, flushes a private temporary file and renames it over the prior checkpoint. Then the host may include these events in the next network frame. Ordinary crowd coalescing still applies.
3. On failure retain the final world and its one unpublished event batch in memory. Tell players the room has paused. Discard buffered commands, stop simulation for this room, decline welcomes and ignore new actions. A password proof that finishes during this interval must recheck the pause. The public status shows unavailable if this is the Vale. Other rooms keep advancing while the file is written, flushed and closed.
4. Retry the save after three seconds, sooner if someone leaves. Reuse the ID. Never repeat the kill, purchase, drop roll or XP calculation. A departure moves the mage into the dormant roster. Recheck trades and notify friends after saving. A [reconnect](../../src/net/reconnect.js) can retry a temporary saving response without spending its single-use ticket or reissuing a command. The existing 36-second deadline remains.
5. On success resume delivery, once, to remaining sockets. A disconnected mage gets the balance on the next welcome. A client with a full outgoing queue can miss the celebration and recover its state on a new baseline. A recently disconnected character's private events, level and travel notices cannot follow the account to another slot.

## After a long flush

The [two-hour Ubuntu run](../evidence/endurance-0333.md) exposed a 4.37 second flush. A deadline set before that write had already expired when it returned. Count three seconds from the completion of a synchronous attempt, including an error. This avoids an immediate redundant movement save on success and a loop of consecutive automatic attempts on failure. Keep the earlier deadline for departures, the final shutdown checkpoint and immediate saves on new durable events. A synchronous transaction can still stall the process. A pending gameplay flush holds only its room. Moving a blocking operation into a promise without isolating the mutable room would let pending rewards escape.

## Puzzle clues and character choices

A quest message can report a reward or just show a clue. Previously, three incorrect Othrys wheel placements followed by the correct answer caused four immediate saves. The [wheel example](../../tests/progress-steps.js) now shows all four messages and requests one immediate save for the completed chapter. The chapter still pays 460 gold. A different reward in the same step still requires a checkpoint.

The [simulation](../../src/core/sim.js) identifies each unchanged clue when the puzzle resolves. This applies to the Lethra dial and lock, Avara lines and loom, Mireth graft, Othrys tracing, the three practice stations, the Dhoram fork and the Norrveil organ. A missed note that resets a partial sequence keeps its previous save. Repeating that mistake at zero gives the same clue without another immediate write. Every unmarked quest message still requires a save, even if it has exactly the same text.

Talent and mastery selections used to wait for a later save because they change stats without producing messages. After the usual level, points and selection checks, the simulation now marks a successful choice on that step’s event list. The [room loop](../../src/rooms.js) carries the mark through a catch-up of up to four steps and saves the final state once. An empty list can represent a blocked choice. Keep it until the save succeeds, then resume with the new selection and any point deduction applied exactly once. Rejected choices are unchanged.

The [signals](../../src/core/progress.js) use weak references to the original event objects and lists. Preserve these objects and use `appendProgress` when combining steps. The wire messages and checkpoint format are unchanged. The [focused tests](../../tests/progress-signals.test.js) exercise each puzzle family, mixed batches and a restored party before the next routine save. The checkpoint counts measure the cost of these interactions only.

## Reusing offline records

From 0.33.1 a public roster at the existing 256-account threshold can reuse UTF-8 bytes between gameplay checkpoints. [The simulation](../../src/core/sim.js) owns active heroes. It has no reference to the offline roster. The [cache](../../src/server/roster-pages.js) lives in the store and never in a world or outgoing packet. Only the current generation is retained. A weak key lets removed entries be collected. Cached rows collectively fit within the public checkpoint limit after publication. The complete file is still assembled, flushed and replaced for every durable batch.

| Entry point | What it may reuse | When to use it |
| --- | --- | --- |
| `commitProgress` | Unchanged, offline public rows in schema 3 | The live simulation commits or retries a gameplay outcome asynchronously |
| `saveProgress` | The same unchanged rows | Synchronous reference for compatibility checks and offline measurements |
| `save` | No encoded roster rows from earlier saves | Accounts, login changes, escrow, clans, social settings, moderation, departure or shutdown |
| `schedule` | Always captures independently. By default also clears the progress cache | Routine asynchronous snapshots. Only the room loop can identify a movement-only capture |

Always call the full checkpoint for new code that changes an account outside the simulation. A seller can earn gold or a moderator can expire a restriction on an object that keeps its identity. Clear the generation before attempting the transaction, including one staged on a room copy. On failure discard any tentative bytes, since rollback can change those objects again.

An active player always bypasses the cache. A deferred departure changes the hero or drop list even if another transaction has yet to run. Check the account key, hero, drops, profile, slot, bench and both cycle numbers. A new cycle invalidates expired ground loot. Serialize the header before yielding to the background writer. Its private copy of the active drop list lets it append unpaged drops without changing the map. All subsequent I/O operates on the serialized header.

The [full comparison](../../tests/roster-progress.test.js) ignores only the capture timestamp. It also checks a sale to a benched mage, a blocked transaction, account deletion, an older pending snapshot and a character entering and leaving between writes. [The codec tests](../../tests/drop-pages.test.js) cover position changes on load. See the [performance record](../evidence/checkpoints-0331.md) for what still consumes time.

## Limits and recovery

The additional top-level progress ID is optional for schemas 1–3. Existing checkpoints require no conversion. It identifies the last gameplay batch for restore checks. It does not deduplicate arbitrary client commands across sessions. Player-to-player trades, clans, accounts and the marketplace keep their own synchronous save and rollback rules. Solo storage is unchanged.

A process killed before the rename starts from the old checkpoint. A process killed after it starts from the new checkpoint, even if a packet never reached the winner. The host does not replay a pending batch from memory after a crash. This is a process-crash guarantee on a single local filesystem. Sudden power loss, loss of a disk and multiple writers are outside these tests. Never run two writers against the same directory.

Check [server health and backups](realm-ops.md) before intervening. A full drive or permissions problem may be repairable while the host retries. `CHECKPOINT_TOO_LARGE` means the serialized archive exceeded 1 MiB for a party or 32 MiB for the Vale. Freeing space cannot change that limit. Preserve the last good save, keep the host alive, restrict new play and rehearse a compatible format change in isolation. Never trim inventory or overwrite a live save to clear the alarm.

Encoding the snapshot and publishing by rename still occupy the server thread. Gameplay file writes, flushes and closes run asynchronously. The [timings](../evidence/production-033.md) give the cost at a saturated roster. For an incremental store, first replay old saves into a separate database, compare every balance and escrow entry, and demonstrate bounded recovery before changing the live reader. Retain the old program and its matching backup.

## Reproduce

Run `node --test tests/rifts.test.js tests/progress-crash.test.js tests/reconnect.test.js tests/checkpoint-writer.test.js`. The [rift case](../../tests/rifts.test.js) blocks the staging path while two sockets observe a killing blow. The [process case](../../tests/progress-crash.test.js) kills a separate loopback host at the two inventory boundaries without running shutdown hooks. The [examples](../../tests/progress-steps.js) cover repeated failure, outcome-only commits and ordinary rewards.

## Capturing the world header

The [simulation](../../src/core/sim.js) gives solo callers an independent version 2 snapshot. On the host, `roomSaveView` borrows nested encounter records only during synchronous [archive capture](../../src/server/party-store.js). Characters belong in roster rows. Only hostile shots outside duels survive. A separate drop array allows appending dormant loot without changing the map. Finish encoding the header before yielding, including on the background path. Never retain this view across an `await`.

The [equivalence check](../../tests/roster-progress.test.js) compares both paths against the previous detached snapshot and alters live enemies, bolts and drops while a save is in flight. Two captures previously cloned the entire map twice. They now require zero full map clones and restore the same encounter. This reduces preparation work. File flushing and atomic replacement still apply.

Small synchronous checkpoints now encode the header and roster together. This avoids assembling a second string from individual rows. Large public rosters still reuse cached UTF-8 bytes. Movement saves still encode active characters before yielding and stream the remaining rows in bounded chunks.

The synchronous transaction writer first opens a private stage exclusively. Only an existing stage requires cleanup and a second exclusive open. An interrupted writer can leave one of these files behind. Keep the original checkpoint until the new file is fully written, flushed with `fsyncSync`, closed and renamed. The [failure test](../../tests/checkpoint-writer.test.js) interrupts the flush and verifies that the descriptor closes, the old balance is readable and the next attempt succeeds. Compare [save timings](realm-ops.md#find-the-cost-of-a-synchronous-save) with the measurements from the [paired test](../evidence/checkpoints-0333.md).

## Isolating gameplay writes

The [party store](../../src/server/party-store.js) captures the full gameplay archive before yielding. This keeps private account rows, dormant drops, encounter changes and the progress ID together. Asynchronous file operations write a unique private stage, flush it and close the descriptor. Each room has one pending gameplay commit. The store cancels older movement writes for that room and declines routine writes during the commit. Other rooms can save independently.

A general transaction or final shutdown checkpoint supersedes the pending writer by room code, including when a transaction uses a copy of the room. Once the asynchronous file closes, the host rechecks ownership before publishing. The ownership check and atomic replacement run in the same JavaScript turn. An old callback cannot rename a newer writer's stage. Failure preserves the last published checkpoint. Supersession resolves false and is never proof of a committed reward. The [storage checks](../../tests/gameplay-storage.test.js) exercise these boundaries with a real file and a controlled flush.
