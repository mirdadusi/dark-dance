---
id: DD-034
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Combat
status: active
---

# Rehearse the six proposed encounters

Let a solo player learn each pair of controls and try a simulated partner before a dungeon is built.

## Acceptance criteria

```gherkin
Scenario: Pass the lead
  Given the six planned boss encounters
  When a solo and a partnered rehearsal finish each score
  Then the scripted operator answers each handoff and never delivers the final strike

Scenario: Recover from a missed cue
  Given a fresh three-continent practice session
  When the first deadline expires and the player restarts
  Then the score resets without changing the saved mage
```

## Decisions

[The Moving Heavens](../design/moving-heavens.md) · [Light and motion](../design/moving-sky.md)

## Implementation

[rehearsal.js](../../src/client/atlas/rehearsal.js) · [shores-ui.js](../../src/client/atlas/shores-ui.js) · [heavens-browser.mjs](../../tests/heavens-browser.mjs)

## Verification

[Executable steps](../../tests/heavens-steps.js) · [Checks and limits](../evidence/moving-heavens.md)
