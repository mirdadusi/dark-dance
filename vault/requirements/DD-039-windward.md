---
id: DD-039
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Combat
status: active
---

# Catch Varro and balance Vesper’s nave

Require cooperative handoffs for eligible pairs. Offer both controls to a lone mage. Match live cues to the Atlas. Only a timed opening allows damage.

## Acceptance criteria

```gherkin
Scenario: Catch a partner’s cage
  Given two mages on opposite winches in the Sky Gaol
  When one lowers the cage and tries to answer their own cue
  Then only the other mage can set the brake and open Varro’s guard

Scenario: Balance the ship
  Given a lone mage at the starboard cleat
  When the mage plays both pairs of the Basilica score
  Then the strike window and the protected keel agree with the Atlas
```

## Decisions

[A Bell in the Grass](../design/avara.md) · [The Moving Heavens](../design/moving-heavens.md)

## Implementation

[avara-encounters.js](../../src/expeditions/avara/avara-encounters.js) · [timed-ward.js](../../src/expeditions/timed-ward.js) · [avara-network.test.js](../../tests/avara-network.test.js)

## Verification

[Executable steps](../../tests/avara-steps.js) · [Checks and limits](../evidence/bell-in-the-grass.md)
