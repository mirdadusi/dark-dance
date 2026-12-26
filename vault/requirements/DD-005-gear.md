---
id: DD-005
type: requirement
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Face and armor inspection

All six existing mages have curved eyes that close during a blink. Fabric, metal and skin retain distinct highlights under the three mirror lights. Viewing a face or breastplate from the side hides the staff without changing the model in the world.

Repeatedly inspecting new outfits must release the graphics resources of evicted close-ups. The mirror can share a close-up across armor and face views. A mage still wearing the same robe keeps its geometry alive, even when the mirror changes outfits.

Keep the iris pigment visible between the pupil and the outer rim on the moving model and in close-up. The upper lid shades the iris and the white of the eye together. Light direction and the viewing angle govern the reflection. The bridge of the nose should meet the brow smoothly. Bundle the fine loose hair in the mirror to reduce broken strands at tablet resolution. The engraved trim on each overlapping plate should remain proud of the metal when the adaptive index changes. Preserve existing armor families, face choices, highlights, bones and triangle budgets.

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

Scenario: Keep the eyes legible across both face meshes
  Given the six existing mage faces in portrait and play
  When I measure the pigment from each pupil to its outer ring
  Then an inner iris band separates the dark pupil from the dark rim on both meshes

Scenario: Fit the raised trim to the compact breastplate
  Given a mage wearing three overlapping decorated plates
  When the mesh changes from the full to the compact index
  Then the rivet surrounds and braided leaves clear their own plate on both meshes
```

## Decisions

[Face, hair and plate construction](../design/ADR-002-rigs.md#mage-portraits-and-armor-in-0371) · [Design record](../design/ADR-002-rigs.md)

## Implementation

[Head and hair](../../src/render/actors/mage-court.js) · [Facial profile](../../src/core/mage-profile.js) · [Facial relief](../../src/render/actors/features.js) · [src/render/actors/eyes.js](../../src/render/actors/eyes.js) · [src/render/actors/cuirass.js](../../src/render/actors/cuirass.js) · [src/render/inspection.js](../../src/render/inspection.js) · [src/render/actors/surface-detail.js](../../src/render/actors/surface-detail.js)

[Equipment cache](../../src/render/actors/pattern-cache.js) · [Portrait renderer](../../src/render/conversation.js)

## Verification

[Brow slope](../../tests/face-profile.test.js) · [Cornea and lid contact](../../tests/likeness.test.js) · [Executable example](../../tests/behaviour.test.js) · [tests/lifelike.test.js](../../tests/lifelike.test.js) · [tests/mirror-browser.mjs](../../tests/mirror-browser.mjs)

[Iron Vigil test record](../evidence/iron-vigil.md)

[Eyes, armor and outfit lifetime](../../tests/inspection-steps.js) · [WebGL inspection replay](../../tests/inspection-browser.mjs)
