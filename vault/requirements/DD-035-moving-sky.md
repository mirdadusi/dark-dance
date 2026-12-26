---
id: DD-035
type: requirement
project: '[[vault/projects/velthrain]]'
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

Scenario: Walk through sleet on the northern road
  Given a rain front approaching the northern snow line
  When two travellers cross the same boundary in opposite directions
  Then cloud cover changes gradually with position and both see the same sleet

Scenario: Keep snow through a distant front change
  Given a mage in Norrveil at the turn of a lowland storm
  When the lowland rain gives way to thunder
  Then the snow stays at full strength until the blood moon approaches
```

## Decisions

Preserve the seeded 256 × 256 cloud and surface map byte for byte while preparing it once for all materials. One atmospheric mist tint must follow the lit scene, while each wisp keeps its own motion and opacity. Skip unused mist work indoors and under Minimal weather. Switching back to Full must immediately restore every visible layer at its current position. Keep the Mireth spore warning independent.

[The Moving Heavens](../design/moving-heavens.md) · [Light and motion](../design/moving-sky.md)

## Implementation

[Snow line and regional fronts](../../src/world/climate.js) · [Particle field](../../src/render/world/squall.js) · [Rain on the ground](../../src/render/realm.js) · [Foliage](../../src/render/world/wilds.js) · [Ambient sound](../../src/main.js)

[Shared noise map](../../src/render/patina.js) · [Mist and light](../../src/render/weather.js)

[sky-cycle.js](../../src/render/sky-cycle.js) · [sky-clouds.js](../../src/render/sky-clouds.js) · [vista.js](../../src/render/vista.js) · [weather.js](../../src/render/weather.js) · [heavens-light.test.js](../../tests/heavens-light.test.js)

## Verification

[Snow line and particle budget](../../tests/weather-quality.test.js) · [Rendered weather](../../tests/weather-browser.mjs)

[Map digest](../../tests/lighting-work.test.js) · [Mist and settings](../../tests/weather-quality.test.js) · [Two-version replay](../../tests/lighting-profile.mjs)

[Executable steps](../../tests/heavens-steps.js) · [Checks and limits](../evidence/moving-heavens.md)
