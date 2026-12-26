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

### Mage portraits and armor in 0.37.1

[DD-005](../requirements/DD-005-gear.md) covers the six existing playable heads, their close views and the fitted three-piece cuirass. The [head builder](../../src/render/actors/mage-court.js) marks these sculpts locally with `playerFace`. Other residents and bosses can use the same eye builder without inheriting these changes. The head and garment caches still own the geometry. All changes happen during model construction. They require no new asset, texture upload, shader variant, draw pass, network field or save migration.

The [facial profile](../../src/core/mage-profile.js) mirrors the distance from the nose to place the two eye sockets. Taking the absolute distance creates a sharp change in slope at the middle. Within 9 mm of the centre, use a cubic curve that starts flat and meets the unmodified distance with the same slope. Widen the bridge gradually as it rises between the brows. [Soft tissue](../../src/render/actors/features.js) blends from the brow into the forehead over 21 mm. The [slope check](../../tests/face-profile.test.js) samples six heights on the human man. The largest left/right slope difference across a one-micrometre step fell from 0.221 to less than 0.00016.

The [eyes](../../src/render/actors/eyes.js) use a shared falloff for the upper lid shadow on the iris and the white of the eye. This approximates the shadow in the resting shape. Blink and gaze still use the existing bones. Pigment begins at 32% of iris radius and ramps outward, giving small irises a visible band around the pupil. The raised surface of the cornea carries the moving highlight from the [light shader](../../src/render/actors/surface-detail.js). Removing the fixed luminous dots lets this glint move out of sight when the wearer turns away. The compact head uses the same profile. The mirror groups the original 18 loose strands at each temple into nine broader, tapered locks to reduce gaps between lit pixels. The two changes save 720 triangles per close head and leave the compact head count unchanged.

On the [cuirass](../../src/render/actors/cuirass.js) a full ring uses 48 samples to represent 16 raised ridges. The [compact index](../../src/render/actors/patch-index.js) keeps one sample on each crest and connects the crests with straight edges. These edges can cut through a raised ornament even if the analytical curves never touch. Reducing the ridge relief from 6 to 3.6 mm and seating the second braid closer to the first keeps the trim clear. A bounded gap allows for the flatter facets of the compact mesh.

| Tier 1 plate assembly | Triangle count | Trim vertices checked | Before, radial clearance | After, radial clearance |
|---|---:|---:|---:|---:|
| Full | 8,480 | 3,360 | 0.32 to 7.90 mm | 0.74 to 6.10 mm |
| Compact | 2,752 | 1,440 | −1.17 to 10.14 mm | 0.51 to 9.08 mm |

The [executable checks](../../tests/inspection-steps.js) sample the pigment before lighting at both detail levels. They project rays through the indexed triangles of each plate, checking the raised leaves, braids and rivet surrounds. Sixteen sampled vertices used to penetrate a compact plate. All sampled vertices now clear it. A vertex sample cannot rule out every possible edge intersection.

Run `node --test --test-name-pattern=DD-005 tests/behaviour.test.js` and `node --test tests/face-profile.test.js tests/likeness.test.js tests/lifelike.test.js`. For visual review use the [mirror](../../src/render/conversation.js) on Full and mobile Low. Compare both body choices for each lineage in studio light with armor 1, weapon 4 and 119% face zoom. Turn the head slowly and follow the reflection. Switch to armor 4 and compare the raised trim under Studio, Dawn and Forge. The [mirror journey](../../tests/mirror-browser.mjs) also exercises gear retention.

A Chromium replay on 26 December 2026 used 684 × 768 and 456 × 512 inspection buffers. It compared the same poses with the original 0.37.0 geometry. The human woman at close range went from 146,498 to 145,778 triangles per pass. The two indexed draws on Low and four with full shadows stayed constant. A Low face inspection still uses the close head. The whole-figure Low preview used the reduced head. Fine hair and highlights can still alias on Low, and a physical tablet motion check remains open.

## Paw contact and sidesteps

[DD-004](../requirements/DD-004-combat.md) covers combat motion at both graphics settings. The [view](../../src/render/view.js) supplies the actor’s world position, direction of travel, remaining attack fraction, freeze and encounter state. The rig moves joints relative to that position. A boot planting or a jaw closing cannot move the collider, award damage or postpone the server's next hit.

### Cancelling a bite

The [four-legged rig](../../src/render/actors/quadruped.js) used to stop drawing changes before cancelling its strike. When the remaining warning became zero, the next update treated the interrupted attack as a release. The Mirror Hound appeared to bite even after a successful freeze.

1. On the first frozen update clear the strike clock and hold the joints exactly still. On thaw, capture the last visible pose before computing movement or recoil. A new warning can drive a fresh attack.
2. The [blend](../../src/render/motion/pose-transition.js) interpolates joint positions and rotations from that pose for 165 ms. A lethal hit takes priority and blends into the fall over 230 ms. Revival uses 210 ms. The actor allocates one snapshot at its first interruption and reuses it until disposal. Bipeds and quadrupeds share this operation and retain distinct falling poses.
3. Keep the existing encounter clock. Hadrun’s dive still raises the reflection through the ice. Skip height queries while the authored movement takes the body off the surface.

### Supporting the body

The [stride clock](../../src/render/motion/motion.js) tracks pace and phase per actor. It integrates changes in speed at the midpoint of short intervals, with at most twelve per update. A constant pace takes one calculation. Sampling at the end of each frame had placed the trotting paws farther forward on slow displays. Below one cycle per second, shorten paw travel in proportion to speed so the animal settles when it stops.

For each [paw](../../src/render/motion/paw-stance.js), scale the local target, turn it by the body's heading and add the root position. Query the ground at that point. Convert the result back to a model-space offset, limit it to ±0.14 and ease it into the two-link leg solver. A cliff edge can exceed that reach. The view already limits these creature queries to 11 metres from the camera. Each paw caches one static height at an exact coordinate. A changed location or sampler replaces the cached value. Four stationary paws needed four calls over ten frames. Moving paws can cost four calls per frame. The solver publishes each final paw rotation once.

A mage aiming a spell may move sideways. Previously, when a boot reached the centreline the solver held it there relative to the body, letting the foot slide over the floor. The solver now widens the stance and limits the sideways path to 0.46 model units. Shorten both the step distance and the time planted by the same fraction. The ratio remains the speed of the body, so each planted foot travels back at that speed. Apply the same fraction along the forward axis for diagonal movement. The spell clock and staff aim remain independent.

### Replaying the change

Run `node --test --test-name-pattern=DD-004 tests/behaviour.test.js`, then `node --test tests/strike-motion.test.js tests/heavens-cast.test.js`. The [examples](../../tests/strike-steps.js) use real bones. The [rate checks](../../tests/strike-motion.test.js) exercise 15, 30, 60 and 120 Hz for the trot, plus retreating diagonally and strafing at 30, 60 and 120 Hz.

On 26 December 2026 a controlled 60 Hz replay on an Apple M2 Pro used the same starting phase for both revisions. For the sidestep it held Tempest at 0.59 remaining to isolate the moving feet. The [battle logic](../../src/core/sim.js) does not prolong a cast this way.

| Test | 0.37.0 | 0.37.1 |
|---|---:|---:|
| Mirror Hound muzzle movement on the first frame after thaw | 52.5 cm | 0.93 cm |
| Hadrun muzzle movement on the first frame after thaw | 86.0 cm | 1.49 cm |
| Largest error after settling eight paws on an oblique slope | 9.31 cm | Below 0.3 cm |
| Dark elf moving sideways at 2.4 m/s, maximum lead boot displacement during contact | 26.9 cm | 1.81 cm |

Chromium drew the frozen animal, the first clear frame and the 200 ms recovery at reduced and full detail. The thaw frames each used two draws and 11,630 triangles including the reference floor on both revisions. The [nine-actor replay](../../tests/animation-profile.mjs) counted 131,332 joint conversions at 60 Hz before and 130,960 after. Run it independently on each revision because the poses intentionally differ. These counts do not measure graphics time or heat on a tablet.

## Norrveil

Dwarves use their own face coordinates, braids and proportions on the equipped skeleton. A shorter stride changes foot timing. The same movement input covers the same server distance. [Casting hands](../../src/render/actors/casting-hand.js) add finger motion only to mages. [Shared quadruped construction](../../src/render/actors/quadruped.js) reuses geometry across instances while [Hadrun](../../src/render/actors/hadrun.js) reads phase and remaining time from his own encounter. See [the motion tests](../../tests/norrveil-actors.test.js) and [the mirror examples](../requirements/DD-016-dwarves.md).

## Consequences

Pose blending improves visual continuity but never moves the server collision volume. Avoid per-frame geometry rebuilds or texture swaps. Full photorealism remains limited by the procedural face and hair models. Check clipping and light response on physical phones as well as browser emulation.

## Implementation

[Inspection geometry](../../src/render/inspection.js) · [Bow](../../src/render/actors/hunter.js) · [Transitions](../../src/render/motion/pose-transition.js) · [Foot placement](../../src/render/motion/motion.js)

## Verification

[Interrupted attacks](../requirements/DD-004-combat.md) · [Equipment](../requirements/DD-005-gear.md) · [Lineage](../requirements/DD-014-lineage.md)
