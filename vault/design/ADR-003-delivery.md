---
type: decision
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# ADR 003 · Compact public combat records

## Context

The earlier [replication change](ADR-001-realm.md) let viewers in a cell share some server work. An individual connection still received the names of all visible equipment fields, effect properties and a private list of unchanged loot on each frame. Allocating a compressor per socket would put more pressure on two busy CPUs.

## Decision

Keep the existing ordered WebSocket path and version 2 patches. Request `packed: 1` during public sign-in. Older clients omit it, and an older host can ignore the request. The client recognizes the response by the marker on each state. No save format, simulation precision, actor limit or combat radius changes. A private party still uses its existing protocol.

| Record | Rule |
| --- | --- |
| Public mage | Send a 22-value tuple with two equipped forge ranks on first sight or an equipment change. A visible [dark elf or mantle](../requirements/DD-014-lineage.md) uses the public object form so earlier clients can still read equipment. Changing either cosmetic replaces the row. Inventory stays in the owner envelope. |
| Motion | An 11-value player update can omit the last six status values only if all six are zero. Missing values explicitly clear earlier effects. Enemy motion retains its original layout. |
| Missile | A 13-value birth record includes owner, kind, color, velocity, hostility, optional rift and remaining lifetime. Updates use the four-value motion tuple. |
| Hit and cast | Ordered tagged arrays retain actor, source or spell, customization and visual position. Other effects keep their original objects. Convert fractional visual coordinates and timing to thousandths. |
| Loot | Each peer remembers its own last serialized list. Omit an identical list only with a valid baseline. Send an explicit empty array after the final pickup. A reset always resends the full list. |
| Private hero | Keep exact motion, health, mana and cooldowns. On compact connections send each changed inventory, reward or quest field once. Replace a changed nested record as a whole. Never share this comparison or its baseline between recipients. |

### Keeping an exact hero

Previously any gold or XP change sent the entire hero again. Stream 2 already interprets an owner with an ID as a replacement and merges fields without an ID into the preceding private hero. Continue using that rule for [compact owner updates](../../src/net/hero-snapshot.js). Keep the previous values independent of mutable simulation objects. Compare and record all changes before emitting the update. A previous frame must remain usable by the interface when it compares two snapshots.

A merge cannot remove an old field. Send the complete hero on a change of identity or layout, including a field that becomes undefined and disappears during JSON encoding. A new socket starts without a baseline. If the server skips delivery it clears the recipient's rows and the next projection resets both private and public state. Plain clients still receive the complete hero on a private change. Neither prediction nor movement acknowledgements participate in this comparison.

The producer keys the projection cache by scene, encoding and previous public membership. Only the public part can be shared. The client expands effects before audio, particles or pose selection. Actor state is reconstructed separately. Keep tuple ordering synchronized in the [codec](../../src/net/packed.js). Extend the negotiation marker if an incompatible layout is needed. A new combat effect should remain an object until a round-trip test covers the new layout.

## Consequences

The [projection profile](../../tests/replica-profile.mjs) can compare `--plain` with the default on one checkout. Savings in application bytes do not guarantee lower CPU time. The [survey](../requirements/DD-010-survey.md) checks both clock and delivery on a private TLS path. Changing production admission requires separate evidence.

## Implementation

[Delivery adapter](../../src/rooms.js) · [Client](../../src/main.js) · [Projection](../../src/server/realm-stream.js) · [Cell cache](../../src/net/scene-delta.js) · [State merge](../../src/net/stream.js)

## Verification

[DD-008](../requirements/DD-008-delivery.md) · [Compatibility tests](../../tests/packed.test.js) · [Lineage and room changes](../../tests/orsava.test.js) · [Release measurements](../evidence/drowned-horizon.md) · [Private owner comparison](../evidence/owner-0334.md)
