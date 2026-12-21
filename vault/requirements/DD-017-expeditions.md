---
id: DD-017
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Add expeditions without coupling the server to the screen

A crossing uses one existing world. Preserve the coordinates and indices in saved games. The public server selects scenes by room and sends encounter clocks by continent. The simulation runs without a browser or rendering library.

## Acceptance criteria

```gherkin
Scenario: Open a chart for each room
  Given the room catalog for all open crossings
  When the map and the simulation look up every entrance
  Then each room has a distinct range, a matching chart and a stable save index

Scenario: Leave a distant encounter
  Given a compact client in the abbey and nearby mages in two different dungeons
  When the client crosses continents and reconnects in the Vale
  Then each scene shows only local mages and clears the previous continent clock

Scenario: Keep the simulation portable
  Given the authoritative simulation and public replication entry points
  When their static module dependencies are traced
  Then no reachable module imports a renderer or client interface
```

## Decisions

[Expedition architecture review](../design/ADR-004-expeditions.md) · [Snapshot protocol](../design/ADR-003-delivery.md)

## Implementation

[Catalog](../../src/expeditions/regions.js) · [Command registry](../../src/expeditions/expedition-actions.js) · [Encounter strategies](../../src/expeditions/expedition-combat.js) · [Lifecycle](../../src/expeditions/expedition-state.js) · [Client adapters](../../src/expeditions/expedition-ui.js) · [Regional frames](../../src/server/region-stream.js)

## Verification

[Executable steps](../../tests/milestone-steps.js) · [Two connected players](../../tests/norrveil-network.test.js) · [Norrveil journey](DD-015-norrveil.md)
