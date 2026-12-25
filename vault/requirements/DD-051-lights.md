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

## Shadow preparation

On a successful first draw with shadows enabled, keep the already compiled, untextured character depth variants available for a later camera turn. A hidden caster may enter the light well after the first frame. Bound ownership to one depth material per face orientation in the current renderer. Release temporary samples on failure or cancellation and retain no costume, character, texture or scene for this purpose.

## Low lighting

Keep a backlit monster's silhouette and clothing distinguishable without a reflection map. Use the existing hemisphere light to follow weather and interiors. Preserve the local mage's dedicated lighting and the full reflection path. See the [material shader](../../src/render/actors/surface-detail.js), [rendered comparison](../../tests/ultra-clarity-browser.mjs) and [evidence](../evidence/clarity.md).

## Decisions

When a building crosses the edge of the screen, keep any shadow it casts into view. The camera and light can see different parts of the street. Use the weather-adjusted light for the current depth pass. Keep the existing light matrix between refreshes. An attack aimed at the player must retain its warning even when the attacker is behind the camera. See [building shadows](../design/scenery-visibility.md) and [actor bounds](../design/actor-visibility.md).

[How a frame reaches the screen](../guide/frame-time.md)

## Implementation

[Runtime](../../src/render/frame-budget.js) · [Scene](../../src/render/view.js) · [Shadow preparation](../../src/render/shadow-programs.js)

## Verification

[DD-050 camera and moon examples](DD-050-displays.md) · [Shadow pass tests](../../tests/scenery-visibility.test.js) · [Late shadow caster](../../tests/loading.test.js) · [Wind-up from behind](../../tests/visibility-browser.mjs) · [0.34.1 measurements](../evidence/visibility-0341.md)

[Steps](../../tests/frame-steps.js) · [Measurement](../../tests/frame-profile.mjs) · [Results and limits](../evidence/steady-stride.md)
