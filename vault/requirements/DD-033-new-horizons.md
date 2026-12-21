---
id: DD-033
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Chart the three voyages after Lethra

Follow Avara, Mireth and Othrys in the Atlas. Avara links to the existing icebreaker route. Mireth and Othrys remain survey plans. Boarding always requires a visit to a port.

## Acceptance criteria

```gherkin
Scenario: Read the next routes
  Given a traveller opening the new horizon charts
  When the three proposed voyages are read in order
  Then each has two cities, two dungeons and four illustrated quest stops without a boarding action
```

## Decisions

[The Moving Heavens](../design/moving-heavens.md) · [Light and motion](../design/moving-sky.md)

## Implementation

[new-horizons.js](../../src/client/atlas/new-horizons.js) · [horizon-charts.js](../../src/client/atlas/horizon-charts.js) · [shores-ui.js](../../src/client/atlas/shores-ui.js) · [new-horizons.test.js](../../tests/new-horizons.test.js)

## Verification

[Executable steps](../../tests/heavens-steps.js) · [Checks and limits](../evidence/moving-heavens.md)
