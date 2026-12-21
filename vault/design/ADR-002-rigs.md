---
type: decision
project: '[[vault/projects/dark-dance]]'
area: Combat
status: active
---

# ADR 002 · Share the model and animate the response

## Context

A rigid string stretched during bow draw, a frozen attack could snap to guard, and a raised staff blocked armor in profile. The world and the inspection panel display the same hero.

## Decision

Share immutable geometry buffers. Give each actor a skeleton and local transition state. Use a shorter draw range on a separate geometry view during face and armor inspection. Keep the full figure unchanged. Align the corneal surface and eyelids with the same eye rig. Let the hunter’s bow limbs flex on draw. Support the front foot during the strike, blend interruptions from the current pose and start falls from the pose that was hit.

## Consequences

Pose blending improves visual continuity but never moves the server collision volume. Avoid per-frame geometry rebuilds or texture swaps. Full photorealism remains limited by the procedural face and hair models. Check clipping and light response on physical phones as well as browser emulation.

## Implementation

[Inspection geometry](../../src/inspection.js) · [Bow](../../src/hunter.js) · [Transitions](../../src/pose-transition.js) · [Foot placement](../../src/motion.js)

## Verification

[Interrupted attacks](../requirements/DD-004-combat.md) · [Equipment](../requirements/DD-005-gear.md)
