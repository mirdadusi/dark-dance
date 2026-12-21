---
id: DD-036
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Study the returning cast in motion

Improve the existing characters, armor, beasts and warden animation. Keep all six mage looks and all current identities.

## Acceptance criteria

```gherkin
Scenario: Recognise the wardens
  Given the six proposed dungeon portraits
  When the rig for each portrait is resolved
  Then each reuses a different existing abyss boss and stays within the mesh budget
```

## Decisions

[The Moving Heavens](../design/moving-heavens.md) · [Light and motion](../design/moving-sky.md)

## Implementation

[actors.js](../../src/render/actors/actors.js) · [choreography.js](../../src/render/motion/choreography.js) · [heavens-cast.test.js](../../tests/heavens-cast.test.js)

## Verification

[Executable steps](../../tests/heavens-steps.js) · [Checks and limits](../evidence/moving-heavens.md)
