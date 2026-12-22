---
id: DD-059
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Keep loading responsive through the first visible frame

Start a high-detail session without blocking on the complete forest, actor or image set. Reuse shared maps and wait for their latest load batch before the first full draw.

## Acceptance criteria

```gherkin
Scenario: Shared map
  Given two materials sharing one loaded image map
  When both materials enter the upload queue
  Then the driver receives the map once

Scenario: Late image
  Given a scene manager that became idle once
  When a second batch starts and the view requests readiness
  Then the view waits for the second batch to finish
```

## Decisions

[Implementation guide](../guide/languages.md)

## Implementation

[render/loading.js](../../src/render/loading.js) · [render/view.js](../../src/render/view.js) · [render/motion/film.js](../../src/render/motion/film.js)

## Verification

[Steps](../../tests/words-steps.js) · [loading.test.js](../../tests/loading.test.js) · [frame-profile.mjs](../../tests/frame-profile.mjs) · [Measurements](../evidence/words.md)
