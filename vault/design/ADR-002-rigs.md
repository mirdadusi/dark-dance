---
type: decision
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# ADR 002 · Share the model and animate the response

## Context

A rigid string stretched during bow draw, a frozen attack could snap to guard, and a raised staff blocked armor in profile. The world and the inspection panel display the same hero.

## Decision

Share immutable geometry buffers. Give each actor a skeleton and local transition state. Use a shorter draw range on a separate geometry view during face and armor inspection. Keep the full figure unchanged. Align the corneal surface and eyelids with the same eye rig. Let the hunter’s bow limbs flex on draw. Support the front foot during the strike, blend interruptions from the current pose and start falls from the pose that was hit.

## Lifetime of a mirror close-up

[DD-005](../requirements/DD-005-gear.md) applies across many changes of equipment. A buffer holds numbers such as vertex positions or triangle indices. A WebGL vertex array tells the graphics driver which buffers to read for a draw. Reusing the numbers saves memory, but every geometry view can still have a distinct vertex array in each WebGL context.

1. The [actor builder](../../src/render/actors/actors.js) records the triangle index count before adding the staff. The [equipment cache](../../src/render/actors/pattern-cache.js) owns this original geometry. A portrait and players in the world can each hold it while wearing the outfit.
2. The [portrait renderer](../../src/render/conversation.js) uses its own WebGL context. For a face or breastplate it briefly substitutes a [cropped geometry](../../src/render/inspection.js). The crop shares the index and attributes. A shorter draw range omits the staff. A `finally` block restores the original geometry and weapon visibility, including after a draw error.
3. Keep one crop per original geometry in a weak map. Switching between close views or returning to the whole figure does not allocate another crop. Closing the mirror or changing one mage's equipment cannot determine whether other wearers still need it. Keep the existing 16 MiB idle outfit budget and its least-recently-used eviction order.
4. On eviction the original geometry emits `dispose`. The crop's listener unregisters itself, deletes the weak-map entry and disposes the crop exactly once. This releases the mirror's vertex array and lets Three.js delete its buffers even when only the crop was drawn in this context. Garbage collection of the weak-map key alone cannot perform that renderer cleanup. A later rebuild creates a fresh crop.

The lifetime follows the same final eviction as the [alternative mobile indices](../../src/render/actors/patch-index.js). No renderer changes another wearer's draw range or equipment. The game sends no new messages and writes no additional save fields.

### Measuring retention

The [executable example](../../tests/inspection-steps.js) keeps a second wearer alive and forces eviction only after both release the outfit. It initially observed zero crop disposals. Run `node --test --test-name-pattern=DD-005 tests/behaviour.test.js` and `node tests/inspection-browser.mjs` to reproduce the [WebGL replay](../../tests/inspection-browser.mjs).

On 26 December 2026 the Chromium replay used an Apple M2 Pro. It alternated face and armor views across eight weapon tiers and three armor tiers twice. Each 128 × 128 draw used the real mage outfit and cache with a simple material to isolate the geometry from other portrait draws. The replay counts WebGL create and delete calls after context initialization and checks the triangle count at every draw.

| Detail | Inspections | Live buffers before | Live buffers after | Live vertex arrays before | Live vertex arrays after |
|---|---:|---:|---:|---:|---:|
| Reduced | 24 | 192 | 80 | 24 | 10 |
| Reduced | 48 | 384 | 80 | 48 | 10 |
| Full | 24 | 192 | 56 | 24 | 7 |
| Full | 48 | 384 | 56 | 48 | 7 |

After 48 draws the cache had evicted 38 reduced or 41 full outfits. Each surviving crop used seven attribute buffers and one index buffer. Reduced outfits are smaller, so more fit within the same idle budget. Their retired source arrays totaled 68,081,545 bytes at reduced detail and 95,510,733 bytes at full detail. These are counts of source bytes over the replay. The driver determines actual graphics memory use. This test covers mirror ownership only. Hardware frame time, thermal behavior and other world resources need separate measurements.

## Lineage and Orsava

The rig keeps a stable neck, weapon socket and armor skeleton when the player changes lineage. Cache each head by body, detail level and lineage. Map the [portrait textures](../../src/render/actors/visages.js) to vertex coordinates at build time for each mesh. The eyelids and brows remain animated. When the [dark elf](../../src/render/actors/dark-elf.js) ears sweep back, the clasps and cheek ornaments follow the same head bone. At close range the [sun mantle](../../src/render/actors/solar-regalia.js) binds its clasp to the spine and its plates to the arms.

Use a separate [quadruped rig](../../src/render/actors/mirror-hound.js) for the mirror hound. Its charge pose answers the same attack and freeze signals as other enemies. The two dungeon lords retain the warden combat contract and use different proportions, equipment and motion. The renderer follows the server’s attack timing.

## Norrveil

Dwarves use their own face coordinates, braids and proportions on the equipped skeleton. A shorter stride changes foot timing. The same movement input covers the same server distance. [Casting hands](../../src/render/actors/casting-hand.js) add finger motion only to mages. [Shared quadruped construction](../../src/render/actors/quadruped.js) reuses geometry across instances while [Hadrun](../../src/render/actors/hadrun.js) reads phase and remaining time from his own encounter. See [the motion tests](../../tests/norrveil-actors.test.js) and [the mirror examples](../requirements/DD-016-dwarves.md).

## Consequences

Pose blending improves visual continuity but never moves the server collision volume. Avoid per-frame geometry rebuilds or texture swaps. Full photorealism remains limited by the procedural face and hair models. Check clipping and light response on physical phones as well as browser emulation.

## Implementation

[Inspection geometry](../../src/render/inspection.js) · [Bow](../../src/render/actors/hunter.js) · [Transitions](../../src/render/motion/pose-transition.js) · [Foot placement](../../src/render/motion/motion.js)

## Verification

[Interrupted attacks](../requirements/DD-004-combat.md) · [Equipment](../requirements/DD-005-gear.md) · [Lineage](../requirements/DD-014-lineage.md)
