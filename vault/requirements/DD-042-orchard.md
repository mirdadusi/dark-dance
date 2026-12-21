---
id: DD-042
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Restore two drowned crossings

Keep each mage’s lamps and graft separate. The inscriptions belong to Iona and Bram. Finishing the journey points to the still-closed railway.

## Acceptance criteria

```gherkin
Scenario: One lamp survives
  Given a mage with the tracing on Iona’s register
  When the mage lights the ferry steps twice, reloads and lights the mill
  Then both streets are lit and the first chapter pays only once

Scenario: An iron triangle
  Given the silver pear recovered from Liora
  When the mage opens it at Bram’s bench and tries two different scars
  Then the triangular graft opens the Nursery and its payment survives a reload
```

## Decisions

[The Orchard Below](../design/mireth.md) · [The Moving Heavens](../design/moving-heavens.md)

## Implementation

[mireth.js](../../src/expeditions/mireth/mireth.js) · [mireth-ui.js](../../src/expeditions/mireth/mireth-ui.js) · [mireth-graft.js](../../src/expeditions/mireth/mireth-graft.js) · [mireth.test.js](../../tests/mireth.test.js)

## Verification

[Executable steps](../../tests/mireth-steps.js) · [Checks and limits](../evidence/orchard-below.md)
