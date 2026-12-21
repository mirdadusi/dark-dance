---
id: DD-014
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Choose a human or dark elf mage

A player can choose either lineage for a woman or man when creating a mage and can change it later under **Character → Appearance**. The choice carries through a checkpoint and changes the visible 3D figure. Combat statistics, equipment and quest progress stay with the same mage.

## Acceptance criteria

```gherkin
Scenario: Continue an older campaign
  Given a saved woman mage from before the lineage choice
  When the mage resumes that save
  Then the mage remains a human woman with the same armor and progress

Scenario: Share the new appearance
  Given a human mage beside a companion using compact frames
  When the mage becomes a dark elf man and changes back to human
  Then the companion sees both changes without receiving the mage’s private quest or gold

Scenario: Keep equipment bound during a change
  Given a mage wearing armor and the sun mantle
  When the player selects dark elf in the portrait
  Then the face mesh changes while the armor and mantle keep their skeleton
```

## Decisions

[Shared rig](../design/ADR-002-rigs.md) · [Public appearance fields](../design/architecture.md)

## Implementation

[Character selection](../../src/client/mage-choice.js) · [Sculpted ear and brow details](../../src/render/actors/dark-elf.js) · [Actor meshes](../../src/render/actors/actors.js) · [Authoritative appearance](../../src/core/sim.js) · [Public representation](../../src/server/realm-stream.js) · [Compact frames](../../src/net/scene-delta.js)

## Verification

[Scenario steps](../../tests/sun-steps.js) · [Public account and reconnect](../../tests/orsava-network.test.js) · [Sculpt and equipment budgets](../../tests/sculpt.test.js) · [Release evidence](../evidence/second-sun.md)
