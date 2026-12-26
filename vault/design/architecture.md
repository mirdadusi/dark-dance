---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# How Velthrain runs

The [0.37 system map](../guide/stability.md) links current browser, worker and service boundaries, [graphics resource ownership](../guide/client-lifetime.md), [admission and persistence](../guide/realm-architecture.md) and [continuous measurement](day-observation.md).

For the reorganized source tree, start with the [0.22 walkthrough and review](../guide/architecture.md). Use the [source map](../guide/source-map.md) to find imports and test coverage. The [Dhoram design](dhoram.md) explains the fifth playable expedition and [timed ward tutorial](../guide/encounters.md) covers the common Selka and Dhoram machinery.

Solo and multiplayer call one deterministic simulation. Each online room has one authoritative writer. The server owns membership, position, damage, loot and checkpoints. Browser and mobile views convert the resulting world and events into poses, particles, sound and UI.

```mermaid
flowchart LR
  Input[Player controls] --> Channel[Movement and tap policy]
  Channel --> Socket[WebSocket adapter]
  Socket --> Queue[Validated commands]
  Clock[Fixed step clock] --> Room[Room update]
  Queue --> Room
  Room --> Sim[Combat and progression]
  Sim --> Grid[Spatial queries]
  Sim --> Save[Atomic checkpoint]
  Sim --> View[Shared scene projection]
  Sim --> Own[Private hero snapshot]
  Own --> Wire[Recipient frame]
  View --> Wire
  Wire --> Merge[Client state merge]
  Merge --> Rig[Actor rig and surfaces]
  Input --> Solo[Solo update]
  Solo --> Sim
```

## Implementation

| Boundary | Ownership and reason | Entry points |
| --- | --- | --- |
| Command | Sample controls independently of rendering. Bind a command to its authenticated sender. Expire direction while preserving accepted one-shot orders. | [Channel](../../src/net/control-channel.js), [input adapter](../../src/server/realm-input.js) |
| Clock | A monotonic deadline determines how many fixed steps are owed. The room collects events and decides when to flush. | [Clock](../../src/server/realm-clock.js), [room coordinator](../../src/rooms.js) |
| Domain | Resolve targets in stable order. Rebuild spatial queries when motion or roster changes invalidate them. Compute rewards on the server. | [Simulation](../../src/core/sim.js), [grid](../../src/core/battle-grid.js), [rewards](../../src/core/rewards.js) |
| Read model | Reuse public actor rows for neighbours. Assemble private changes, owners' bolts and priority players per recipient. | [Interest selection](../../src/server/realm-stream.js), [projection](../../src/net/scene-delta.js), [hero snapshot](../../src/net/hero-snapshot.js) |
| Persistence | Save the room and roster atomically. Use a single writer per directory. Restart from the last successful checkpoint. | [Store](../../src/server/party-store.js), [accounts](../../src/server/citizens.js) |
| Presentation | Merge immutable client snapshots. The rig reads pose parameters without deciding hits. Share static geometry while keeping animation state per actor. | [State reader](../../src/net/stream.js), [view](../../src/render/view.js), [actors](../../src/render/actors/actors.js) |

## Following a spell through the system

1. The input adapter records a cast with the aim at the moment of the tap. A following neutral packet leaves that aim intact. The direction expires separately after 300 ms.
2. Each room consumes commands in fixed 50 ms steps. The first step takes the pending cast. Additional catch-up steps can advance missiles and cooldowns without replaying the tap. Combat resolves its own substeps in stable order.
3. The simulation owns damage and loot. Spatial indexes expire between movement passes. A change to the target roster invalidates an index. Skipping remote actors in a client view has no effect on a server collision.
4. The room accumulates transient events until delivery. A public scene contains visible gear and spell effects. The recipient projection adds private gear changes, loot and rewards. The next send after backpressure resets that recipient’s snapshot.
5. The client merges the ordered snapshot. Effects and animation can interpolate the release or hold a pose during a freeze. Only a later authoritative message changes the resulting damage.

The command queue, fixed-step loop and per-recipient projections have different lifetimes. Keep these boundaries when adding a spell. A new persistent field needs a save round-trip test. A new visible field needs a test for both the owner and a neighbour.

## Eirn and the XP ledger

The [shore plan](../../src/expeditions/eirn/eirn-plan.js) uses a dedicated coordinate range after the saved dungeon floors. The crossing is a single relocation inside the existing simulation. The [server](../../src/rooms.js) blocks boarding during an accepted trade. World time drives the sea surface and wading penalty. The [encounter](../../src/expeditions/eirn/eirn.js) owns three shared winches, a run number, one boss, a missing bell and a flood timer. Hero records hold personal story progress and the run in which the mage assisted. A save can resume an assist in the current nave. An imported character profile carries quest rewards and drops transient combat credit. The [projection](../../src/server/realm-stream.js) sends encounter clocks to island viewers. Spell damage, progression and reward decisions remain authoritative.

[Level costs](level-100.md) are shared by all clients. The server validates talent budgets and individual mastery unlocks at each save boundary. An ascended encounter records the opener's level before spawning its first wave.

## Orsava and the two dungeons

The [Orsava plan](../../src/expeditions/orsava/orsava-plan.js) reserves three separate coordinate ranges for the cities, Kiln and Court. Their room indices follow Eirn. A barge or gate command checks the origin, quest stage where applicable, combat, siege and trading before relocating the mage. The [shared terrain](../../src/expeditions/orsava/orsava-obstacles.js) defines the shade and collision boundaries. Only the simulation applies movement speed and resolves incoming hits.

The [encounter rules](../../src/expeditions/orsava/orsava.js) keep two independent fights, each with a run number, inactivity timer and next start time. A reflection records the incoming lane and spell when its warning begins. It applies trap damage once at zero. The [dungeon renderer](../../src/expeditions/orsava/orsava-temples.js) moves the background around a stationary floor during inversion. Tether ownership requires a living player in range and the current inversion number. A disconnected mage can resume that inversion, even across a checkpoint. An old tether cannot reactivate when the same side lights again.

The permanent hero field `sunQuest` advances from 0 to 6. The final stage determines the mantle and power bonus whenever stats are rebuilt. Live credit uses `sunRun` with positive values for the Kiln, negative for the Court and zero for no contribution. A profile export keeps quest progress and drops transient credit. The [realm projection](../../src/server/realm-stream.js) sends Orsava clocks to regional viewers. Current clients receive hounds, projectiles and casts from their own Orsava room. Returning to the Vale clears the expedition state in the client.

## Norrveil and shared expedition boundaries

The [architecture review](ADR-004-expeditions.md) records the room catalog, command registry, encounter policies, save boundaries and client adapters. The [northern state machine](../../src/expeditions/norrveil/norrveil-encounters.js) stores a phase, lane and remaining simulation time. The actor can reconstruct the corresponding pose when a player enters partway through a fight. A shared lantern has one carrier. A solo reload keeps it in hand, while a server restart releases it at the nearest remembered stand.

## Lineage and visible equipment

A mage chooses woman or man and a lineage. The [lineage adapter](../../src/core/lineage.js) canonicalizes six combinations at entry, export and appearance changes. A true dwarf flag takes precedence over a stale elf flag. A save with neither flag defaults to human. The [actor](../../src/render/actors/actors.js) can change the head mesh while keeping the same skeleton, armor and staff. The [sun mantle](../../src/render/actors/solar-regalia.js) shares the shoulder and spine rig. A public row reveals the visible lineage and ornament while the recipient keeps their own quest record. The [encoder](../../src/net/scene-delta.js) preserves the existing 22-field equipment tuple for common cases and sends the public object for extra cosmetics. Switching lineage or mantle replaces the public row before the next motion update.

## Decisions

[Simulation and delivery](ADR-001-realm.md) · [Character animation](ADR-002-rigs.md) · [Compact records](ADR-003-delivery.md) · [Continents and crossings](continents.md)

## Verification

A healthy process and a valid login do not measure capacity. Use the [load procedure](../capacity.md) before changing an admission limit. A second process reading and writing the same world files would allow conflicting trades and saves. To scale beyond a single writer, first isolate socket fan-out from simulation using ordered frame sequences and bounded queues. Keep private projections on an authenticated route. Verify reconnect, chat, cross-zone combat, trades and persistence before any migration.
