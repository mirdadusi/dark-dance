---
id: DD-011
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Sail to Eirn

The Fen of Bells ferry admits any living mage outside combat and siege. The two towns, wrecks, fog and sea follow a single world clock. The main causeway stays above the tide. Wet mud slows a mage. A crew can share the three capstans. Each character keeps a personal log and reward record. The encounter must work with a single mage and with a group.

## Acceptance criteria

```gherkin
Scenario: Board the ferry together
  Given two mages at the Fen of Bells
  When both take the ferry
  Then they arrive at the return boat with separate quest records

Scenario: Pull the ship up together
  Given two keepers of the bell rope in the Orchard
  When they split the three capstans and only one reads the log
  Then the ship rises for both and only the reader can summon Vessa

Scenario: Break the veil
  Given Vessa has appeared in the Salt Cathedral
  When a companion rings the bell missing from the log
  Then the veil opens for fourteen seconds and the bell ringer has earned assist credit
```

## Decisions

[Routes and encounters](../design/continents.md) · [Shared and private state](../design/architecture.md)

## Implementation

[Shared terrain](../../src/expeditions/eirn/eirn-plan.js) · [Encounter](../../src/expeditions/eirn/eirn.js) · [Journal](../../src/expeditions/eirn/eirn-ui.js) · [Coast](../../src/expeditions/eirn/eirn-art.js) · [Vessa](../../src/render/actors/bride.js)

## Verification

[Simulation and reloads](../../tests/eirn.test.js) · [Network](../../tests/eirn-network.test.js) · [Client checks](../../tests/eirn-browser.mjs) · [Example steps](../../tests/brine-steps.js)
