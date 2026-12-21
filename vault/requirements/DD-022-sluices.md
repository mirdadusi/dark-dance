---
id: DD-022
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Combat
status: active
---

# Break the two river wards together

The party solves each encounter using nearby mechanisms. A solo mage can operate both stations. If a partner misses the east control, give the next attempt the solo lever, then recount the party. An interaction accepted in one window must never solve the next one after a retry.

## Acceptance criteria

```gherkin
Scenario: Share a mill opening
  Given two mages at the wheel altar
  When one mage opens the inlet and tries the other wheel before the partner
  Then the ward holds until the partner drains the pit

Scenario: Reach the reflection alone
  Given one mage at the cedar shrine
  When the mage crosses and drops the gate then crosses again
  Then Hadrun becomes vulnerable and the active window survives a save
```

## Decisions

[Implementation notes](../design/selka.md) · [Expedition design](../design/far-shores.md)

## Implementation

[selka-encounters.js](../../src/expeditions/selka/selka-encounters.js) · [selka.js](../../src/expeditions/selka/selka.js) · [expedition-actions.js](../../src/expeditions/expedition-actions.js)

## Verification

[selka-steps.js](../../tests/selka-steps.js) · [selka-network.test.js](../../tests/selka-network.test.js) · [selka.test.js](../../tests/selka.test.js)
