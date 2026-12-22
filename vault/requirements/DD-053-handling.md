---
id: DD-053
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Keep movement and feedback consistent

Match mouse and trackpad travel. Keep a five-second local frame report so players can compare settings on their own display.

## Acceptance criteria

```gherkin
Scenario: Trackpad and wheel
  Given a wheel notch and a series of smaller trackpad movements
  When both inputs cover the same distance
  Then both zoom by the same amount without a large jump

Scenario: Reading performance while paused
  Given one uneven second of play
  When the player spends a minute in a menu
  Then the last game frame is still the slowest sample
```

## Decisions

[How a frame reaches the screen](../guide/frame-time.md)

## Implementation

[Runtime](../../src/client/controls.js) · [Report](../../src/client/frame-report.js)

## Verification

[Steps](../../tests/frame-steps.js) · [Browser check](../../tests/controls-browser.mjs) · [Results and limits](../evidence/steady-stride.md)
