---
id: DD-058
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Fight by consent and train in the Cinder Ring

No bystander becomes a target. Finishing a field duel carries a temporary cost across all mages of the winning account.

## Acceptance criteria

```gherkin
Scenario: Practice
  Given two mages training in the ring
  When the second accepts and the first lands the last blow
  Then both return to their original health with no mark or reward

Scenario: Field victory
  Given two mages challenging each other outside the ring
  When the second accepts and the first lands the last blow
  Then only the winner receives a two-minute mark
```

## Decisions

[Implementation guide](../guide/cinder-ring.md)

## Implementation

[core/arena.js](../../src/core/arena.js) · [world/arena.js](../../src/world/arena.js) · [client/arena-ui.js](../../src/client/arena-ui.js) · [render/cinder-ring.js](../../src/render/cinder-ring.js)

## Verification

[Steps](../../tests/ring-steps.js) · [arena.test.js](../../tests/arena.test.js) · [arena-network.test.js](../../tests/arena-network.test.js) · [ring-browser.mjs](../../tests/ring-browser.mjs) · [Measurements](../evidence/cinder-ring.md)
