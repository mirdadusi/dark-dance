---
id: DD-024
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Carry the river into the existing performances

Keep all six appearances and both existing boss rigs. Expose a rising wet edge on clothes, change the swing foot at depth and coordinate posture with the encounter clocks.

## Acceptance criteria

```gherkin
Scenario: Find footing in the flood
  Given a mage wading on the riverbank
  When a boot swings forward at full depth
  Then the boot clears higher than on dry land and settles without a lift

Scenario: Read a break in the ward
  Given a player arriving late in Root Vault
  When the ford closes and six seconds of vulnerability begin
  Then Hadrun dips before the reflection rises at the same place
```

## Decisions

[Implementation notes](../design/selka.md) · [Expedition design](../design/far-shores.md)

## Implementation

[conversation.js](../../src/render/conversation.js) · [expression.js](../../src/render/motion/expression.js) · [river-motion.js](../../src/render/motion/river-motion.js) · [river-finish.js](../../src/render/actors/river-finish.js) · [hadrun.js](../../src/render/actors/hadrun.js) · [bride.js](../../src/render/actors/bride.js)

## Verification

[selka-steps.js](../../tests/selka-steps.js) · [expression.test.js](../../tests/expression.test.js) · [river-motion.test.js](../../tests/river-motion.test.js)
