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

## Acceptance criteria

```gherkin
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
```

## Decisions

[Progress and recovery](../design/progress-commit.md)

## Implementation

[Commit rules](../../src/server/progress-commit.js) · [Room loop](../../src/rooms.js) · [Storage](../../src/server/party-store.js) · [Offline row cache](../../src/server/roster-pages.js)

## Verification

[Roster equivalence and failure checks](../../tests/roster-progress.test.js) · [Commit examples](../../tests/progress-steps.js) · [Two real clients](../../tests/rifts.test.js) · [Crash boundaries](../../tests/progress-crash.test.js) · [Resume attempts](../../tests/reconnect.test.js)
