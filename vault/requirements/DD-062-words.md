---
id: DD-062
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Keep shared identity and game data independent of language

A translation may reorder named values. Every locale must preserve the same set of values. Rendering any translated UI must leave protocol actions and player text intact.

## Acceptance criteria

```gherkin
Scenario: Protected values
  Given a player whose name includes a replacement token
  When a duel invitation includes that name
  Then the name appears exactly as supplied

Scenario: Same spell
  Given both language catalogs
  When the duel instructions are read in each language
  Then both pages name the same three spells
```

## Decisions

[Implementation guide](../guide/languages.md)

## Implementation

[i18n/index.js](../../src/i18n/index.js) · [client/first-steps.js](../../src/client/first-steps.js) · [client/arena-ui.js](../../src/client/arena-ui.js) · [expeditions/expedition-ui.js](../../src/expeditions/expedition-ui.js)

## Verification

[Steps](../../tests/words-steps.js) · [languages.test.js](../../tests/languages.test.js) · [journey-locale.test.js](../../tests/journey-locale.test.js) · [languages-browser.mjs](../../tests/languages-browser.mjs) · [Measurements](../evidence/words.md)
