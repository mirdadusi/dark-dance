---
id: DD-055
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Keep player control of rendering detail

A user can select shadow detail independently from the drawing buffer. High-density devices respect a pixel ceiling.

## Acceptance criteria

```gherkin
Scenario: Independent shadows
  Given a phone with the High preset
  When the player disables shadows
  Then the scene keeps High resolution and no shadow map

Scenario: Tablet ceiling
  Given a 2732 by 2048 tablet display
  When the player requests 125 percent of Ultra
  Then the scene stays within three million pixels
```

## Decisions

[Implementation guide](../guide/cinder-ring.md)

## Implementation

[client/mobile-runtime.js](../../src/client/mobile-runtime.js) · [render/frame-budget.js](../../src/render/frame-budget.js) · [render/view.js](../../src/render/view.js)

## Verification

[Steps](../../tests/ring-steps.js) · [controls-browser.mjs](../../tests/controls-browser.mjs) · [frame-profile.mjs](../../tests/frame-profile.mjs) · [Measurements](../evidence/cinder-ring.md)
