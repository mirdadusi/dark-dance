---
id: DD-043
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Combat
status: active
---

# Fight in the upside-down orchard

Keep the live scores aligned with their Atlas rehearsals. Support cooperative handoffs and a solo route. Resolve contribution on the server.

## Acceptance criteria

```gherkin
Scenario: Reflect the lamp
  Given two mages on opposite sides of Liora’s pool
  When the leader tries to cover the pool alone and the partner answers instead
  Then a second lamp opens a four-second strike and the rooted circle offers shelter

Scenario: Save the saplings
  Given a solo mage at the first graft
  When the mage cuts and binds both rows
  Then Orren opens for six seconds and only the planting beds shelter the mage
```

## Decisions

[The Orchard Below](../design/mireth.md) · [The Moving Heavens](../design/moving-heavens.md)

## Implementation

[mireth-encounters.js](../../src/expeditions/mireth/mireth-encounters.js) · [timed-ward.js](../../src/expeditions/timed-ward.js) · [mireth-network.test.js](../../tests/mireth-network.test.js)

## Verification

[Executable steps](../../tests/mireth-steps.js) · [Checks and limits](../evidence/orchard-below.md)
