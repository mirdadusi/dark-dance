---
id: DD-002
type: requirement
project: '[[vault/projects/velthrain]]'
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

Scenario: A dense crowd keeps a stable shared view
  Given two neighbours among 100 mages
  When both receive the next update in the same crowded square
  Then each candidate is scored once and both see the same twelve mages in order
```

Above 64 players, keep up to twelve ordinary neighbours per square. Preserve the previous order at equal scores and finish the current ring of squares before choosing the twelve. Membership in the previous view cannot extend the range. Priority actors still appear separately for the relevant viewer in the [same space](DD-077-zones.md).

Build each enemy’s public row only when a viewer needs it, at most once per broadcast. Preserve the simulation order, the 48-metre boundary outdoors in crowds and the exceptions for outdoor wardens and seal guards. Keep all enemies inside the current interior, including expedition rooms and Abyss floors. Global hunt and raid counts must still include distant enemies. A viewer who regains sight of an enemy receives a complete public row even if another viewer kept seeing it. Never send private targeting or patrol information.

## Friends across doors

When a friend enters another room or leaves the nearby selection, keep the online indicator while the server reports them connected. Show their location only from a visible actor. A disconnected friend appears offline. After congestion, refresh the roster once from current membership and discard missed social notices. The nearby tab counts the other mages listed there, excluding the viewer and blocked accounts. The realm population covers everyone connected.

## Decisions

[Simulation and delivery](../design/ADR-001-realm.md)

## Implementation

[Public scene](../../src/server/realm-stream.js) · [Local state reader](../../src/net/stream.js)

## Verification

[Friend presence across a crypt door](../../tests/presence.test.js) · [Two-account browser check](../../tests/commons-browser.mjs)

[Executable examples](../../tests/behaviour.test.js) · [Interest and privacy checks](../../tests/realm-stream.test.js)

[Iron Vigil test record](../evidence/iron-vigil.md) · [Crowded-cell comparison](../evidence/nearby-0332.md) · [Enemy projection comparison](../evidence/nearby-0334.md)
