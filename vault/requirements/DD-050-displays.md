---
id: DD-050
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Fit the screen without losing control

Change the 3D cost independently from the HUD. A poor stretch should recover gradually, while opening a menu or turning the phone should leave player preferences intact.

## Acceptance criteria

```gherkin
Scenario: A loaded desktop
  Given High graphics and automatic resolution
  When rendering continues at 35 frames per second for four seconds
  Then reduce the load while keeping the selected ceiling

Scenario: A large screen
  Given a high density phone, iPad and desktop display
  When the display turns from landscape to portrait
  Then each orientation has the same bounded game pixel count
```

## Decisions

[How a frame reaches the screen](../guide/frame-time.md)

## Implementation

[Runtime](../../src/client/mobile-runtime.js) · [Scene](../../src/render/view.js)

## Verification

[Steps](../../tests/frame-steps.js) · [Measurement](../../tests/frame-profile.mjs) · [Results and limits](../evidence/steady-stride.md)
