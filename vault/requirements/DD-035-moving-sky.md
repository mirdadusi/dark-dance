---
id: DD-035
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Follow one light across the sky

Outdoor clouds must pass in front of the active light. Use the same realm clock and direction for the atmosphere, the ground and the water. Keep interiors independent.

## Acceptance criteria

```gherkin
Scenario: Move with the realm
  Given a clear morning and afternoon on the same realm day
  When the sky is evaluated on two clients
  Then both see the source cross from east to west on the same arc

Scenario: Shelter under cloud
  Given a cloud moving across the sun
  When the cloud covers and uncovers the source
  Then direct light fades under the cloud and returns in the gap

Scenario: Darken the plateau
  Given the same light over Stillglass at totality
  When the lunar disc covers the source
  Then the direct beam vanishes without changing realm time
```

## Decisions

[The Moving Heavens](../design/moving-heavens.md) · [Light and motion](../design/moving-sky.md)

## Implementation

[sky-cycle.js](../../src/render/sky-cycle.js) · [sky-clouds.js](../../src/render/sky-clouds.js) · [vista.js](../../src/render/vista.js) · [weather.js](../../src/render/weather.js) · [heavens-light.test.js](../../tests/heavens-light.test.js)

## Verification

[Executable steps](../../tests/heavens-steps.js) · [Checks and limits](../evidence/moving-heavens.md)
