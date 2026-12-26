---
id: DD-075
type: requirement
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Confirm online progress only after a successful save

Players must be able to sign back in and keep an awarded mark, purchase, gold or loot. If the host cannot commit a reward, pause just that room, tell its players and retain the result for retry. Keep an uncommitted victory out of every live frame and new welcome. Do not replay actions from the pause. Routine movement still uses periodic saves. Solo browser storage is separate.

In large public worlds, keep gameplay checkpoints fast by reusing the encoded rows of mages who remain offline. The file must contain the same world, characters and balances as a fresh full save. An account change, rollback, disconnect or earlier background write must never make an old balance reappear.

The host may serialize a view of the current world directly. Both immediate and background saves must capture the same encounter before control returns to play, without altering live shots, drops or actors. Solo callers still receive an independent snapshot.

For online characters, a successful talent or mastery choice must survive the same interruption as an awarded item. Save it before showing the changed stats. Rejected selections need no write. A player can retry an unchanged puzzle answer and still receive the same clue without making everyone wait for a checkpoint. Preserve every existing save for an answer that changes the puzzle, including resets.

A synchronous write may take longer than the ordinary three-second save interval. Start the next routine save or failure retry interval only when the write finishes. A new reward, transaction, explicit shutdown or earlier departure deadline still takes priority. Never show uncommitted changes to hide the wait.

Gameplay writes and disk flushes must leave the host free to advance other rooms, process sockets and monitor health. Keep the private party waiting. A public room may simulate up to four more steps without broadcasting until its first immutable capture is durable. If a second step grants progress, save the follow-up before releasing either result. Stop advancing at that boundary. One logical commit per room may be in flight. A shared public room may make one extra physical copy of exactly the same bytes after a delay. A late copy must never publish over a later generation. Never accept a pending promise as proof of publication. A failed operation clears queued gameplay input, retains the exact batch and retries under the original ID. Shutdown must fence late callbacks. Explicit account and trade transactions retain their own commit boundary.

A brief gameplay save should not force an arriving player to sign in twice. Let registration, sign-in or a character choice finish once the entire current reward batch commits. Bound the wait by the room's existing 300 ms pause threshold. Reject a slow, failed, replaced or overloaded save with the existing saving response. Recheck the live socket, account and capacity after waiting. Never replay a credential change or a return ticket.

## Acceptance criteria

```gherkin
Scenario: Admission waits for the entire reward batch
  Given a public reward whose write has not yet finished
  When an arriving mage waits during two consecutive reward writes
  Then admission opens once after both rewards are durable

Scenario: A second reward while the Vale is saving
  Given a public reward whose write has not yet finished
  When the next simulated step earns another reward
  Then neither reward is visible until both checkpoints succeed in order

Scenario: Limit work during a storage outage
  Given a public reward whose write has not yet finished
  When the disk stays busy through ten more scheduled steps
  Then only four steps advance and no unconfirmed frame is sent

Scenario: A reward is waiting for storage
  Given two rooms and an unfinished reward write in the first
  When another room earns gold before the first write finishes
  Then the second room publishes independently and the first confirms its reward once after storage succeeds

Scenario: Storage rejects an in-flight reward
  Given two rooms and an unfinished reward write in the first
  When the first write fails and the pending reward is saved again
  Then no buffered command or duplicate reward survives the retry

Scenario: Recover a blocked victory
  Given a rift victory and two unsuccessful saves
  When the host retries the frozen result and storage recovers
  Then one committed victory reaches players and no action is replayed

Scenario: Protect ordinary spoils
  Given a moving party with spells in flight
  When a mage collects gear and gold in one step
  Then only the reward step requires a blocking save

Scenario: An unclaimed victory still changes the world
  Given a rift with only a spectator left in the ring
  When the last wave clears without an eligible mage
  Then the cooldown and victory wait for a save even without a payout

Scenario: An offline sale followed by a reward
  Given a large Vale roster with a cached offline merchant
  When an offline payout commits before a second gameplay save
  Then the seller keeps the payout and unchanged mages need no new encoding

Scenario: A long disk flush consumes more than one save interval
  Given a room whose next reward must reach disk
  When a successful write and a failed retry each take over four seconds
  Then each completion leaves a full three seconds before another scheduled write

Scenario: A wrong tracing still gives direction
  Given a mage aligning the wheel tracing in Othrys
  When the mage tries three wrong positions then finds the missing tooth
  Then each clue reaches the mage and only the reward triggers a save

Scenario: Permanent character choices survive a failed save
  Given a mage with unspent talent and mastery choices
  When the host fails to save each valid choice once
  Then each retry keeps the original selection and no rejected choice triggers a save
```

## Decisions

[Progress and recovery](../design/progress-commit.md) · [Admission during a save](../design/admission.md) · [Contested transfers](../design/economy-recovery.md)

## Implementation

[Commit rules](../../src/server/progress-commit.js) · [Authentication](../../src/server/citizens.js) · [Character choice](../../src/server/characters.js) · [Choice and hint signals](../../src/core/progress.js) · [Room loop](../../src/rooms.js) · [Storage](../../src/server/party-store.js) · [Offline row cache](../../src/server/roster-pages.js)

## Verification

[Admission proof and rotation](../../tests/recovery.test.js) · [Delayed public writes](../../tests/public-persistence.test.js) · [200-player fault injection](../evidence/public-0336.md) · [Market and trade recovery](../evidence/economy-0336.md)

[Roster equivalence and failure checks](../../tests/roster-progress.test.js) · [Commit examples](../../tests/progress-steps.js) · [Puzzle feedback and character choices](../../tests/progress-signals.test.js) · [Two real clients](../../tests/rifts.test.js) · [Crash boundaries](../../tests/progress-crash.test.js) · [Resume attempts](../../tests/reconnect.test.js)

[Two-hour Ubuntu run and blocking flush](../evidence/endurance-0333.md)

[Separate rooms during an unfinished save](../../tests/progress-isolation.test.js) must prove another party can play and save while rewards remain private until publication. A retry, disconnect or shutdown must preserve a consumable change exactly once.

## Gameplay checkpoint storage

Capture the exact world and every character before returning control to play. A slow write for one room must allow a different room to save. Keep the prior file readable until the new bytes are written, flushed and closed successfully. A newer transaction or shutdown checkpoint wins even if an earlier write finishes later. Reject an overlapping gameplay commit for the same room and keep routine movement writes from replacing the unpublished result. Verify the [storage ordering and failure cases](../../tests/gameplay-storage.test.js).

A [public reconnect](../../tests/progress-isolation.test.js) during an unfinished save must leave its return ticket usable exactly once after publication. A successful return shows the committed balance without replaying the old potion effect.

The [controlled replay](../evidence/isolation-0335.md#controlled-replay) must also hold a public save for the length of the previously observed flush. Verify that a separate party can enter, receive updates and commit while the public balance is still unpublished.
