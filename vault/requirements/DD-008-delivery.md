---
id: DD-008
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Realm
status: active
---

# Compact combat delivery

Allow older and current clients to see the same fight. The client can request compact effects on the existing stream. Only the player who earned a drop may see it. Receiving no change must preserve the owner's visible loot. Sending an empty list must remove it. Losing a baseline forces a complete refresh.

## Acceptance criteria

```gherkin
Scenario: Recover the owner's unchanged loot after a missed send
  Given a compact receiver with one potion on the ground
  When an unchanged update is followed by a transport reset
  Then the potion survives the delta and the reset sends it again

Scenario: An item is collected between frames
  Given a compact receiver with one potion on the ground
  When the last potion leaves the ground
  Then the client receives an explicit empty drop list
```

## Decisions

[Wire format](../design/ADR-003-delivery.md) · [Owner visibility](DD-002-frames.md)

## Implementation

[Handshake](../../src/rooms.js) · [Shared projection](../../src/net/scene-delta.js) · [Compact records](../../src/net/packed.js) · [Receiver](../../src/net/stream.js)

## Verification

[Mixed clients](../../tests/packed.test.js) · [Executable scenarios](../../tests/behaviour.test.js) · [Hosted results](../evidence/drowned-horizon.md)
