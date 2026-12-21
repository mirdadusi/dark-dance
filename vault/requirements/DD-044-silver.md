---
id: DD-044
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Light the returning cast

Soften heavy facial features and lift dark elf skin toward a light neutral ash. Retain all six existing mage choices. Liora and Orren use their original armor rigs and respond to the fight clock.

## Acceptance criteria

```gherkin
Scenario: Existing faces
  Given the mage choices before the forest crossing
  When both dark elf appearances are selected
  Then each still resolves to its original dark elf identity and the mage roster has six choices

Scenario: Match the royal court
  Given the two Mireth rehearsal scores
  When the renderer receives a live Grove or Nursery warden
  Then the existing Abyss rigs and their opening gestures match the two rehearsals
```

## Decisions

[The Orchard Below](../design/mireth.md) · [The Moving Heavens](../design/moving-heavens.md)

## Implementation

[expedition-cast.js](../../src/render/actors/expedition-cast.js) · [dark-elf.js](../../src/render/actors/dark-elf.js) · [shores-ui.js](../../src/client/atlas/shores-ui.js) · [mireth-cast.test.js](../../tests/mireth-cast.test.js)

## Verification

[Executable steps](../../tests/mireth-steps.js) · [Checks and limits](../evidence/orchard-below.md)
