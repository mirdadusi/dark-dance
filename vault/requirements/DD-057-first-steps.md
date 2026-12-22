---
id: DD-057
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Offer an optional in-world guide and timed jumps

Prompts follow the current mage on this device. The host resolves projectile clearance at contact time.

## Acceptance criteria

```gherkin
Scenario: Decline and replay
  Given a first visit to Sanctuary
  When the player declines then returns to the guide
  Then the offer stays hidden until the player restarts it

Scenario: Clear a low arrow
  Given a low arrow travelling through a mage
  When the same arrow crosses at takeoff and at the apex
  Then only the early crossing hits
```

## Decisions

[Implementation guide](../guide/cinder-ring.md)

## Implementation

[client/first-steps.js](../../src/client/first-steps.js) · [core/leap.js](../../src/core/leap.js) · [server/realm-input.js](../../src/server/realm-input.js)

## Verification

[Steps](../../tests/ring-steps.js) · [leap.test.js](../../tests/leap.test.js) · [sanctuary.test.js](../../tests/sanctuary.test.js) · [ring-browser.mjs](../../tests/ring-browser.mjs) · [Measurements](../evidence/cinder-ring.md)
