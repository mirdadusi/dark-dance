---
id: DD-030
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Read the eclipse on the lunar plateau

The eclipse is a shared world-time clue. The belfry and meridian ring can be solved at any hour. A saved alignment survives reconnecting.

## Acceptance criteria

```gherkin
Scenario: Noon loses a star
  Given two clocks reading the last minute of the plateau cycle
  When the bells reach second 140 and the cycle repeats
  Then both skies show forty seconds of totality and clear together at 180

Scenario: Reflect the fifth hour
  Given a mage with a lens in the belfry
  When the mage chooses the fifth hour and then its reflection
  Then only the reflected seventh hour opens the Vault

Scenario: Read the engraved bearings
  Given an explorer at the meridian ring outside totality
  When the explorer tries north then turns west one step and reloads
  Then the northwest alignment can open the Crown immediately and pays once
```

## Decisions

[An Hour Without Stars](../design/lethra.md) · [The Far Shores](../design/far-shores.md)

## Implementation

[lethra.js](../../src/expeditions/lethra/lethra.js) · [lethra-ui.js](../../src/expeditions/lethra/lethra-ui.js) · [lethra-map.js](../../src/expeditions/lethra/lethra-map.js) · [lethra-plan.js](../../src/expeditions/lethra/lethra-plan.js)

## Verification

[Executable steps](../../tests/lethra-steps.js) · [Checks and limits](../evidence/hour-without-stars.md)
