---
id: DD-028
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Reuse the cast in Dhoram

Keep existing mage appearances and returning boss models while improving their surface response and attack readability.

## Acceptance criteria

```gherkin
Scenario: Preserve existing designs
  Given the Dhoram entries and the mage appearance list
  When the two Dhoram encounters are matched to earlier designs
  Then the Cantor and Inara return alongside the same six mage looks
```

## Decisions

[The Unstruck Bell](../design/dhoram.md) · [Developer guide](../guide/start.md)

## Implementation

[actors.js](../../src/render/actors/actors.js) · [surface-detail.js](../../src/render/actors/surface-detail.js) · [view.js](../../src/render/view.js)

## Verification

[Executable steps](../../tests/dhoram-steps.js) · [Release checks](../evidence/unstruck-bell.md)
