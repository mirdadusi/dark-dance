---
id: DD-019
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Combat
status: active
---

# Rehearse both sides of a cooperative fight

A player can practise a timed sequence from a dungeon plan without a live party or any cost. In duo mode a scripted partner takes the second input and also closes Azra’s west shutter. Solo mode requires every input. A rehearsal has no access to the world, account or action queue.

## Acceptance criteria

```gherkin
Scenario: Share the timing
  Given a new rehearsal for every planned dungeon
  When the player follows both the solo and duo sequences
  Then the same openings can be reached with a partner cue or by hand

Scenario: Lose a window
  Given a rehearsal waiting for its first action
  When the player misses a deadline and retries
  Then all pending actions and the assist reset without touching a save

Scenario: Keep the shield up
  Given a sequence with a separate final strike
  When a player strikes early or repeats a completed action
  Then the rehearsal cannot award a premature success
```

## Decisions

[Timing and recovery](../design/far-shores.md)

## Implementation

[Rehearsal clock](../../src/client/atlas/rehearsal.js) · [Boss poses](../../src/client/atlas/shores-ui.js)

## Verification

[Steps](../../tests/shores-steps.js) · [Browser walkthrough](../../tests/shores-browser.mjs)
