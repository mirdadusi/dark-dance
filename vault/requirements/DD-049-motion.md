---
id: DD-049
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Smooth the spaces between updates

A walk should look steady at 30, 60 and 120 Hz. Keep locations, hit tests and combat deadlines authoritative.

At 15, 30, 60 and 120 Hz the same accelerating Mirror Hound or Hadrun should arrive on the same pair of paws. A stop should settle within 0.4 seconds. The [strike requirement](DD-004-combat.md) covers bracing through the next attack.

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

[How a frame reaches the screen](../guide/frame-time.md) · [Stride timing](../design/ADR-002-rigs.md#supporting-the-body)

## Implementation

[Runtime](../../src/render/presentation.js) · [Scene](../../src/render/view.js) · [Stride clock](../../src/render/motion/motion.js) · [Four-legged rig](../../src/render/actors/quadruped.js)

## Verification

[Steps](../../tests/frame-steps.js) · [Strides at different rates](../../tests/strike-motion.test.js) · [Measurement](../../tests/frame-profile.mjs) · [Results and limits](../evidence/steady-stride.md)
