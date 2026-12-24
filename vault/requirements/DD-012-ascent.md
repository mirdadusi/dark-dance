---
id: DD-012
type: requirement
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Level 100 and rising experience costs

Mages keep their level and fraction of the current bar after upgrading. The High Five cumulative thresholds guide levels 1–85. Each step from 86 to 100 costs 20% more than the last, rounded to the nearest point. Every successive level costs more experience. Combat uses a fourfold multiplier on an original base schedule. Experience stops at level 100. No character can spend more than 99 talent points or unlock a mastery ahead of its level.

Online, a talent or mastery choice shown in the character panel must survive an immediate host restart. A failed save holds the choice until the host can commit it. An invalid attempt never spends another point. See [the commit scenarios](DD-075-progress.md).

## Acceptance criteria

```gherkin
Scenario: Extend an existing mage
  Given a level 25 mage with a legacy save
  When the game restores the mage
  Then all six original choices survive and level 30 stays locked

Scenario: Reach the final rank
  Given a new mage and the full experience schedule
  When the mage compares the price of every successive level
  Then all 99 costs grow strictly and add up to the experience needed for level 100

Scenario: Carry an existing bar across the curve change
  Given an older level 10 mage nearly halfway to the next level
  When the game restores the mage
  Then the new bar is within one point of its previous fraction and a second save preserves it exactly
```

## Ascended play

Keep the opening waves challenging at the opener’s level. Between waves, refill living contributors still eligible and inside the ring. Preserve checkpoint health for wounded enemies and the existing ascension payouts. See [enemy rules](DD-073-field-combat.md) and [the level sweep](../../tests/monster-coverage.test.js).

## Decisions

[Progression, migration and scaling](../design/level-100.md) · [Quest amounts](../design/quest-experience.md)

## Implementation

[Experience curve](../../src/core/ascent.js) · [Rifts](../../src/expeditions/rifts/rifts.js) · [Authoritative awards](../../src/core/sim.js)

## Verification

[Example steps](../../tests/brine-steps.js) · [Level and reward tests](../../tests/ascent.test.js) · [Rank panel](../../tests/ascent-browser.mjs) · [Journal and payment](../../tests/quest-experience.test.js) · [Benched mages](../../tests/characters.test.js) · [Private XP delivery](../../tests/realm-stream.test.js)
