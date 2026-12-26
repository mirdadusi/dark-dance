---
id: DD-059
type: requirement
project: '[[vault/projects/velthrain]]'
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

Scenario: A preview expires before the shader is ready
  Given a newly linked room program awaiting the driver
  When the room is retired before compilation returns
  Then skip the abandoned program and prepare the next live room
```

## Decisions

[Travel preparation](../design/travel-preparation.md) separates preview work from the first draw. Keep driver work out of the construction slice, discover bindings for new programs only after they are ready and avoid retaining evicted rooms. Keep ordinary first-draw fallback if speculative preparation fails.

[Implementation guide](../guide/languages.md)

## Implementation

[render/loading.js](../../src/render/loading.js) · [render/view.js](../../src/render/view.js) · [render/motion/film.js](../../src/render/motion/film.js)

## Verification

The [entry probe](../../tests/travel-profile.mjs) records the browser click and final loading overlay transition separately from the outer test wait. See the [repeat procedure](../design/sustained-play.md#repeat-a-slow-entry).

[Crossing steps](../../tests/crossing-steps.js) · [Preview checks](../../tests/travel-preparation.test.js) · [Release measurements](../evidence/travel-0343.md)

[Steps](../../tests/words-steps.js) · [loading.test.js](../../tests/loading.test.js) · [frame-profile.mjs](../../tests/frame-profile.mjs) · [Measurements](../evidence/words.md)
