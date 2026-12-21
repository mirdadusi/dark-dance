---
type: decision
project: '[[vault/projects/dark-dance]]'
area: Realm
status: active
---

# ADR 001 · Separate simulation time from network delivery

## Context

An earlier server benchmark admitted a thousand WebSocket sessions on the target machine. World speed fell to 27.1% under the encrypted stress test. Preparing each viewer independently repeated much of the same work. A late broadcast could permanently discard elapsed time.

## Decision

Use a fixed 50 ms step and a monotonic deadline. Service at most four owed steps per callback. Consume a tap once and drain at most one queued order per step. Keep up to one second of debt across callbacks. After a longer suspension run one bounded batch and resume normally. A room with over 128 players normally sends every other tick. If the next deadline has passed, wait for four accumulated ticks. At least 100 ms behind, wait for eight. A catch-up batch can cross the threshold by up to three ticks. Effects from those steps are concatenated. Repeated overload is still a capacity failure.

Build a public projection for a six-metre cell, keyed by the previous set of visible public rows. Materialize rows lazily. Append priority actors, private loot, notices and hero changes per viewer. A layer transition removes the old ID and adds a full replacement. A skipped send invalidates that peer’s baseline. The next delivered frame rebuilds local state. Ordered WebSockets remain the transport. Inventory snapshots own their nested values.

## Consequences

The projection cache lasts one broadcast. The cold snapshot costs memory per peer. Reducing the update rate under pressure protects physics but can still hurt responsiveness. Both clock drift and delivery gaps must pass. Simply increasing the login limit or adding more writers to one save directory would not solve these issues.

## Implementation

[Clock](../../src/server/realm-clock.js) · [Command consumption](../../src/server/realm-input.js) · [Projection](../../src/net/scene-delta.js) · [Private snapshot](../../src/net/hero-snapshot.js)

## Verification

[Clock](../requirements/DD-001-clock.md) · [Privacy](../requirements/DD-002-frames.md) · [Controls](../requirements/DD-003-controls.md) · [Capacity](../requirements/DD-006-capacity.md)
