---
id: DD-048
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Give the existing cast a natural gaze

Retain the six appearances and light ash elves. Inspect the lids, lips and complexion at conversation distance. Reuse the two Abyss wardens in every rehearsal.

## Acceptance criteria

```gherkin
Scenario: Six returning mages
  Given the existing human, dwarf and dark elf saves
  When both appearances of each lineage enter the new region
  Then they retain their appearance and all six portrait keys remain distinct

Scenario: Same movement in practice and battle
  Given the forge and axle rehearsal cues
  When the engine resolves the live Othrys wardens
  Then the two existing rigs match the Atlas and each control has a corresponding animation phase
```

## Decisions

[A Nail for the Sky](../design/othrys.md) · [The Moving Heavens](../design/moving-heavens.md)

## Implementation

[expedition-cast.js](../../src/render/actors/expedition-cast.js) · [eyes.js](../../src/render/actors/eyes.js) · [visages.js](../../src/render/actors/visages.js) · [new-horizons.js](../../src/client/atlas/new-horizons.js) · [Mirror gaze](../../tests/othrys-gaze.test.js) · [Portrait lighting](../../src/render/conversation.js) · [Bram and Soren](../../src/render/actors/people.js) · [othrys-cast.test.js](../../tests/othrys-cast.test.js)

## Verification

[Executable steps](../../tests/othrys-steps.js) · [Checks and limits](../evidence/nail-for-the-sky.md)
