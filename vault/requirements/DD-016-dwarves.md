---
id: DD-016
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Choose a dwarf and keep earned gear

A player can choose a dwarf woman or man at creation or at the mirror. Human and dark elf saves remain valid. Appearance changes fit clothing and accessories to the mage. A shorter silhouette gives the same spell power, travel speed and combat reach.

## Acceptance criteria

```gherkin
Scenario: Return to the mirror
  Given a dark elf woman with the star mantle saved before the dwarf field existed
  When she chooses a dwarf man in the mirror and reloads the world
  Then the dwarf keeps the mantle and power with exactly one lineage selected

Scenario: Let a companion see a change
  Given a dwarf with a private wallet and a companion on compact delivery
  When the dwarf switches to a dark elf and then a human
  Then the companion sees three distinct looks and no wallet or quest record

Scenario: Keep the mantle attached
  Given a human woman wearing fitted armor and the star mantle
  When the mirror previews a dwarf woman and a dwarf man
  Then both shorter models keep their face and mantle bound to the equipped skeleton
```

## Decisions

[Shared rig](../design/ADR-002-rigs.md) · [Appearance and transport](../design/architecture.md)

## Implementation

[Lineage selection](../../src/core/lineage.js) · [Mirror](../../src/client/mage-choice.js) · [Braids and beard](../../src/render/actors/dwarven-groom.js) · [Northern equipment](../../src/render/actors/northern-regalia.js) · [Public rows](../../src/server/realm-stream.js)

## Verification

[Executable steps](../../tests/milestone-steps.js) · [Touch and desktop walkthrough](../../tests/norrveil-browser.mjs) · [Portrait provenance](../../ARTWORK.md)
