---
id: DD-008
type: requirement
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Compact combat delivery

Allow older and current clients to see the same fight. The client can request compact effects on the existing stream. Only the player who earned a drop may see it. Receiving no change must preserve the owner's visible loot. Sending an empty list must remove it. Losing a baseline forces a complete refresh.

On a compact connection, a reward or equipment change should carry only the changed private fields alongside the normal motion and combat values. Keep every changed field, including nested upgrades and simultaneous rewards. Reconstruct the same exact owner as a complete refresh. Send the complete owner after a skipped send, a new connection, a change of hero, or a change to the set of fields the receiver can see. Keep the existing format for plain clients. Compact readers can reuse unchanged personal status timers. A timer clearing to zero and the end of an echo must reach the owner. Movement, health, combat, mana, spell and potion controls remain available in every update.

Isolate a slow reader in public and invitation games. Stop sending state at 256 KiB queued. If the queue drains to 64 KiB or less, send a fresh view with the latest processed movement acknowledgement. Never replay skipped attacks or send another player's private rewards. If the queue stays above the recovery threshold for five seconds, disconnect only that reader. Cap each welcome and state at 1 MiB including any acknowledgement. Entry requires a complete welcome on a writable connection.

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

Scenario: A reward and a forge upgrade arrive together
  Given a compact receiver with one potion on the ground
  When the owner earns gold and upgrades armor in the same frame
  Then the owner sees both changes without receiving unchanged weapons again

Scenario: One slow reader drains while another remains blocked
  Given three compact readers watching the same fight
  When two readers fall behind and one drains after a pickup
  Then one stays current, one gets a private reset and only the stalled reader disconnects
```

## Decisions

[Wire format](../design/ADR-003-delivery.md) · [Slow readers](../design/delivery-gateway.md) · [Owner visibility](DD-002-frames.md)

## Implementation

[Handshake](../../src/rooms.js) · [Delivery gateway](../../src/server/delivery-gateway.js) · [Shared projection](../../src/net/scene-delta.js) · [Compact records](../../src/net/packed.js) · [Private updates](../../src/net/hero-snapshot.js) · [Receiver](../../src/net/stream.js)

## Verification

[Mixed clients](../../tests/packed.test.js) · [Private update tests](../../tests/owner-updates.test.js) · [Queue limits](../../tests/delivery-gateway.test.js) · [Recovery scenario](../../tests/gateway-steps.js) · [Executable scenarios](../../tests/horizon-steps.js) · [Paired replay](../evidence/owner-0334.md) · [Hosted results](../evidence/drowned-horizon.md)
