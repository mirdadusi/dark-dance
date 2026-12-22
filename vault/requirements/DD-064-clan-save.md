---
id: DD-064
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Realm
status: active
---

# Keep castle ownership and persistence consistent

A clan change must be durable before its success reaches another player.

## Acceptance criteria

```gherkin
Scenario: Last member
  Given the last member of Ravens owns a crown
  When the leave checkpoint fails
  Then the member and crown survive and a retry succeeds once
```

## Decisions

[Implementation and operational limits](../guide/safe-return.md) · [Earlier review](../guide/review-030.md)

## Implementation

[rooms.js](../../src/rooms.js) · [party-store.js](../../src/server/party-store.js)

## Verification

[Steps](../../tests/return-steps.js) · [clan-save.test.js](../../tests/clan-save.test.js) · [rooms.test.js](../../tests/rooms.test.js) · [Test record](../evidence/safe-return.md)
