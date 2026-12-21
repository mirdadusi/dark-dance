---
id: DD-020
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Inspect the existing cast in motion

Keep the six current mage looks and all existing creature identities. Preview the equipped mage casting each spell in the Combat Codex. Allow a slower study without changing real cooldowns. Improve faces, fur, metal, stance and recovery in the shared rigs used in play.

## Acceptance criteria

```gherkin
Scenario: Study the equipped mage
  Given the six existing mage looks in earned equipment
  When a player previews every cast in the Codex
  Then each study keeps its lineage and visible gear while excluding private stats

Scenario: Change playback speed
  Given a paused campaign and a mage practising a cast
  When the player compares normal speed with half speed
  Then the same pose occurs at the same rehearsal time with no change to the live mage
```

## Decisions

[Rig ownership](../design/ADR-002-rigs.md) · [Visual acceptance](../design/shores-art.md)

## Implementation

[Casting study](../../src/client/codex/field-codex.js) · [Shared actors](../../src/render/actors/actors.js) · [Inspection](../../src/render/conversation.js)

## Verification

[Scenario steps](../../tests/shores-steps.js) · [Motion](../../tests/choreography.test.js) · [Faces](../../tests/likeness.test.js) · [Materials](../../tests/bestiary.test.js)
