---
id: DD-009
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Combat
status: active
---

# Study attacks safely

Use **Menu → Combat Codex** or **World Hunts → Combat Codex**. Five entries pair original portrait art with rotatable 3D demonstrations. An enemy releases at the windup defined by the combat simulation. Both mage gestures use the world renderer’s timing. Half speed applies only to the demonstration. No codex page sends a cast, sets a cooldown or awards equipment.

## Acceptance criteria

```gherkin
Scenario: Learn the knight's timing
  Given two independent Ash Knight studies
  When one plays at half speed for twice as long
  Then both swords reach the same point in the windup
```

## Decisions

[Shared rig](../design/ADR-002-rigs.md) · [Provenance](../../ARTWORK.md)

## Implementation

[Combat Codex](../../src/client/codex/field-codex.js) · [Portrait renderer](../../src/render/conversation.js) · [Spell gestures](../../src/core/spell-duration.js) · [Guard](../../src/render/actors/guard.js)

## Verification

[Timing](../../tests/codex.test.js) · [Desktop and touch](../../tests/codex-browser.mjs) · [Appearance](../../tests/sculpt.test.js) · [Release record](../evidence/drowned-horizon.md)
