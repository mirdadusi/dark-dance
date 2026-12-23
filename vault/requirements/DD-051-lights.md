---
id: DD-051
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Keep the light and combat cues readable

Spend less work on shadow depth between draws while maintaining movement, hit warnings and markers on every play frame.

## Acceptance criteria

```gherkin
Scenario: Shadows between frames
  Given a balanced renderer with a moving sky
  When one second passes at sixty frames per second
  Then thirty shadow passes suffice and a jump refreshes immediately
```

## Low lighting

Keep a backlit monster's silhouette and clothing distinguishable without a reflection map. Use the existing hemisphere light to follow weather and interiors. Preserve the local mage's dedicated lighting and the full reflection path. See the [material shader](../../src/render/actors/surface-detail.js), [rendered comparison](../../tests/ultra-clarity-browser.mjs) and [evidence](../evidence/clarity.md).

## Decisions

[How a frame reaches the screen](../guide/frame-time.md)

## Implementation

[Runtime](../../src/render/frame-budget.js) · [Scene](../../src/render/view.js)

## Verification

[Steps](../../tests/frame-steps.js) · [Measurement](../../tests/frame-profile.mjs) · [Results and limits](../evidence/steady-stride.md)
