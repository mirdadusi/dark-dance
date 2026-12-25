---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Moving through a crowd · 0.34.4

[DD-050](../requirements/DD-050-displays.md) requires prompt appearances with the selected rendering detail. [DD-071](../requirements/DD-071-hero-detail.md) protects the mage's face and equipment. [DD-070](../requirements/DD-070-responsiveness.md) keeps the server responsible for combat. No changes apply to saves, spells learned, collision, damage or packets.

## A group comes into view

The [view](../../src/render/view.js) starts loading an actor inside 27 metres and keeps an existing actor until 29 metres. The extra two metres prevent repeated rebuilding when the camera moves near the threshold. During arrival, the loading screen already schedules the work. Once play starts, the [approach queue](../../src/render/actors/approach.js) handles a newly visible actor.

1. The local player, an opponent, a warden, an actor within 15 metres or a fighter with aggro, windup or combat state can finish immediately. A partly built actor becoming urgent keeps its progress. A cold urgent build can still exceed one frame.
2. Start a single one-millisecond deadline on the first eligible distant build each frame. Check after each generator yield and before starting another build. Time spent attaching an earlier actor counts. Limit starts or resumptions to four even if the device clock is coarse. A single step can exceed the deadline.
3. Keep at most one unfinished distant build. Resume it first when its ID appears again. If it leaves the set, close the iterator at the end of the frame. A session reset also closes it. This bounds scratch memory. A new, expensive costume can delay others. See [rig construction](rig-construction.md).

For example, if six warm arrivals cost 0.1 ms each in the test clock, four appear in the first frame and two can follow in the second. If the first consumes the entire millisecond, no second background job starts. Urgent work bypasses either limit. The [example](../../tests/crowd-steps.js) and [boundary tests](../../tests/tablet-actors.test.js) check both outcomes. Existing rigs keep their full animation clock, including those [hidden behind the camera](actor-visibility.md).

## One pose, one write

A bone is a scene object. Changing its quaternion causes Three to update its three Euler angles. Setting an Euler angle updates the quaternion in turn. Writing temporary results to a live bone therefore pays for rotations the player never sees.

The [relative rotation helper](../../src/render/motion/joint-rotation.js) computes the inverse parent rotation times the desired rotation in a scratch quaternion. Then it copies that answer to the joint. The [walking solver](../../src/render/motion/motion.js), [paws](../../src/render/motion/paw-stance.js) and [archer](../../src/render/actors/hunter.js) share this synchronous calculation. The [wrist](../../src/render/motion/choreography.js) finishes its absolute-space blend before returning to the arm's frame. The [casting hand](../../src/render/actors/casting-hand.js) writes all three angles at once. A subsequent fall, interruption or thaw can still blend the finished pose. Keep separate state for each actor across frames.

## Skinning

A skeleton supplies a matrix for each joint. Each vertex on our procedural suits blends at most three of those matrices. The [builder](../../src/render/actors/actors.js) leaves the fourth weight zero for compatibility with Three's four-slot attributes. The [actor material](../../src/render/actors/surface-detail.js) replaces the fourth matrix read with zero in the colour pass. This removes one of four lookups in the shader source. GPU time also depends on the driver, cache and fragment load. The shadow pass and other materials retain standard skinning.

Before accepting a four-influence asset, use the standard shader for that mesh or remove this specialization. Recheck the shader chunk when changing Three. Retain the third influence for garments. Check the [animation replay](../../tests/animation-profile.mjs), [camera comparison](../../tests/visibility-browser.mjs) and [measurements](../evidence/combat-0344.md). An incorrect attachment or delayed warning is grounds to restore the previous client bundle.
