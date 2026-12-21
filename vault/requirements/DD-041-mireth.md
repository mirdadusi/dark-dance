---
id: DD-041
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Reach both cities through spore fog

Start at Tarnholt and board the reed barge for Iverfen. A visitor can take the low walk, the canopy or the canal. Distant lamps disappear gradually. The map and controls remain usable.

## Acceptance criteria

```gherkin
Scenario: Cross the flooded forest
  Given a new visitor at Tarnholt’s reed pier
  When the barge docks at Iverfen and the traveller plots a journey north
  Then the register, the Grove, Yewbridge and the Nursery are reachable and the barge takes the visitor back

Scenario: Hear the falling spores
  Given the realm clock on the drowned canal
  When the cycle enters warning, dense fog and clear air
  Then the map warns for ten seconds and the canopy stays clearer for the forty-five seconds of fog
```

## Decisions

[The Orchard Below](../design/mireth.md) · [The Moving Heavens](../design/moving-heavens.md)

## Implementation

[mireth-plan.js](../../src/expeditions/mireth/mireth-plan.js) · [mireth-map.js](../../src/expeditions/mireth/mireth-map.js) · [mireth-air.js](../../src/expeditions/mireth/mireth-air.js) · [paths.js](../../src/world/paths.js) · [mireth-browser.mjs](../../tests/mireth-browser.mjs)

## Verification

[Executable steps](../../tests/mireth-steps.js) · [Checks and limits](../evidence/orchard-below.md)
