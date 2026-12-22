---
id: DD-068
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Animate a reviewed GLB alongside a procedural mage

The instrument remains usable during a failed asset load. Attachments are cosmetic and cannot alter the spell origin or activate a quest.

## Acceptance criteria

```gherkin
Scenario: Unavailable model
  Given Sada’s instrument before the first quest step
  When the optional model cannot load
  Then the original prism remains usable and nothing was attached
```

## Decisions

[Implementation and operational limits](../guide/safe-return.md) · [Earlier review](../guide/review-030.md)

## Implementation

[prism.js](../../src/expeditions/dhoram/prism.js) · [dhoram-art.js](../../src/expeditions/dhoram/dhoram-art.js) · [rights.mjs](../../tools/rights.mjs) · [static-site.js](../../src/server/static-site.js)

## Verification

[Steps](../../tests/return-steps.js) · [prism.test.js](../../tests/prism.test.js) · [asset-rights.test.js](../../tests/asset-rights.test.js) · [dhoram-browser.mjs](../../tests/dhoram-browser.mjs) · [Test record](../evidence/safe-return.md)
