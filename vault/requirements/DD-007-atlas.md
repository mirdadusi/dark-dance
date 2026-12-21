---
id: DD-007
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Drowned Horizon atlas

A mage outdoors can open **World Map → Atlas** and inspect Eirn, Orsava and Norrveil at any level. Each crossing has three stops, a local quest and a final encounter. From the Ashen Vale, mages can sail to [Eirn](DD-011-eirn.md), board the barge to [Orsava](DD-013-orsava.md) or take the icebreaker to [Norrveil](DD-015-norrveil.md).

The atlas may point to a real waystone for exploration today. Locating a waystone must never move a mage, spend a scroll, accept a quest or submit a command to the server. Normal combat and travel restrictions apply after returning to the map.

## Acceptance criteria

```gherkin
Scenario: Inspect every crossing
  Given a level one mage in the Vale
  When the mage reads all nine charted areas
  Then each area shows the correct availability and no travel command

Scenario: Find the northern expedition's starting point
  Given a level one mage in the Vale
  When the mage looks up the first stop for Norrveil
  Then the chart points to the existing Stormglass Ridge waystone without changing the mage
```

## Decisions

[Continents, encounters and rollout](../design/continents.md) · [Simulation ownership](../design/architecture.md)

## Implementation

[Expeditions and display](../../src/client/atlas/horizon.js) · [Nautical chart](../../src/client/atlas/sea-chart.js) · [World map](../../src/client/districts.js) · [Panel navigation](../../src/main.js)

## Verification

[Scenario steps](../../tests/atlas-steps.js) · [Progression checks](../../tests/atlas.test.js) · [Keyboard and touch journeys](../../tests/atlas-browser.mjs)
