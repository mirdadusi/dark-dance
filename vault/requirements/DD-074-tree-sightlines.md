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

At walking distance the player must see why movement stops. Keep an identifiable trunk, boulder or wall at the contact point even when it lies directly between the camera and the mage. Keep the mage's upper body legible. An obstacle beyond the mage in the direction of travel should stay solid when the camera is low. Preserve normal collision and allow sliding and backing away. Apply this to solo and online movement, at Low and full detail, with and without a boss nearby. Keep the existing fade for distant obstructions.

Keep the requested landscape distance and shoulder offset while approaching a wall from the open side of a street. Only a wall between mage and lens can pull in the camera. Turning the lens through that wall should still shorten the distance. Preserve this distinction in portrait and landscape, across zoom settings and after fast travel.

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

Scenario: Identify a solid obstruction at the mage's feet
  Given a walking route to a Vale fir, a boulder and a Rookhaven wall
  When the mage presses against each obstacle and turns the camera
  Then each contact remains visible from both sides and the mage can step away

Scenario: Approach a market house from an open street
  Given a shoulder camera looking toward a clear stretch of Rookhaven wall
  When the mage walks all the way to the wall in both screen orientations
  Then the camera holds its distance and shoulder offset until turned through the wall
```

## Decisions

[Forest sightlines](../design/tree-sightlines.md) · [Stone and fire](../design/ruin-sightlines.md)

## Implementation

[Shared radii](../../src/world/grove.js) · [Contact and base](../../src/render/world/contact.js) · [Visibility calculation](../../src/render/world/tree-sightlines.js) · [Forests and shaders](../../src/render/world/wilds.js) · [Ruin visibility](../../src/render/world/ruin-sightlines.js) · [Ruins](../../src/render/realm.js) · [Buildings](../../src/render/world/masonry.js) · [Lamps](../../src/render/world/architecture.js) · [Waterfall](../../src/render/world/cascade.js) · [Waystones](../../src/render/world/waystones.js) · [Wildlife](../../src/render/world/fauna.js)

[Camera rig](../../src/render/camera.js) · [Swept lens](../../src/render/lens-clearance.js)

## Verification

[Camera and cell boundaries](../../tests/camera.test.js)

[Camera examples](../../tests/tree-steps.js) · [Walking into obstacles](../../tests/contact-steps.js) · [Contact route](../../tests/contact-route.js) · [Rendered contact](../../tests/contact-browser.mjs) · [Tree and building renders](../../tests/trees-browser.mjs) · [Cliffs and waystones](../../tests/world-cover.test.js) · [Sanctuary and weather](../../tests/ultra-clarity-browser.mjs)
