---
id: DD-021
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Follow the river to Selka

Enable a free, reversible voyage from Gullwatch. Preserve existing routes. Keep a dry road between the cities during the surge.

## Acceptance criteria

```gherkin
Scenario: Take the cutter
  Given a traveller at the Gullwatch dock
  When the traveller boards the river cutter and sails back
  Then the traveller can return to Eirn without spending a scroll

Scenario: Stay above the surge
  Given a low bank and a raised trail on Selka
  When the same world clock rises from slack water to flood
  Then only the bank slows movement and the flood repeats after two minutes

Scenario: Follow every leg
  Given the river journal and the two dungeon charts
  When the player requests each route between adjacent objectives
  Then the guide stays within the current room and reaches every station
```

## Decisions

[Implementation notes](../design/selka.md) · [Expedition design](../design/far-shores.md)

## Implementation

[selka-plan.js](../../src/expeditions/selka/selka-plan.js) · [selka-ui.js](../../src/expeditions/selka/selka-ui.js) · [selka-map.js](../../src/expeditions/selka/selka-map.js) · [selka-art.js](../../src/expeditions/selka/selka-art.js) · [selka-roots.js](../../src/expeditions/selka/selka-roots.js) · [selka.js](../../src/expeditions/selka/selka.js)

## Verification

[selka-steps.js](../../tests/selka-steps.js) · [selka.test.js](../../tests/selka.test.js) · [selka-resume.test.js](../../tests/selka-resume.test.js) · [selka-art.test.js](../../tests/selka-art.test.js) · [selka-browser.mjs](../../tests/selka-browser.mjs)
