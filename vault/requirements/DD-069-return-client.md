---
id: DD-069
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Understand the same world on different clients

Show both versions and deliver translatable feedback with a stable action ID. Clients with legacy notices must still show readable messages.

## Acceptance criteria

```gherkin
Scenario: Wrapper version
  Given an existing iPhone launcher on the shared web build
  When the player opens version diagnostics
  Then the current game and the 0.11.0 shell are identified separately

Scenario: Combat travel
  Given a returning mage carrying a passage scroll during combat
  When the mage tries to travel to the first stone
  Then the travel warning has a Czech translation and the scroll is kept
```

## Decisions

[Implementation and operational limits](../guide/safe-return.md) · [Earlier review](../guide/review-030.md)

## Implementation

[mobile-runtime.js](../../src/client/mobile-runtime.js) · [index.js](../../src/i18n/index.js) · [sim.js](../../src/core/sim.js)

## Verification

[Steps](../../tests/return-steps.js) · [notice-events.test.js](../../tests/notice-events.test.js) · [client-build.test.js](../../tests/client-build.test.js) · [cross-platform.mjs](../../mobile/checks/cross-platform.mjs) · [Test record](../evidence/safe-return.md)
