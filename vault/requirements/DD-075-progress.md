---
id: DD-075
type: requirement
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Confirm online progress only after a successful save

Players must be able to sign back in and keep an awarded mark, purchase, gold or loot. If the host cannot commit a reward, pause just that room, tell its players and retain the result for retry. Keep an uncommitted victory out of every live frame and new welcome. Do not replay actions from the pause. Routine movement still uses periodic saves. Solo browser storage is separate.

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
```

## Decisions

[Progress and recovery](../design/progress-commit.md)

## Implementation

[Commit rules](../../src/server/progress-commit.js) · [Room loop](../../src/rooms.js) · [Storage](../../src/server/party-store.js)

## Verification

[Commit examples](../../tests/progress-steps.js) · [Two real clients](../../tests/rifts.test.js) · [Crash boundaries](../../tests/progress-crash.test.js) · [Resume attempts](../../tests/reconnect.test.js)
