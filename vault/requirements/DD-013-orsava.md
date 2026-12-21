---
id: DD-013
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Cross the Glass Road and break the second sun

A mage of any level can board at the Red Scar. Cinder Steps has a safe return barge. Rescue Nima on the Glass Road and bring her compass to Sada in Veyra. The city has separate entrances to the Kiln of Mirrors and the Inverted Court. Players may complete both dungeons alone or together. Each quest reward belongs to one mage.

## Acceptance criteria

```gherkin
Scenario: Board with a companion
  Given two new mages at the Red Scar
  When both cross and only one accepts Iven’s request
  Then both can sail back free and only the volunteer is seeking Nima

Scenario: Split the mirror puzzle
  Given a mage beside each mirror in the Kiln
  When they turn both mirrors twice and approach the copper lock together
  Then only one Many-Faced One appears and both mirrors stay aligned

Scenario: Dodge a returned spell
  Given a fireball reflected down the west lane
  When its caster crosses east and casts another spell during the warning
  Then the reflection still lands in the west and grants no kill

Scenario: Hold an anchor through a checkpoint
  Given Azra charging an inversion beside a tethered mage
  When the saved encounter resumes and the mage holds position
  Then the cage opens for fourteen seconds and the mage earns assist credit on stable ground
```

## Decisions

[Routes, timing and rewards](../design/continents.md) · [Encounter ownership](../design/architecture.md)

## Implementation

[Stops](../../src/expeditions/orsava/orsava-plan.js) · [Combat rules](../../src/expeditions/orsava/orsava.js) · [Shade and collision](../../src/expeditions/orsava/orsava-obstacles.js) · [Cities](../../src/expeditions/orsava/orsava-cities.js) · [Dungeons](../../src/expeditions/orsava/orsava-temples.js) · [Glass compass](../../src/expeditions/orsava/orsava-ui.js) · [Realm delivery](../../src/server/realm-stream.js)

## Verification

[Scenario steps](../../tests/sun-steps.js) · [Full solo journey and edge cases](../../tests/orsava.test.js) · [Two online clients](../../tests/orsava-network.test.js) · [Release evidence](../evidence/second-sun.md)
