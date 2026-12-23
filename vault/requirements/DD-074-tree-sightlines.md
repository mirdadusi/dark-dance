---
id: DD-074
type: requirement
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Follow the mage through trees

The player can follow their mage under a crown or behind a trunk without a visible oval through the forest. As the camera turns, a blocking tree recedes and returns as a whole. A nearby boss uses the same treatment. Apply the same rule to the scattered granite outcrops that used the tree shader. Keep other trees, collision, shadows and the player's chosen zoom.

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
```

## Decisions

[Forest sightlines](../design/tree-sightlines.md)

## Implementation

[Visibility calculation](../../src/render/world/tree-sightlines.js) · [Forests and shaders](../../src/render/world/wilds.js)

## Verification

[Camera examples](../../tests/tree-steps.js) · [Rendered tree test](../../tests/trees-browser.mjs)
