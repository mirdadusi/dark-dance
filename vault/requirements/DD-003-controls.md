---
id: DD-003
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Realm
status: active
---

# Responsive controls

Each control sample can issue a spell or menu command. Gentle steering can reuse the previous direction within the 300 ms server lease. A stopped stick must stop the mage immediately. A quiet player still receives world events.

## Acceptance criteria

```gherkin
Scenario: Stop and cast between movement renewals
  Given a mage running north
  When the stick drifts, stops and a spell is tapped
  Then the channel sends the stop and spell immediately and coalesces the drift
```

## Decisions

[Design record](../design/ADR-001-realm.md)

## Implementation

[src/net/control-channel.js](../../src/net/control-channel.js) · [src/main.js](../../src/main.js) · [src/rooms.js](../../src/rooms.js)

## Verification

[Executable example](../../tests/behaviour.test.js) · [tests/traffic.test.js](../../tests/traffic.test.js) · [tests/gamepad-browser.mjs](../../tests/gamepad-browser.mjs)

[Iron Vigil test record](../evidence/iron-vigil.md)
