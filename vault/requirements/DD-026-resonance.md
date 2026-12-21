---
id: DD-026
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Combat
status: active
---

# Answer the Hanging Choir and cool the Crucible

Use actual quest stages and existing bosses. Each handoff belongs to one timed cue. A late packet never counts as a fresh action.

## Acceptance criteria

```gherkin
Scenario: Split the ropes
  Given two eligible players gathered at the organ
  When the first player rings low and tries high before the partner
  Then only the other player can answer high and a final low exposes the Cantor

Scenario: Temper the iron
  Given one player at the casting bed
  When the player vents, quenches and vents without a partner
  Then Inara opens for the time printed in the Atlas

Scenario: Recover the pitch
  Given a player with the fork at Torven’s frame
  When the player misses a note then plays low high low
  Then only the complete phrase opens the Crucible
```

## Decisions

[The Unstruck Bell](../design/dhoram.md) · [Developer guide](../guide/start.md)

## Implementation

[dhoram-encounters.js](../../src/expeditions/dhoram/dhoram-encounters.js) · [dhoram-ui.js](../../src/expeditions/dhoram/dhoram-ui.js) · [expedition-actions.js](../../src/expeditions/expedition-actions.js)

## Verification

[Executable steps](../../tests/dhoram-steps.js) · [Release checks](../evidence/unstruck-bell.md)
