---
id: DD-051
type: requirement
project: '[[vault/projects/dark-dance]]'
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

## Decisions

[How a frame reaches the screen](../guide/frame-time.md)

## Implementation

[Runtime](../../src/render/frame-budget.js) · [Scene](../../src/render/view.js)

## Verification

[Steps](../../tests/frame-steps.js) · [Measurement](../../tests/frame-profile.mjs) · [Results and limits](../evidence/steady-stride.md)
