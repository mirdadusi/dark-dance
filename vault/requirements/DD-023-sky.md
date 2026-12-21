---
id: DD-023
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Look up from the Vale and the river

Allow a rising view into the sky above the landscape without sinking the camera below terrain. Keep a single control to return to a familiar combat view.

## Acceptance criteria

```gherkin
Scenario: See the sky
  Given a camera in the landscape view at Reedcross
  When the player tilts the lens all the way up
  Then the clear sightline reaches above seventy degrees with ground clearance

Scenario: Restore the horizon
  Given a camera turned to look above the city
  When the player resets the compass
  Then the landscape looks north at the horizon again
```

## Decisions

[Implementation notes](../design/selka.md) · [Expedition design](../design/far-shores.md)

## Implementation

[camera.js](../../src/render/camera.js) · [view.js](../../src/render/view.js) · [controls.js](../../src/client/controls.js)

## Verification

[selka-steps.js](../../tests/selka-steps.js) · [sky.test.js](../../tests/sky.test.js) · [sky-browser.mjs](../../tests/sky-browser.mjs)
