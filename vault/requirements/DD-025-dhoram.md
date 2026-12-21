---
id: DD-025
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Ride the Veyra freight cage

Walk from Orsava to the iron escarpment without paying a scroll. Keep a safe choice at all three bridge spans.

## Acceptance criteria

```gherkin
Scenario: Return through the gorge
  Given a traveller at the Veyra cable house
  When the traveller rides to Karstwatch and immediately returns
  Then the return berth in Veyra is reached at no cost

Scenario: Hear the approaching storm
  Given three exposed bridge centres and a sheltered maintenance walk
  When the storm approaches each of its three flashes
  Then the two second warning identifies the correct crossing and leaves the shelter clear
```

## Decisions

[The Unstruck Bell](../design/dhoram.md) · [Developer guide](../guide/start.md)

## Implementation

[dhoram-plan.js](../../src/expeditions/dhoram/dhoram-plan.js) · [dhoram.js](../../src/expeditions/dhoram/dhoram.js) · [dhoram-ui.js](../../src/expeditions/dhoram/dhoram-ui.js) · [dhoram-art.js](../../src/expeditions/dhoram/dhoram-art.js)

## Verification

[Executable steps](../../tests/dhoram-steps.js) · [Release checks](../evidence/unstruck-bell.md)
