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

Scenario: Stillglass emerges from totality
  Given a freshly loaded view with no direct light
  When totality continues across a camera cut and daylight begins to return
  Then draw depth only at entry and the cut until the first lit frame refreshes it

Scenario: Changing the shadow budget
  Given a WebGL renderer using directional PCF shadows
  When the player selects Ultra then disables and restores shadows
  Then keep full depth and linear comparison with one byte of scratch colour per pixel

Scenario: Return to the road after changing graphics
  Given a tablet displaying Balanced with shadows
  When the player chooses Low and then changes resolution alone
  Then prepare the new lighting once without repeating work for a pixel change
```

## Shadow preparation

On a manual lighting change in Settings, start preparing the world and waterfall shaders in the new lighting while the menu can still cover the scene. Do not block movement, delay a network update or change the light count. Ignore resolution-only changes and leave the automatic controller independent. See [shader changes](../design/travel-preparation.md#switching-graphics-in-settings).

On the world camera, reuse completed depth when the key light contributes exactly zero. A first draw, a jump or changed shadow settings still need a valid depth target. Refresh as soon as the key returns even at very low intensity. Keep the existing cadence while lit and leave the portrait camera independent.

Switching shadows off and back on at fixed quality must release the old target and restore the shadow shader without a restart. The world and portrait must each follow their own setting.

On a successful first draw with shadows enabled, keep the already compiled, untextured character depth variants available for a later camera turn. A hidden caster may enter the light well after the first frame. Bound ownership to one depth material per face orientation in the current renderer. Release temporary samples on failure or cancellation and retain no costume, character, texture or scene for this purpose.

## Shadow memory

Keep the same shadow edges, contrast and update timing in the world and portraits. On the game's WebGL 2 directional PCF path, request one byte per pixel for the unused colour attachment. Preserve the selected shadow size, depth precision, comparison and filtering. Release the target on a size change or when shadows turn off. Other shadow algorithms, reversed depth and unsupported layouts keep Three's allocation.

## Low lighting

Keep a backlit monster's silhouette and clothing distinguishable without a reflection map. Use the existing hemisphere light to follow weather and interiors. Preserve the local mage's dedicated lighting and the full reflection path. See the [material shader](../../src/render/actors/surface-detail.js), [rendered comparison](../../tests/ultra-clarity-browser.mjs) and [evidence](../evidence/clarity.md).

## Decisions

When a building crosses the edge of the screen, keep any shadow it casts into view. The camera and light can see different parts of the street. Use the weather-adjusted light for the current depth pass. Keep the existing light matrix between refreshes. An attack aimed at the player must retain its warning even when the attacker is behind the camera. See [building shadows](../design/scenery-visibility.md) and [actor bounds](../design/actor-visibility.md).

[Shadow target and memory budget](../design/shadow-target.md) · [How a frame reaches the screen](../guide/frame-time.md)

## Implementation

[Runtime](../../src/render/frame-budget.js) · [Scene](../../src/render/view.js) · [Shadow preparation](../../src/render/shadow-programs.js)

[Shadow target](../../src/render/shadow-target.js) · [Portrait lighting](../../src/render/conversation.js)

## Verification

[First light and full-day tests](../../tests/lighting-work.test.js) · [Shadow pass counts](../../tests/lighting-profile.mjs)

[DD-050 camera and moon examples](DD-050-displays.md) · [Shadow pass tests](../../tests/scenery-visibility.test.js) · [Late shadow caster](../../tests/loading.test.js) · [Wind-up from behind](../../tests/visibility-browser.mjs) · [0.34.1 measurements](../evidence/visibility-0341.md)

[Steps](../../tests/frame-steps.js) · [Measurement](../../tests/frame-profile.mjs) · [Results and limits](../evidence/steady-stride.md)

[Shadow memory steps](../../tests/asset-steps.js) · [Target format, reuse and release](../../tests/shadow-target.test.js) · [WebGL storage comparison](../../tests/asset-budget-browser.mjs)
