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

## Lineage and Orsava

The rig keeps a stable neck, weapon socket and armor skeleton when the player changes lineage. Cache each head by body, detail level and lineage. Map the [portrait textures](../../src/visages.js) to vertex coordinates at build time for each mesh. The eyelids and brows remain animated. When the [dark elf](../../src/dark-elf.js) ears sweep back, the clasps and cheek ornaments follow the same head bone. At close range the [sun mantle](../../src/solar-regalia.js) binds its clasp to the spine and its plates to the arms.

Use a separate [quadruped rig](../../src/mirror-hound.js) for the mirror hound. Its charge pose answers the same attack and freeze signals as other enemies. The two dungeon lords retain the warden combat contract and use different proportions, equipment and motion. The renderer follows the server’s attack timing.

## Consequences

Pose blending improves visual continuity but never moves the server collision volume. Avoid per-frame geometry rebuilds or texture swaps. Full photorealism remains limited by the procedural face and hair models. Check clipping and light response on physical phones as well as browser emulation.

## Implementation

[Inspection geometry](../../src/inspection.js) · [Bow](../../src/hunter.js) · [Transitions](../../src/pose-transition.js) · [Foot placement](../../src/motion.js)

## Verification

[Interrupted attacks](../requirements/DD-004-combat.md) · [Equipment](../requirements/DD-005-gear.md) · [Lineage](../requirements/DD-014-lineage.md)
