---
type: decision
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# ADR 004 · Expedition architecture review

Reviewed against the 0.18.0 release and [DD-017](../requirements/DD-017-expeditions.md). The third crossing exposed four places where duplicating region checks could silently change gameplay.

## Findings and changes

| Risk | Example that exposed it | Decision and verification |
| --- | --- | --- |
| High · room isolation | A cast at Stormglass Ridge and an immediate crossing could send a stationary viewer in Hushwater a bolt from the Vale. A legacy full map could also retain guards after the last traveller left. | Classify spatial effects and missiles at their own position when the owner has moved. Filter legacy public frames too. [Regression tests](../../tests/expedition-stream.test.js) |
| High · a shared objective can disappear | At 65 people, the 12 nearby public rows could exclude the only lantern bearer. The receiver would know an ID but have no position for the light. | Add that row to the priority list inside the Meridian. Keep the cap for ordinary bystanders. [Visibility selection](../../src/server/realm-stream.js) |
| High · spells applied side effects too early | A freezing spell could interrupt an invulnerable lord even when the hit dealt no damage. | Both the area effect and the hit consult the same encounter policy before applying effects. [Spell rules](../../src/core/rites.js) and [encounter tests](../../tests/norrveil.test.js) |
| Medium · larger player records | Adding four fields caused V8 to store live mages as dictionaries. The first 1,000-mage CPU comparison slowed down. | Compose the profile and [spawn state](../../src/core/sim.js) together on admission. Retain player identity on revival. [Local measurements](../evidence/where-the-stars-fell.md#local-processing-comparison) |
| Medium · conflicting definitions of travel | Adding a new doorway required separate changes to validation, command dispatch and the trade lock. | A [command registry](../../src/expeditions/expedition-actions.js) owns accepted wire strings, gate flags and handler references. The authenticated simulation still checks position, combat and stage. |
| Medium · presentation leakage | Scene selection, map scale and UI routes previously used separate chains of region checks. | Use one [room catalog](../../src/expeditions/regions.js) with small client adapters. Test all seven entrances and trace the server entry points with Node’s module parser. [Executable checks](../../tests/milestone-steps.js) |

## Ownership

```mermaid
flowchart LR
  Input[Validated input] --> Actions[Command registry]
  Actions --> Sim[Fixed step simulation]
  Sim --> Encounters[Encounter strategies]
  Sim --> Save[Room and profile checkpoints]
  Sim --> Views[Public and private projections]
  Views --> Client[Ordered snapshot merge]
  Client --> UI[Journal and map adapters]
  Client --> Render[Scene and actor rigs]
  Catalog[Static room catalog] --> Sim
  Catalog --> Views
  Catalog --> UI
  Catalog --> Render
```

- **Room identity** uses the ordered catalog. Saved indices 18–21 still resolve to Eirn and Orsava. Norrveil appends 22–24 and [Selka](selka.md) appends 25–27. The terrain, map and paths use world coordinates. UI labels can change without rewriting saved coordinates.
- **Encounter strategy** uses ordinary functions for containment, hit eligibility, contribution, defeat and volleys. [Strategies](../../src/expeditions/expedition-combat.js) are built at module load. The [state machine](../../src/expeditions/norrveil/norrveil-encounters.js) stores the authoritative phase and countdown so a renderer can reconstruct a dive after reconnecting.
- **World lifetime** belongs to the [lifecycle functions](../../src/expeditions/expedition-state.js). The lantern belongs to the shared world. A mage’s profile stores quest stages. The equipment bonus is derived when rebuilding stats. A disconnected carrier releases the lantern at the nearest stand. A solo save restores the current carrier.
- **Replication** shares a [serialized regional frame](../../src/server/region-stream.js) for the duration of one broadcast. It names the old continent with a null value on departure. A reset discards the old base. Selka scopes both fight clocks to the specific room and hides participants and deadlines from other rooms. Other clocks follow the continent, while public actor, bolt and combat effect scope is the room within it. Global announcements still reach the realm. Invitation rooms keep full-world delivery to trusted participants.
- **Presentation** uses [one client adapter per continent](../../src/expeditions/expedition-ui.js). [Route and journal components](../../src/expeditions/expedition-book.js) render actions supplied by rules. The [scene lifecycle](../../src/expeditions/expedition-art.js) owns residents, shadows, lamps and active roots. [Character proportions](../../src/render/actors/actors.js) affect the picture only.

## Tradeoffs and next steps

The catalog and handlers load together. Each new continent still needs an explicit entry in the presentation adapters and state lifecycle. That makes review and dependency tracing straightforward. It also means patching a region requires a game release. Check the browser bundle before adding another landscape.

1. Split the rig builder, wardrobe cache and pose update in [actors.js](../../src/render/actors/actors.js). It grew from 2,850 to about 2,900 lines. Keep shared geometry and per-actor pose state separate. Protect mesh counts, late joins and frame rate independence with [actor tests](../../tests/norrveil-actors.test.js).
2. The [simulation](../../src/core/sim.js) and [client controller](../../src/main.js) each still approach 2,000 lines. Move one interaction family at a time behind the existing command and screen boundaries. Preserve event order, snapshots and serialized field names. Avoid a general event bus that hides the order of damage and reward operations.
3. [DD-017](../requirements/DD-017-expeditions.md) traces static imports and re-exports. Dynamic imports and direct browser global access require separate runtime tests. Test invalid data and check older client behavior before adding another protocol format.
4. Keep a single writer for each world. Public capacity remains 200. This review includes visibility and correctness tests at crowd thresholds. A higher admission limit requires a [sustained host trial](../capacity.md) with both a distributed population and many players at the same objective.

## How to verify

Open [DD-015](../requirements/DD-015-norrveil.md), [DD-016](../requirements/DD-016-dwarves.md) or [DD-017](../requirements/DD-017-expeditions.md) in Vaultbench. Choose **Terminal → Run Task → Dark Dance · Run open requirement**. The project examples run with `npm run test:bdd`. Use `npm test` to include real socket clients, malformed saves, combat, stream and animation tests. Review the [release evidence](../evidence/where-the-stars-fell.md).
