---
id: DD-040
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Model wind, erosion and the returning cast

Use terrain height and existing rigs throughout. Keep the mage attached to the kite and keep enemy warning areas consistent with damage. Preserve all existing identities.

## Acceptance criteria

```gherkin
Scenario: Return to the same faces
  Given the cast of the two Avara rehearsals
  When the two live wardens are resolved for rendering
  Then they use the same two Abyss rigs and scores as the Atlas

Scenario: Walk on the weathered road
  Given the central path beneath Avara’s kite lines
  When the height and collision fields are sampled along the road
  Then every sample stays on a finite walkable surface
```

## Decisions

[A Bell in the Grass](../design/avara.md) · [The Moving Heavens](../design/moving-heavens.md)

## Implementation

[avara-art.js](../../src/expeditions/avara/avara-art.js) · [avara-terrain.js](../../src/expeditions/avara/avara-terrain.js) · [expedition-cast.js](../../src/render/actors/expedition-cast.js) · [avara-cast.test.js](../../tests/avara-cast.test.js) · [avara-terrain.test.js](../../tests/avara-terrain.test.js)

## Verification

[Executable steps](../../tests/avara-steps.js) · [Checks and limits](../evidence/bell-in-the-grass.md)
