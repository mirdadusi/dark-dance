---
id: DD-046
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Quests
status: active
---

# Weigh and repair the iron pin

Preserve unfinished work at the scale. Fit the pin in Redwatch and return the chart to its original owner.

## Acceptance criteria

```gherkin
Scenario: Unfinished weighing
  Given an iron seed on Bram’s scale
  When a traveller puts down two marks, reloads and adds three
  Then the press opens once and the traveller keeps the reward

Scenario: Starlight on paper
  Given a traveller with the finished pin at Soren’s gauge
  When they try a displaced tracing before aligning the two northern stars
  Then only the aligned tracing releases the crater stair and the express remains open

Scenario: Close the circle
  Given a mage carrying the restored chart
  When they try to record it from Chalkhaven and then twice from Halion
  Then only the first visit to Yrsa’s chart completes the journey
```

## Decisions

[A Nail for the Sky](../design/othrys.md) · [The Moving Heavens](../design/moving-heavens.md)

## Implementation

[othrys.js](../../src/expeditions/othrys/othrys.js) · [othrys-ui.js](../../src/expeditions/othrys/othrys-ui.js) · [othrys-instruments.js](../../src/expeditions/othrys/othrys-instruments.js) · [othrys-browser.mjs](../../tests/othrys-browser.mjs)

## Verification

[Executable steps](../../tests/othrys-steps.js) · [Checks and limits](../evidence/nail-for-the-sky.md)
