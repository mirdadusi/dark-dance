---
id: DD-045
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Cross the chalk highlands

Make all three New Horizons routes playable in order. Offer a sheltered path during the same starfall in every client.

## Acceptance criteria

```gherkin
Scenario: The third crossing
  Given a first visitor at the Yewbridge rail platform
  When they board for Chalkhaven and immediately take the return train
  Then both journeys are free and earlier chapters remain unclaimed

Scenario: The dust changes direction
  Given the last calm second on the high ridge
  When the world clock crosses the warning and both starfall boundaries
  Then the instrument and the sky agree on twelve seconds of warning and thirty-six seconds of falling stars
```

## Decisions

[A Nail for the Sky](../design/othrys.md) · [The Moving Heavens](../design/moving-heavens.md)

## Implementation

[othrys-plan.js](../../src/expeditions/othrys/othrys-plan.js) · [othrys-map.js](../../src/expeditions/othrys/othrys-map.js) · [othrys-art.js](../../src/expeditions/othrys/othrys-art.js) · [paths.js](../../src/world/paths.js) · [othrys-terrain.test.js](../../tests/othrys-terrain.test.js)

## Verification

[Executable steps](../../tests/othrys-steps.js) · [Checks and limits](../evidence/nail-for-the-sky.md)
