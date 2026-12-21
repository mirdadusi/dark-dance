---
id: DD-012
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Combat
status: active
---

# Level 100 and rising experience costs

Mages keep their progress after upgrading. Every successive level costs more experience. Combat uses a fourfold multiplier on an original base schedule. Experience stops at level 100. No character can spend more than 99 talent points or unlock a mastery ahead of its level.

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
```

## Decisions

[Progression, migration and scaling](../design/level-100.md)

## Implementation

[Experience curve](../../src/core/ascent.js) · [Rifts](../../src/expeditions/rifts/rifts.js) · [Authoritative awards](../../src/core/sim.js)

## Verification

[Example steps](../../tests/brine-steps.js) · [Level and reward tests](../../tests/ascent.test.js) · [Rank panel](../../tests/ascent-browser.mjs)
