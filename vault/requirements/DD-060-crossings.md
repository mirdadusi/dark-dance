---
id: DD-060
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Prepare a city or dungeon before crossing its gates

Map previews and the approaching camera may request the same scene. A crossing must always publish one complete mesh. Background preparation stays bounded.

## Acceptance criteria

```gherkin
Scenario: Two previews
  Given a staged hall with two building steps
  When two previews request it together
  Then they receive the same completed hall

Scenario: Sudden entry
  Given a staged hall with two building steps
  When the traveller enters after one step
  Then the first step is reused and the hall completes
```

## Decisions

[Implementation guide](../guide/languages.md)

## Implementation

[render/slices.js](../../src/render/slices.js) · [render/realm.js](../../src/render/realm.js) · [render/terrain-cache.js](../../src/render/terrain-cache.js) · [render/world/grotto.js](../../src/render/world/grotto.js)

## Verification

[Steps](../../tests/words-steps.js) · [streaming.test.js](../../tests/streaming.test.js) · [travel-profile.mjs](../../tests/travel-profile.mjs) · [Measurements](../evidence/words.md)
