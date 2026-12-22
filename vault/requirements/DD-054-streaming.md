---
id: DD-054
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Prepare the next scene during exploration

A long journey must keep the same visible geometry while bounding the work retained from previous regions.

## Acceptance criteria

```gherkin
Scenario: Share an unfinished build
  Given a plot with a partially prepared arch
  When the player arrives before the idle task finishes
  Then one complete arch is published with no duplicate steps

Scenario: Turn away mid-build
  Given a partially built patch at the origin
  When the mage moves eight terrain cells east
  Then the old job stops and only the new region remains
```

## Decisions

[Implementation guide](../guide/cinder-ring.md)

## Implementation

[render/slices.js](../../src/render/slices.js) · [render/terrain-cache.js](../../src/render/terrain-cache.js) · [render/world/architecture.js](../../src/render/world/architecture.js) · [server/static-site.js](../../src/server/static-site.js)

## Verification

[Steps](../../tests/ring-steps.js) · [streaming.test.js](../../tests/streaming.test.js) · [travel-profile.mjs](../../tests/travel-profile.mjs) · [cache-browser.mjs](../../tests/cache-browser.mjs) · [Measurements](../evidence/cinder-ring.md)
