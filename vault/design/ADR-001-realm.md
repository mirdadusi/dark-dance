---
type: decision
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# ADR 001 · Separate simulation time from network delivery

## Context

An earlier server benchmark admitted a thousand WebSocket sessions on the target machine. World speed fell to 27.1% under the encrypted stress test. Preparing each viewer independently repeated much of the same work. A late broadcast could permanently discard elapsed time.

## Decision

Use a fixed 50 ms step and a monotonic deadline. Service at most four owed steps per callback. Consume a tap once and drain at most one queued order per step. Keep up to one second of debt across callbacks. After a longer suspension run one bounded batch and resume normally. A room with over 128 players normally sends every other tick. If the next deadline has passed, wait for four accumulated ticks. At least 100 ms behind, wait for eight. A catch-up batch can cross the threshold by up to three ticks. Effects from those steps are concatenated. Repeated overload is still a capacity failure.

Build a public projection for a six-metre cell, keyed by the previous set of visible public rows. Materialize rows lazily. Append priority actors, private loot, notices and hero changes per viewer. A layer transition removes the old ID and adds a full replacement. A skipped send invalidates that peer’s baseline. The next delivered frame rebuilds local state. Ordered WebSockets remain the transport. Inventory snapshots own their nested values.

## Choosing nearby mages

With more than 64 mages, round each coordinate down to its six-metre cell and measure from the cell centre. Visit the centre first, then square rings out to eight cells. Visit cells in increasing X and then Z order within a ring. Within each cell, keep the simulation order. Stop after the first complete ring that supplies at least twelve eligible mages. A nearer mage in a later ring does not displace a mage already chosen from that search.

Precompute the cell offsets once. Discard candidates beyond 48 metres, then subtract nine square metres from the squared distance for each previously visible mage. The [room broadcaster](../../src/server/realm-stream.js) scores each eligible candidate once. Insert it into a list of at most twelve rows, after existing equal scores. This preserves the order of the former stable sort. Scores and rows belong only to the current cell. Priority actors and personal updates still belong to the receiver. Smaller populations share one view per [occupied space](world-zones.md).

## Choosing visible enemies

The [broadcaster](../../src/server/realm-stream.js) examines the simulation array in order. Index each enemy in its occupied space. Share the interior enemy list across its cells so that all guardians, including distant wing bosses and Abyss seals, remain on the map. Outdoor crowds use the cell centre and include the exact 48-metre boundary, with exceptions for outdoor wardens and seal guards. The journal counts all live hunt targets and raiders independently of those tests.

On the first match, filter the enemy through `publicEnemy` and cache its encoded row by actor identity for this broadcast. Reuse it for other cells and formats. Only the public projection enters scene data. The [sender](../../src/rooms.js) consumes all views synchronously before the world changes. Never keep this index across a tick or an asynchronous wait. A viewer’s own previous IDs determine whether to send a full enemy or a movement update.

## Friend presence

The [friends packet](../../src/server/citizens.js) supplies the connection flag separately from actor rows. The [social panel](../../src/client/community.js) uses that flag for friends when the shared view changes. Derive a location only from the current actor, discarding it on the first frame without that actor. This allows a remote friend to stay online without publishing a destination. The nearby count and rows use the same filtered list. The HUD still uses the realm population. A failed friends write sets one pending flag. Retry after the next writable public state using current profiles. A successful send clears the flag. This keeps memory bounded and avoids replaying social messages.

## Consequences

The projection cache lasts one broadcast. The cold snapshot costs memory per peer. Reducing the update rate under pressure protects physics but can still hurt responsiveness. Both clock drift and delivery gaps must pass. Simply increasing the login limit or adding more writers to one save directory would not solve these issues.

## Implementation

[Clock](../../src/server/realm-clock.js) · [Command consumption](../../src/server/realm-input.js) · [Projection](../../src/net/scene-delta.js) · [Private snapshot](../../src/net/hero-snapshot.js)

## Verification

[Clock](../requirements/DD-001-clock.md) · [Privacy](../requirements/DD-002-frames.md) · [Controls](../requirements/DD-003-controls.md) · [Capacity](../requirements/DD-006-capacity.md)

[Enemy visibility, allocation counts and packet comparison](../evidence/nearby-0334.md)
