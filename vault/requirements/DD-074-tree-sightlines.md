---
id: DD-074
type: requirement
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Follow the mage past trees, stone and buildings

The player can follow their mage under a crown or behind a trunk without a visible oval through the forest. As the camera turns, a blocking tree recedes and returns as a whole. A nearby boss uses the same treatment. Apply the same rule to the scattered granite outcrops that used the tree shader. Keep other trees, collision, shadows and the player's chosen zoom. Blend partly transparent obstacles without stippled pixels, including at the tablet's lowest resolution.

When the camera moves near buildings, fade the obstructing facade and lights together. Preserve neighbouring plots in the same batch. Cut away roofs and walls cleanly inside buildings, keeping the floor. Stone pylons, waterfall rocks and animals crossing the lens should clear the mage without a screen-space dot pattern. Test moving cameras even when the exact location of a tester report is uncertain.

## Acceptance criteria

```gherkin
Scenario: See past one tree in landscape view
  Given a low camera following a mage past a fir
  When the line of sight moves from the trunk to open ground
  Then the whole fir fades back progressively and the tree behind the mage stays solid

Scenario: See through an overhead canopy
  Given a steep camera above an ash
  When the sightline crosses the crown above the mage
  Then the obscuring ash clears while a neighbouring tree remains

Scenario: Keep stones below the camera
  Given a low camera following a mage past a fir
  When the same route passes granite of different heights
  Then only a tall outcrop across the sightline recedes

Scenario: Turn through a partly visible fir
  Given a low camera following a mage past a fir
  When one of three trunks is partway through its fade
  Then only that trunk blends with the background and the extra draw stops when clear

Scenario: Keep the brazier solid at the side of the screen
  Given a low camera following a mage past a fir
  When a stone section passes from the sightline to the edge of the view
  Then the section moves from hidden through a smooth fade to fully solid

Scenario: Round the corner on a narrow street
  Given two facades in the same masonry batch
  When the camera moves past the first house
  Then only that house fades and the blend pass stops at the clear end
```

## Decisions

[Forest sightlines](../design/tree-sightlines.md) · [Stone and fire](../design/ruin-sightlines.md)

## Implementation

[Visibility calculation](../../src/render/world/tree-sightlines.js) · [Forests and shaders](../../src/render/world/wilds.js) · [Ruin visibility](../../src/render/world/ruin-sightlines.js) · [Ruins](../../src/render/realm.js) · [Buildings](../../src/render/world/masonry.js) · [Lamps](../../src/render/world/architecture.js) · [Waterfall](../../src/render/world/cascade.js) · [Waystones](../../src/render/world/waystones.js) · [Wildlife](../../src/render/world/fauna.js)

## Verification

[Camera examples](../../tests/tree-steps.js) · [Tree and building renders](../../tests/trees-browser.mjs) · [Cliffs and waystones](../../tests/world-cover.test.js) · [Sanctuary and weather](../../tests/ultra-clarity-browser.mjs)
