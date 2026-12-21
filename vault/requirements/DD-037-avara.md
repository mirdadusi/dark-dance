---
id: DD-037
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Board the kite ferry and cross Avara

Start a journey in Halion without a previous chapter gate. Return free. Walk the covered road at any time or ride the 120-second wind cycle.

## Acceptance criteria

```gherkin
Scenario: Cross the plateau
  Given a guest who has reached Halion
  When the guest boards and follows the road to the north
  Then Kestrel Rise, the Gaol, Tarnholt and the Basilica are reachable in order and the ferry returns to Halion

Scenario: Catch a late gust
  Given a rider at the south tether as the pennants turn white
  When the rider tries too early and then boards just before the wind drops
  Then the full flight arrives safely even after the gust ends
```

## Decisions

[A Bell in the Grass](../design/avara.md) · [The Moving Heavens](../design/moving-heavens.md)

## Implementation

[avara-plan.js](../../src/expeditions/avara/avara-plan.js) · [avara.js](../../src/expeditions/avara/avara.js) · [avara-map.js](../../src/expeditions/avara/avara-map.js) · [paths.js](../../src/world/paths.js) · [avara-browser.mjs](../../tests/avara-browser.mjs)

## Verification

[Executable steps](../../tests/avara-steps.js) · [Checks and limits](../evidence/bell-in-the-grass.md)
