---
id: DD-061
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Choose English or Czech per device

Keep locale selection independent of the realm and the account. Support a browser default and an explicit saved choice. Retain the title and proper names.

## Acceptance criteria

```gherkin
Scenario: First visit
  Given a device announcing cs-CZ
  When the player has no language preference
  Then the gate uses Czech

Scenario: An explicit choice
  Given a device announcing cs-CZ
  When the player previously chose English
  Then the gate uses English
```

## Decisions

[Implementation guide](../guide/languages.md)

## Implementation

[i18n/index.js](../../src/i18n/index.js) · [client/language.js](../../src/client/language.js) · [client/community.js](../../src/client/community.js)

## Verification

[Steps](../../tests/words-steps.js) · [languages.test.js](../../tests/languages.test.js) · [languages-browser.mjs](../../tests/languages-browser.mjs) · [Measurements](../evidence/words.md)
