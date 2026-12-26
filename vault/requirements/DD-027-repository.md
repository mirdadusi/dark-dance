---
id: DD-027
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Navigate the game by responsibility

A new developer should be able to follow a feature across simulation, rendering, delivery, tests and documentation. Keep old world indices stable.

The architecture guide must identify who owns a resource, when it is released, what survives a failure and how to verify it. Keep load generators, observation files and operator commands out of the web and game service dependency paths. Update the documented runtime counts after a boundary change.

## Acceptance criteria

```gherkin
Scenario: Follow code in the guide
  Given the production modules in the source tree
  When the developer opens the generated source map
  Then every runtime module has a working entry and no missing local import

Scenario: Respect engine boundaries
  Given the simulation and its static dependencies
  When the source graph is inspected from the simulation root
  Then rendering, client and host adapters are unreachable from the rules

Scenario: Keep local instrumentation separate from the deployed game
  Given the production modules in the source tree
  When the browser and server entry points are followed
  Then the architecture inventory matches and neither path imports load tests or operator commands
```

## Decisions

[Architecture](../guide/stability.md) · [Client resources](../guide/client-lifetime.md) · [Room ownership](../guide/realm-architecture.md) · [The Unstruck Bell](../design/dhoram.md) · [Developer guide](../guide/start.md)

## Implementation

[code-atlas.mjs](../../tools/code-atlas.mjs) · [sim.js](../../src/core/sim.js) · [view.js](../../src/render/view.js) · [rooms.js](../../src/rooms.js)

## Verification

[Executable steps](../../tests/dhoram-steps.js) · [Release checks](../evidence/unstruck-bell.md)
