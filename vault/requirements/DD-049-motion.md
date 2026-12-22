---
id: DD-049
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Smooth the spaces between updates

A walk should look steady at 30, 60 and 120 Hz. Keep locations, hit tests and combat deadlines authoritative.

## Acceptance criteria

```gherkin
Scenario: Walking between snapshots
  Given a mage moving east at six metres per second
  When the browser draws a 20 Hz walk at three refresh rates
  Then each steady stride follows the server without extrapolating

Scenario: Sudden relocation
  Given a mage moving east at six metres per second
  When a transfer moves the mage across the world
  Then the very next frame uses the new location without crossing intervening land
```

## Decisions

[How a frame reaches the screen](../guide/frame-time.md)

## Implementation

[Runtime](../../src/render/presentation.js) · [Scene](../../src/render/view.js)

## Verification

[Steps](../../tests/frame-steps.js) · [Measurement](../../tests/frame-profile.mjs) · [Results and limits](../evidence/steady-stride.md)
