---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# How Dark Dance runs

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
| Command | Sample controls independently of rendering. Bind a command to its authenticated sender. Expire direction while preserving accepted one-shot orders. | [Channel](../../src/control-channel.js), [input adapter](../../src/realm-input.js) |
| Clock | A monotonic deadline determines how many fixed steps are owed. The room collects events and decides when to flush. | [Clock](../../src/realm-clock.js), [room coordinator](../../src/rooms.js) |
| Domain | Resolve targets in stable order. Rebuild spatial queries when motion or roster changes invalidate them. Compute rewards on the server. | [Simulation](../../src/sim.js), [grid](../../src/battle-grid.js), [rewards](../../src/rewards.js) |
| Read model | Reuse public actor rows for neighbours. Assemble private changes, owners' bolts and priority players per recipient. | [Interest selection](../../src/realm-stream.js), [projection](../../src/scene-delta.js), [hero snapshot](../../src/hero-snapshot.js) |
| Persistence | Save the room and roster atomically. Use a single writer per directory. Restart from the last successful checkpoint. | [Store](../../src/party-store.js), [accounts](../../src/citizens.js) |
| Presentation | Merge immutable client snapshots. The rig reads pose parameters without deciding hits. Share static geometry while keeping animation state per actor. | [State reader](../../src/stream.js), [view](../../src/view.js), [actors](../../src/actors.js) |

## Following a spell through the system

1. The input adapter records a cast with the aim at the moment of the tap. A following neutral packet leaves that aim intact. The direction expires separately after 300 ms.
2. Each room consumes commands in fixed 50 ms steps. The first step takes the pending cast. Additional catch-up steps can advance missiles and cooldowns without replaying the tap. Combat resolves its own substeps in stable order.
3. The simulation owns damage and loot. Spatial indexes expire between movement passes. A change to the target roster invalidates an index. Skipping remote actors in a client view has no effect on a server collision.
4. The room accumulates transient events until delivery. A public scene contains visible gear and spell effects. The recipient projection adds private gear changes, loot and rewards. The next send after backpressure resets that recipient’s snapshot.
5. The client merges the ordered snapshot. Effects and animation can interpolate the release or hold a pose during a freeze. Only a later authoritative message changes the resulting damage.

The command queue, fixed-step loop and per-recipient projections have different lifetimes. Keep these boundaries when adding a spell. A new persistent field needs a save round-trip test. A new visible field needs a test for both the owner and a neighbour.

## Eirn and the XP ledger

The [shore plan](../../src/eirn-plan.js) uses a dedicated coordinate range after the saved dungeon floors. The crossing is a single relocation inside the existing simulation. The [server](../../src/rooms.js) blocks boarding during an accepted trade. World time drives the sea surface and wading penalty. The [encounter](../../src/eirn.js) owns three shared winches, a run number, one boss, a missing bell and a flood timer. Hero records hold personal story progress and the run in which the mage assisted. A save can resume an assist in the current nave. An imported character profile carries quest rewards and drops transient combat credit. The [projection](../../src/realm-stream.js) sends encounter clocks to island viewers. Spell damage, progression and reward decisions remain authoritative.

[Level costs](level-100.md) are shared by all clients. The server validates talent budgets and individual mastery unlocks at each save boundary. An ascended encounter records the opener's level before spawning its first wave.

## Decisions

[Simulation and delivery](ADR-001-realm.md) · [Character animation](ADR-002-rigs.md) · [Compact records](ADR-003-delivery.md) · [Continents and crossings](continents.md)

## Verification

A healthy process and a valid login do not measure capacity. Use the [load procedure](../capacity.md) before changing an admission limit. A second process reading and writing the same world files would allow conflicting trades and saves. To scale beyond a single writer, first isolate socket fan-out from simulation using ordered frame sequences and bounded queues. Keep private projections on an authenticated route. Verify reconnect, chat, cross-zone combat, trades and persistence before any migration.
