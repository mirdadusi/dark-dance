---
id: DD-005
type: requirement
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Face and armor inspection

Both mages have curved eyes that close during a blink. Fabric, metal and skin retain distinct highlights under the three mirror lights. Viewing a face or breastplate from the side hides the staff without changing the model in the world.

Repeatedly inspecting new outfits must release the graphics resources of evicted close-ups. The mirror can share a close-up across armor and face views. A mage still wearing the same robe keeps its geometry alive, even when the mirror changes outfits.

## Acceptance criteria

```gherkin
Scenario: Switch between armor and full figure
  Given a mage equipped with a staff
  When the mirror changes from armor to full figure
  Then the full figure keeps its weapon and shares the original vertex data

Scenario: Retire an inspected outfit after its last wearer leaves
  Given an inspected robe shared by the mirror and a mage in the world
  When the mirror changes outfits and the last wearer leaves the cache over budget
  Then the close-up survives the mirror change and retires once with its robe
```

## Decisions

[Design record](../design/ADR-002-rigs.md)

## Implementation

[src/render/actors/eyes.js](../../src/render/actors/eyes.js) · [src/render/actors/cuirass.js](../../src/render/actors/cuirass.js) · [src/render/inspection.js](../../src/render/inspection.js) · [src/render/actors/surface-detail.js](../../src/render/actors/surface-detail.js)

[Equipment cache](../../src/render/actors/pattern-cache.js) · [Portrait renderer](../../src/render/conversation.js)

## Verification

[Executable example](../../tests/behaviour.test.js) · [tests/lifelike.test.js](../../tests/lifelike.test.js) · [tests/mirror-browser.mjs](../../tests/mirror-browser.mjs)

[Iron Vigil test record](../evidence/iron-vigil.md)

[Outfit lifetime example](../../tests/inspection-steps.js) · [WebGL inspection replay](../../tests/inspection-browser.mjs)
