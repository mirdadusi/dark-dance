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
```

## Decisions

[Use the shape of the river and the water depth to control waves](../design/puddles.md).

## Implementation

[Water surface and wakes](../../src/render/world/cascade.js) · [Rain on paving and soil](../../src/render/realm.js)

## Verification

[Executable steps](../../tests/puddles-steps.js) · [Water geometry](../../tests/cascade.test.js) · [Terrain seams](../../tests/terrain-pressure.test.js)
