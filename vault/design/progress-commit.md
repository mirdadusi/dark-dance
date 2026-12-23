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

## One batch at a time

1. The host applies up to four 50 ms steps in a catch-up. The [event rules](../../src/server/progress-commit.js) select batches containing spoils, purchases, upgrades, quest progress, world outcomes and consumable use. A rift victory counts even when the last eligible contributor falls. A Tideweave heal consumes no potion. Movement, damage, telegraphs and non-consuming travel retain routine saves every three seconds.
2. Assign one opaque progress ID per selected batch. The [store](../../src/server/party-store.js) supersedes an older [background write](../../src/server/checkpoint-writer.js), captures the world and roster together, checks the byte limit, flushes a private temporary file and renames it over the prior checkpoint. Then the host may include these events in the next network frame. Ordinary crowd coalescing still applies.
3. On failure retain the final world and its one unpublished event batch in memory. Tell players the room has paused. Discard buffered commands, stop simulation for this room, decline welcomes and ignore new actions. A password proof that finishes during this interval must recheck the pause. The public status shows unavailable if this is the Vale. Other rooms continue after the failed write returns.
4. Retry the save after three seconds, sooner if someone leaves. Reuse the ID. Never repeat the kill, purchase, drop roll or XP calculation. A departure moves the mage into the dormant roster. Recheck trades and notify friends after saving. A [reconnect](../../src/net/reconnect.js) can retry a temporary saving response without spending its single-use ticket or reissuing a command. The existing 36-second deadline remains.
5. On success resume delivery, once, to remaining sockets. A disconnected mage gets the balance on the next welcome. A client with a full outgoing queue can miss the celebration and recover its state on a new baseline. A recently disconnected character's private events, level and travel notices cannot follow the account to another slot.

## Reusing offline records

From 0.33.1 a public roster at the existing 256-account threshold can reuse UTF-8 bytes between gameplay checkpoints. [The simulation](../../src/core/sim.js) owns active heroes. It has no reference to the offline roster. The [cache](../../src/server/roster-pages.js) lives in the store and never in a world or outgoing packet. Only the current generation is retained. A weak key lets removed entries be collected. Cached rows collectively fit within the public checkpoint limit after publication. The complete file is still assembled, flushed and replaced for every durable batch.

| Entry point | What it may reuse | When to use it |
| --- | --- | --- |
| `saveProgress` | Unchanged, offline public rows in schema 3 | The simulation commits a gameplay outcome or retries it |
| `save` | No encoded roster rows from earlier saves | Accounts, login changes, escrow, clans, social settings, moderation, departure or shutdown |
| `schedule` | Always captures independently. By default also clears the progress cache | Routine asynchronous snapshots. Only the room loop can identify a movement-only capture |

Always call the full checkpoint for new code that changes an account outside the simulation. A seller can earn gold or a moderator can expire a restriction on an object that keeps its identity. Clear the generation before attempting the transaction, including one staged on a room copy. On failure discard any tentative bytes, since rollback can change those objects again.

An active player always bypasses the cache. A deferred departure changes the hero or drop list even if another transaction has yet to run. Check the account key, hero, drops, profile, slot, bench and both cycle numbers. A new cycle invalidates expired ground loot. Serialize the header before yielding to the background writer. Its private copy of the active drop list lets it append unpaged drops without changing the map. All subsequent I/O operates on the serialized header.

The [full comparison](../../tests/roster-progress.test.js) ignores only the capture timestamp. It also checks a sale to a benched mage, a blocked transaction, account deletion, an older pending snapshot and a character entering and leaving between writes. [The codec tests](../../tests/drop-pages.test.js) cover position changes on load. See the [performance record](../evidence/checkpoints-0331.md) for what still consumes time.

## Limits and recovery

The additional top-level progress ID is optional for schemas 1–3. Existing checkpoints require no conversion. It identifies the last gameplay batch for restore checks. It does not deduplicate arbitrary client commands across sessions. Player-to-player trades, clans, accounts and the marketplace keep their own synchronous save and rollback rules. Solo storage is unchanged.

A process killed before the rename starts from the old checkpoint. A process killed after it starts from the new checkpoint, even if a packet never reached the winner. The host does not replay a pending batch from memory after a crash. This is a process-crash guarantee on a single local filesystem. Sudden power loss, loss of a disk and multiple writers are outside these tests. Never run two writers against the same directory.

Check [server health and backups](realm-ops.md) before intervening. A full drive or permissions problem may be repairable while the host retries. `CHECKPOINT_TOO_LARGE` means the serialized archive exceeded 1 MiB for a party or 32 MiB for the Vale. Freeing space cannot change that limit. Preserve the last good save, keep the host alive, restrict new play and rehearse a compatible format change in isolation. Never trim inventory or overwrite a live save to clear the alarm.

The whole-room write still occupies the server thread. The [timings](../evidence/production-033.md) give the cost at a saturated roster. For an incremental store, first replay old saves into a separate database, compare every balance and escrow entry, and demonstrate bounded recovery before changing the live reader. Retain the old program and its matching backup.

## Reproduce

Run `node --test tests/rifts.test.js tests/progress-crash.test.js tests/reconnect.test.js tests/checkpoint-writer.test.js`. The [rift case](../../tests/rifts.test.js) blocks the staging path while two sockets observe a killing blow. The [process case](../../tests/progress-crash.test.js) kills a separate loopback host at the two inventory boundaries without running shutdown hooks. The [examples](../../tests/progress-steps.js) cover repeated failure, outcome-only commits and ordinary rewards.
