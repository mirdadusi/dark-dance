---
id: DD-056
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Keep four mages under one identity

The original login and social identity survive a switch. Dormant characters keep their own progress and must remain private.

## Acceptance criteria

```gherkin
Scenario: Old checkpoint
  Given a legacy public mage without slots
  When the owner opens the character list
  Then slot zero keeps the original sign-in and three spaces remain

Scenario: Private roster
  Given a second mage holding a private inventory
  When the owner opens the character list
  Then both names are visible without exposing gear or credentials
```

## Decisions

[Implementation guide](../guide/cinder-ring.md)

## Implementation

[server/characters.js](../../src/server/characters.js) · [server/party-store.js](../../src/server/party-store.js) · [client/roster.js](../../src/client/roster.js)

## Verification

[Steps](../../tests/ring-steps.js) · [characters.test.js](../../tests/characters.test.js) · [roster-browser.mjs](../../tests/roster-browser.mjs) · [Measurements](../evidence/cinder-ring.md)
