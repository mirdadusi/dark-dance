---
id: DD-065
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Realm
status: active
---

# Preserve loot across large roster checkpoints

Keep the realm file bounded, retaining unclaimed drops and their owners. Reject invalid pages before a world becomes playable.

## Acceptance criteria

```gherkin
Scenario: Dormant inventory
  Given a dormant character with a stack of unclaimed scrolls
  When the host packs and restores the roster
  Then every drop keeps its original identity and owner
```

## Decisions

[Implementation and operational limits](../guide/safe-return.md) · [Earlier review](../guide/review-030.md)

## Implementation

[party-store.js](../../src/server/party-store.js) · [drop-pages.js](../../src/server/drop-pages.js)

## Verification

[Steps](../../tests/return-steps.js) · [drop-pages.test.js](../../tests/drop-pages.test.js) · [roster-scale.mjs](../../tests/roster-scale.mjs) · [Test record](../evidence/safe-return.md)
