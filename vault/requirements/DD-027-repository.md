---
id: DD-027
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Navigate the game by responsibility

A new developer should be able to follow a feature across simulation, rendering, delivery, tests and documentation. Keep old world indices stable.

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
```

## Decisions

[The Unstruck Bell](../design/dhoram.md) · [Developer guide](../guide/start.md)

## Implementation

[code-atlas.mjs](../../tools/code-atlas.mjs) · [sim.js](../../src/core/sim.js) · [view.js](../../src/render/view.js) · [rooms.js](../../src/rooms.js)

## Verification

[Executable steps](../../tests/dhoram-steps.js) · [Release checks](../evidence/unstruck-bell.md)
