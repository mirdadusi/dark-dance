---
id: DD-006
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Sustained active population

A thousand registered accounts do not demonstrate a playable realm. Require 60 seconds with 1,000 active clients using the target encrypted path, at least 99% simulation speed, at least eight updates per player per second, a 95th percentile update gap below 200 ms, the requested sampling rate, chat, movement, casts, clean disconnect accounting and a complete save reload. Repeat the test from a separate generator before increasing public admission. During every complete ten-second interval at least 950 clients must move and at least 950 must cast successfully.

## Acceptance criteria

```gherkin
Scenario: Refuse a false positive based on socket count
  Given a one-minute 1000-player result
  When the world advances only 55 seconds
  Then the capacity check fails even though every connection survived

Scenario: Detect idle accounts after an initial burst
  Given a one-minute 1000-player result
  When most mages stop attacking in the last ten seconds
  Then the capacity check fails its sustained activity rule
```

## Decisions

[Design record](../design/ADR-001-realm.md)

## Implementation

[src/rooms.js](../../src/rooms.js) · [src/server/realm-clock.js](../../src/server/realm-clock.js) · [tools/capacity-report.mjs](../../tools/capacity-report.mjs)

## Verification

[Executable example](../../tests/behaviour.test.js) · [tests/realm-capacity.mjs](../../tests/realm-capacity.mjs) · [tests/combat-profile.mjs](../../tests/combat-profile.mjs) · [tests/replica-profile.mjs](../../tests/replica-profile.mjs)

[Iron Vigil test record](../evidence/iron-vigil.md)
