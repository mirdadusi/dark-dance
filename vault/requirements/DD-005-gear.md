---
id: DD-005
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Face and armor inspection

Both mages have curved eyes that close during a blink. Fabric, metal and skin retain distinct highlights under the three mirror lights. Viewing a face or breastplate from the side hides the staff without changing the model in the world.

## Acceptance criteria

```gherkin
Scenario: Switch between armor and full figure
  Given a mage equipped with a staff
  When the mirror changes from armor to full figure
  Then the full figure keeps its weapon and shares the original vertex data
```

## Decisions

[Design record](../design/ADR-002-rigs.md)

## Implementation

[src/render/actors/eyes.js](../../src/render/actors/eyes.js) · [src/render/actors/cuirass.js](../../src/render/actors/cuirass.js) · [src/render/inspection.js](../../src/render/inspection.js) · [src/render/actors/surface-detail.js](../../src/render/actors/surface-detail.js)

## Verification

[Executable example](../../tests/behaviour.test.js) · [tests/lifelike.test.js](../../tests/lifelike.test.js) · [tests/mirror-browser.mjs](../../tests/mirror-browser.mjs)

[Iron Vigil test record](../evidence/iron-vigil.md)
