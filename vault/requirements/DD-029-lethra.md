---
id: DD-029
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Recover the lost hour in Lethra

Reach Stillglass from the northern town without spending a scroll. Keep the 1,340 metre north route and the two dungeon halls navigable, including the split stair.

## Acceptance criteria

```gherkin
Scenario: Cross the Starwake
  Given a traveller at the Hushwater icebreaker
  When the guide leads north to Skallvik and the skiff departs
  Then Stillglass is reached with all scrolls intact and the skiff can return

Scenario: Follow the meridian
  Given the four Lethra landmarks and the suspended gallery
  When a route is requested for each long leg and the mirror stairs
  Then the three legs span 1340 metres north and the gallery route skirts the open stairwell
```

## Decisions

[An Hour Without Stars](../design/lethra.md) · [The Far Shores](../design/far-shores.md)

## Implementation

[lethra-plan.js](../../src/expeditions/lethra/lethra-plan.js) · [lethra-ui.js](../../src/expeditions/lethra/lethra-ui.js) · [lethra-art.js](../../src/expeditions/lethra/lethra-art.js) · [paths.js](../../src/world/paths.js)

## Verification

[Executable steps](../../tests/lethra-steps.js) · [Checks and limits](../evidence/hour-without-stars.md)
