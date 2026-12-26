---
id: DD-072
type: requirement
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Calm standing water in the Vale

A puddle should reflect the sky and respond to footsteps. Flowing waves and white foam belong in the river and below the falls.

## Acceptance criteria

```gherkin
Scenario: Still water at different depths
  Given a shallow puddle and a deeper pond outside the Vale river
  When the game streams the water at those points
  Then both hold water without a downstream current

Scenario: Running water in the channel and below the falls
  Given the Vale river and the outer pools of both waterfalls
  When the game streams the water at those points
  Then the channel and both plunge pools retain full current

Scenario: Reach the wet edge of Veilfall
  Given a terrain patch at the Veilfall waystone
  When the renderer builds the water and its banks
  Then only vertices used by wet triangles reach the water buffers and the full shoreline is intact
```

## Decisions

At the [snow line](../design/moving-sky.md#the-northern-snow-line) only the remaining liquid fraction produces rings and wind ripples. Snow can brighten the ground. Keep standing water still on Minimal and leave the direction and speed of the river unchanged.

[Use the shape of the river and the water depth to control waves](../design/puddles.md). Stream the same wet triangles at every terrain tier. A dry tile allocates no water mesh, and a tiny puddle keeps the original tile bounds for sorting with spells and other transparent surfaces.

## Implementation

[Water surface and wakes](../../src/render/world/cascade.js) · [Rain on paving and soil](../../src/render/realm.js)

## Verification

[0.34.5 device and rendering checks](../evidence/viewport-0345.md)

[Executable steps](../../tests/puddles-steps.js) · [Water geometry](../../tests/cascade.test.js) · [First arrival comparison](../../tests/water-profile.mjs) · [Terrain seams](../../tests/terrain-pressure.test.js)
