---
id: DD-071
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Recognizable player on a small screen

On mobile Low, the player should recognize their mage, staff and school crest while moving. Keep manual zoom, separate character detail settings and the existing resolution budget.

## Acceptance criteria

```gherkin
Scenario: A closer starting view on a tablet
  Given a Low tablet rendering the world at 658 by 395
  When the initial camera frames a 2.1 metre mage on level ground
  Then the mage spans at least 60 pixels overhead and 140 in landscape

Scenario: A visible school crest under frame pressure
  Given a starter mage with automatic character detail on mobile Low
  When adaptive detail switches to the compact rig
  Then the cape retains its 26 by 10 cells within the original starter triangle budget

Scenario: A Hadrun encounter interrupts background preparation
  Given a cold Hadrun rig
  When a second rig finishes while the first is paused between slices
  Then two independent skeletons share one complete skin without publishing a partial mesh
```

## Decisions

[Rendering budget and exceptions](../design/rig-construction.md)

[Frame the mage and preserve the moving cloth](../design/hero-detail.md). Desktop and higher mobile settings keep the wider starting view.

## Implementation

[Creature ownership](../../src/render/actors/quadruped.js) · [Geometry slices](../../src/render/actors/mesh-buffer.js)

[Frame budget](../../src/render/frame-budget.js) · [Camera and hero selection](../../src/render/view.js) · [Outfit](../../src/render/actors/actors.js) · [Cloth sampling](../../src/render/actors/patch-index.js) · [Light return](../../src/render/actors/surface-detail.js)

## Verification

[Interrupted build steps](../../tests/rig-work-steps.js) · [Rig comparison](../../tests/rig-profile.mjs)

[0.34.4 evidence](../evidence/combat-0344.md) · [Regression tests](../../tests/rig-construction.test.js)

[Executable steps](../../tests/hero-detail-steps.js) · [Detail changes and material sharing](../../tests/actor-pressure.test.js) · [Camera clearance](../../tests/camera.test.js)

The [first-encounter check](../../tests/rig-work-steps.js) runs with a [fresh module cache](../design/rig-construction.md#replaying-a-first-encounter) so earlier combat examples cannot turn it into a warm-load check.
