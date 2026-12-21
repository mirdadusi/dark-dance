---
id: DD-015
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Restore the sky over Norrveil

Board the icebreaker at Stormglass Ridge and meet Yrsa in Hushwater. Recover the fallen star and take it to Torven in Skallvik. Solve the organ puzzle in the Tilted Abbey and carry one shared lantern through the Black Meridian. A lone mage can complete both routes. A party can split the work, including passing the lantern at a stand.

The Hollow Cantor warns an aisle before his chord strikes. Hadrun’s wake marks the floe that will sink. His reflection takes damage during the dive. Each living contributor in the chamber advances their own quest. Returning to Torven after victory grants the embroidered star mantle once.

## Acceptance criteria

```gherkin
Scenario: Play the organ without sound
  Given two mages at the abbey organ with the Moon glyph lit
  When one plays Star too soon and the pair retry using the visible glyphs
  Then the mistake clears the sequence and the corrected melody awakens one Cantor

Scenario: Retrieve the lantern after a disconnect
  Given a lantern bearer has nearly reached the Drift stand
  When the bearer disconnects and two companions reach for the lantern together
  Then the nearest stand releases the only light to exactly one companion

Scenario: Resume a dive
  Given Hadrun has sunk the centre floe and a mage has struck his reflection
  When the realm restarts and the mage rejoins before the ice returns
  Then the same floe is submerged for the remaining dive time and the hit still counts

Scenario: Share credit for defeating the Cantor
  Given one mage has wounded the Cantor beside two companions
  When a second mage finishes the fight while the third watches
  Then both attackers earn a kill and passage to the Meridian and the spectator earns neither
```

## Decisions

[Routes and progression](../design/continents.md) · [Boundaries between simulation and clients](../design/architecture.md)

## Implementation

[Landmarks](../../src/expeditions/norrveil/norrveil-plan.js) · [Shared puzzles and personal rewards](../../src/expeditions/norrveil/norrveil.js) · [Boss phases](../../src/expeditions/norrveil/norrveil-encounters.js) · [Travel and trade rules](../../src/expeditions/expedition-actions.js) · [Terrain and collision](../../src/expeditions/norrveil/norrveil-obstacles.js)

## Verification

[Scenario steps](../../tests/north-steps.js) · [Solo route and save checks](../../tests/norrveil.test.js) · [Two live players and server restarts](../../tests/norrveil-network.test.js)
