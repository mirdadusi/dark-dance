---
id: DD-018
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Chart the Far Shores without opening a crossing

From the Atlas a player can inspect Selka, Dhoram and Lethra. Each plan connects two cities to two dungeons. The expedition notes name the current cast members who provide objectives and the six existing bosses who return. Plans have no travel commands, combat coordinates or reserved room indices.

## Acceptance criteria

```gherkin
Scenario: Leave the live routes alone
  Given a traveller reading the three open crossings
  When the traveller inspects all twelve stops on the Far Shores
  Then all six cities and six dungeons are marked as plans and the live routes are unchanged

Scenario: Reuse the cast
  Given the existing expedition and abyss bosses
  When the six planned encounters are matched to the roster
  Then each boss already exists and uses a different encounter plan
```

## Decisions

[Continent plans](../design/far-shores.md) · [Routing boundaries](../design/ADR-004-expeditions.md)

## Implementation

[Atlas](../../src/horizon.js) · [Route data](../../src/far-shores.js) · [Preview](../../src/shores-ui.js)

## Verification

[Scenario steps](../../tests/shores-steps.js) · [Browser walkthrough](../../tests/shores-browser.mjs)
