---
id: DD-073
type: requirement
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Fights on the road

Veteran camps and elite patrols should have time to respond to a geared mage. Spell upgrades should still deliver their full damage, and a player who reads the enemy's warning should be able to evade.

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
```

## Decisions

[Field combat](../design/field-combat.md) defines the health curve, which enemies use it and how to counter their attacks.

## Implementation

[Health and rank](../../src/core/almanac.js) · [Spawn, movement and strikes](../../src/core/sim.js)

## Verification

[Executable steps](../../tests/field-combat-steps.js) · [Builds, encounters and saves](../../tests/elite-combat.test.js) · [Campaign](../../tests/sim.test.js)
