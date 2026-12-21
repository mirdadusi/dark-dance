---
id: DD-002
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Realm
status: active
---

# Private and shared frames

Players near each other can reuse the same public combat data. Inventory, quest progress, gold, private notices and loot belong only to the recipient. The current trade partner, siege opponents and nearby friends must stay visible.

## Acceptance criteria

```gherkin
Scenario: Independent rewards inside a crowded cell
  Given two neighbours among 100 mages
  When one mage finds gold and improves an unequipped item
  Then only the owner receives the private change and both see the same visible attack

Scenario: Recover a slow connection
  Given two neighbours among 100 mages
  When a mage misses a frame and returns in another cell
  Then the first frame back resets the old view and restores personal gear
```

## Decisions

[Simulation and delivery](../design/ADR-001-realm.md)

## Implementation

[Public scene](../../src/server/realm-stream.js) · [Local state reader](../../src/net/stream.js)

## Verification

[Executable examples](../../tests/behaviour.test.js) · [Interest and privacy checks](../../tests/realm-stream.test.js)

[Iron Vigil test record](../evidence/iron-vigil.md)
