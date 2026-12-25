---
id: DD-067
type: requirement
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Prepare the returning character and recover texture uploads

The chosen character must appear in the intended room, with the right features, after changing slots. A texture failure must leave the queue usable.

## Acceptance criteria

```gherkin
Scenario: Return in armor
  Given a dark elf with forged armor in the second slot
  When the actual appearance is prepared in stages
  Then the first equipped frame keeps the staged head and armor

Scenario: One bad upload
  Given two textures with a temporary error on the first
  When the renderer drains the queue and retries once
  Then the other map succeeds and only the failed map is retried
```

## Decisions

If a mobile terrain variant is unavailable, keep the same material and queue the canonical map within the current loading batch. The original upload retry policy remains in effect. See [texture delivery](../design/texture-delivery.md) and [the recovery example](DD-054-streaming.md).

[Implementation and operational limits](../guide/safe-return.md) · [Earlier review](../guide/review-030.md)

## Implementation

[view.js](../../src/render/view.js) · [actors.js](../../src/render/actors/actors.js) · [loading.js](../../src/render/loading.js)

## Verification

[Steps](../../tests/return-steps.js) · [staged-actors.test.js](../../tests/staged-actors.test.js) · [loading.test.js](../../tests/loading.test.js) · [return-browser.mjs](../../tests/return-browser.mjs) · [Test record](../evidence/safe-return.md)
