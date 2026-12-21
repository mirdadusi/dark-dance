---
id: DD-018
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Chart the Far Shores and identify open routes

From the Atlas a player can inspect Selka, Dhoram and Lethra. Each plan connects two cities to two dungeons. The expedition notes name the current cast members who provide objectives and the six existing bosses who return. The Selka page points to the Eirn ferry. The Dhoram page points to the Orsava barge. The Lethra page points to the Norrveil icebreaker. The Atlas supplies no direct travel commands, combat coordinates or room indices.

## Acceptance criteria

```gherkin
Scenario: Leave the live routes alone
  Given a traveller reading the three open crossings
  When the traveller inspects all twelve stops on the Far Shores
  Then the twelve stops are playable through their three original crossings

Scenario: Reuse the cast
  Given the existing expedition and abyss bosses
  When the six planned encounters are matched to the roster
  Then each boss already exists and uses a different encounter plan
```

## Decisions

[Continent plans](../design/far-shores.md) · [Routing boundaries](../design/ADR-004-expeditions.md)

## Implementation

[Atlas](../../src/client/atlas/horizon.js) · [Route data](../../src/client/atlas/far-shores.js) · [Preview](../../src/client/atlas/shores-ui.js)

## Verification

[Scenario steps](../../tests/shores-steps.js) · [Browser walkthrough](../../tests/shores-browser.mjs)
