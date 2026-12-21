---
id: DD-031
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Combat
status: active
---

# Pass the shade across the Crown of Night

Match both live boss scores to the rehearsals. Two players must exchange control at both handoffs. A lone mage can use a local mechanism. Old controls expire with their cue.

## Acceptance criteria

```gherkin
Scenario: Reverse the symbols
  Given a solo explorer at the suspended lens
  When the moon lens and its solo answer are operated
  Then the Many-Faced One is exposed for the four seconds in the score

Scenario: Trade the shade twice
  Given two eligible mages at the east and west shutters
  When they exchange shade then try the stale east cue and another single-handed pass
  Then both stale and repeated inputs are rejected until the partner closes the last shutter

Scenario: Close both shutters alone
  Given one explorer on the east platform
  When the explorer follows all four cues without a partner
  Then the solo lever covers both west cues and totality opens for five seconds
```

## Decisions

[An Hour Without Stars](../design/lethra.md) · [The Far Shores](../design/far-shores.md)

## Implementation

[lethra-encounters.js](../../src/expeditions/lethra/lethra-encounters.js) · [timed-ward.js](../../src/expeditions/timed-ward.js) · [expedition-actions.js](../../src/expeditions/expedition-actions.js) · [lethra-network.test.js](../../tests/lethra-network.test.js)

## Verification

[Executable steps](../../tests/lethra-steps.js) · [Checks and limits](../evidence/hour-without-stars.md)
