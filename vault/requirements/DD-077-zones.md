---
id: DD-077
type: requirement
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Follow the party across a doorway

A public world has one authoritative mage per active identity. Entering a castle, dungeon, building, cave, arena or expedition changes who sees the mage. Only players in that space see its combat. Flying spells stay where they were fired. If a player levels up immediately before crossing, deliver their unlock notice once even when both actions share a broadcast. Nearby friends, trading and siege priorities cannot expose another interior. Keep realm announcements, journal counts, online totals and the owner's private progress available throughout travel.

Players who enter the same dungeon in one world share its guardians and rewards under the existing combat rules. A separate invitation world owns its own encounters. Retain the full party roster across doors. Never apply a reward a second time to rebuild a view. A connection that misses a transfer must recover current actors, gear and loot with the next update. A previous connection cannot remove its replacement.

## Acceptance criteria

```gherkin
Scenario: Enter the crypt together while a friend waits outside
  Given two mages at the crypt gate and a witness on the road
  When both mages enter and leave a spell at the gate
  Then they see one shared set of crypt guardians and only the witness sees the road spell

Scenario: Catch up after a missed doorway update
  Given two mages at the crypt gate and a witness on the road
  When one receiver misses entry and collection of a potion
  Then the next view restores the crypt and the reward once without replaying pickup

Scenario: Reuse an unchanged room clock after a neighbour joins
  Given two receivers watching the same expedition room
  When a hidden fight changes and one receiver loses its baseline
  Then omit the unchanged encounter for the continuous receiver and refresh it for the other
```

See [world ownership and visibility](../design/world-zones.md), [public frames](DD-002-frames.md) and [delivery](DD-008-delivery.md).

## Decisions

[World ownership and visibility](../design/world-zones.md) · [Packed stream](../design/ADR-003-delivery.md)

## Implementation

[Owners](../../src/server/realm-ownership.js) · [Zones](../../src/server/world-zones.js) · [Continuity](../../src/net/continuity.js) · [Public realm](../../src/server/realm-stream.js) · [Invitation parties](../../src/net/party-stream.js)

## Verification

[Crossing](../../tests/zone-steps.js) · [Invitation and return](../../tests/realm-ownership.test.js) · [Clock example](../../tests/region-steps.js) · [Encounter updates](../../tests/region-stream.test.js) · [Network measurements](../evidence/networking-0350.md)
