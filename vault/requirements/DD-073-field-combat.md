---
id: DD-073
type: requirement
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Fights on the road and beyond

Veteran camps, elite patrols, garrisons, dungeon packs, expedition sentries and rift waves should have time to respond to a geared mage. Protect the entry fights and leave summoned reinforcements on their lighter budgets. Spell upgrades should still deliver their full damage, and a player who reads the enemy's warning should be able to evade.

The opening level 1 and 2 encounters may still end in one hit. Keep the three entry rifts playable with starting equipment. Beyond the first journey's Lantern Scar, a living contributor still in the ring recovers health and mana between waves. Spectators receive no refill.

## Acceptance criteria

```gherkin
Scenario: A powerful opening spell
  Given a level 10 mage with a honed Cinderbrand facing a level 10 patrol wraith
  When the mage opens with Potency Tempest
  Then the wraith takes all 810 damage and a follow-up Arc Bolt finishes it

Scenario: Leaving the strike circle
  Given an elite patrol knight within sweeping distance
  When the mage walks out of the announced opening sweep
  Then the blow lands at the original aim point and misses the mage

Scenario: Returning to an unfinished fight
  Given a checkpoint with a half-wounded veteran at a camp
  When the game restores the encounter twice
  Then the veteran has the new health budget and remains half wounded

Scenario: An endgame wave withstands a strong opening
  Given a level 100 mage entering the Ascended Crown alone
  When the mage strikes the wave archer with a Potency Tempest and a direct Dawnspike shard
  Then the archer survives and its wounds persist through a reload

Scenario: A later journey keeps the first rift meaningful
  Given a level 25 mage replaying Lantern Scar on the seventh journey
  When the Bellkeeper appears after the second wave
  Then his health exceeds one honed Potency Tempest
```

## Decisions

[Field combat](../design/field-combat.md) defines the health curve, which enemies use it and how to counter their attacks.

## Implementation

[Health and rank](../../src/core/almanac.js) · [Spawn, movement and strikes](../../src/core/sim.js) · [Rifts](../../src/expeditions/rifts/rifts.js) · [Raids](../../src/world/vigil.js)

## Verification

[Executable steps](../../tests/field-combat-steps.js) · [Builds, encounters and saves](../../tests/elite-combat.test.js) · [Campaign](../../tests/sim.test.js) · [Level sweep](../../tests/monster-coverage.test.js) · [Measurements and limitations](../evidence/monster-coverage.md)
