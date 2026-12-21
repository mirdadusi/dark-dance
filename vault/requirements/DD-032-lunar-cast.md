---
id: DD-032
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Light the returning cast for Lethra

Reuse existing Orsava character designs, rigs and the six mage choices. Preserve combat readability during the eclipse and separate pose state from combat authority.

## Acceptance criteria

```gherkin
Scenario: Return to the same faces
  Given the Lethra rehearsal pair and six existing mage looks
  When the playable wardens are matched to their Orsava designs
  Then both reuse the recorded rigs without acquiring Orsava quest state
```

## Decisions

[An Hour Without Stars](../design/lethra.md) · [The Far Shores](../design/far-shores.md)

## Implementation

[expedition-cast.js](../../src/render/actors/expedition-cast.js) · [actors.js](../../src/render/actors/actors.js) · [view.js](../../src/render/view.js) · [lethra-cast.test.js](../../tests/lethra-cast.test.js)

## Verification

[Executable steps](../../tests/lethra-steps.js) · [Checks and limits](../evidence/hour-without-stars.md)
