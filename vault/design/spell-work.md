---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Spell effects during a burst of confirmed events

[DD-070](../requirements/DD-070-responsiveness.md) keeps the local gesture separate from confirmed effects. The [view](../../src/render/view.js) receives a signature, damage or projectile from the simulation. A rejected gesture creates no area effect, cooldown change or hit on the client. Keep all timings, sampled terrain, tier-specific counts and material colours.

## Acceptance

* Winter Crown keeps all 24 crystals on their individual terrain samples for 1.78 seconds. Raise them together in one instanced draw. Preserve the full-height bounds even when the first frame shows a flat base.
* The time signature keeps its ring, all 24 hands, orientation and three-second fade. The hands may share one draw, including when a second mage casts at the same time.
* Storm lightning keeps the exact position, tangent, width, delay and index data for each quality tier. Building a strike should avoid creating a separate temporary vector for each branch point. A second strike cannot overwrite the first.
* Sprays retain the original particle count, opacity, gravity and lifetime. Keep separate storage for concurrent effects, and release private instance data and materials when the effect expires or the player disconnects.

See the [executable steps](../../tests/spell-work-steps.js) and [boundary checks](../../tests/spell-work.test.js).

## What gets batched

Several mages can cast within one frame. Cutting crystal counts would weaken the outline of each circle, especially on Low. A pool of individual objects would still require traversal and a material per piece. Keep the 24 pieces on every tier and pay for a small matrix buffer per cast. A full update of a rising crown writes 1,536 bytes to the instance buffer. The clock hands need that upload just once.

In [ritual-fx.js](../../src/render/spells/ritual-fx.js) a cast gets one instance matrix per spike or clock hand. Matrices place a shared shape relative to the centre of that specific cast. The spike positions still sample the ground individually at a height of 0.45. Only the local Y axis of each tilted spike grows and shrinks. Keep the full-size bounding sphere from construction so that raising a spike near a screen edge cannot make it disappear. The clock rotates as a group and its hands never need a second matrix upload.

Both sets use the [crystal material](../../src/render/spells/crystal.js) and write no depth. Clock hands use white vertex colours and additive blending. Ice uses translucent facets as described below. Each batch has one sort depth. Check intersections with other transparent surfaces such as fog and water when changing the material or camera. Keep the ring separate because it uses another shape. Cosmetic scatter can differ between casts because creating fewer Three objects also consumes fewer random numbers for object IDs.

[Storm and stream geometry](../../src/render/spells/sorcery.js) uses two vertices per point and two triangles per segment. A storm keeps three or six trunks and the same number of branches per trunk. Each trunk has 65 points and each branch 17. Fill the midpoints from long to short spans so the same random inputs give the same paths. The two temporary paths can be reused only because writing an entire strand is synchronous. Every active strike keeps its own final buffers. [Particle sprays](../../src/render/spells/spray.js) keep velocities together in one array of doubles and upload positions in a separate array of floats.

On expiry or view reset, the view removes the object, disposes each material and releases the instance buffers. Only privately owned lightning and spray geometries are retired here. The next cast can reuse the crystal, hand, ring and stream shapes. This work changes no hit detection, cooldowns or save data.

## Reading the mage through Winter Crown · 0.34.5

On a bright bank, the old additive shards clipped to white where they overlapped. A light already reflected in the water could wash out a robe, stone edge or another mage. In the previous build a shard began at 87% opacity and still added 7% at the end of its life. The new [crown](../../src/render/spells/ritual-fx.js) uses normal alpha blending, with opacity `0.38 × (1 − elapsed / 1.78)`. Two layers at their most opaque retain 0.62 × 0.62, or 38.44%, of the underlying colour before other effects. Many overlapping layers, bloom and the shared luminous spray can still obscure detail.

Give the upper faces four different brightness values using their local normals and vertex heights. Darker bases and brighter tips describe the faceted silhouette against water. Each RGB channel receives the same multiplier, so the school tint remains cyan. These values live on the shared template. No added lights, textures, shader variants or draws are required. The time dial, shared glyph, pulse and spray keep their original blend rules.

The [tests](../../tests/spell-work.test.js) initially reported additive blending and a single white value for all four upper tips. They check blending, tip contrast and 24 poses at 15, 30, 60 and 120 Hz. On 25 December 2026 the [CPU replay](../../tests/spell-profile.mjs) retained 24 meshes and 5,120 triangles for 16 simultaneous signatures in both 0.34.4 and 0.34.5. Median replay time on the M2 Pro was 0.311 ms and 0.310 ms respectively, within run variation. For visual comparison, use [combat capture](../guide/frame-time.md#check-combat-and-crowd-animation) with starter equipment and fixed spike radii. Compare the cast 0.20 seconds after confirmation at Sanctuary and again near Veilfall at (24, −146). Check the mage, visible ground, clipped highlights and expiry on both Low and Ultra.

## Reproduce the 0.34.4 comparison

Run `node --test tests/spell-work.test.js` for the pose, bounds, independence and retirement checks. Run `node tests/spell-profile.mjs /path/to/0.34.3` with Three installed in both checkouts. The [replay](../../tests/spell-profile.mjs) starts one Node process per version. It measures 31 samples after five warmups. The signature sample constructs eight ice and eight time effects, updates their poses and world transforms for 60 frames and retires them. It omits the common pulse and spray. The storm sample constructs and releases 16 high-detail strikes.

| Local Node 26.15.1 sample | 0.34.3 median / p95 | 0.34.4 median / p95 |
| --- | --- | --- |
| 16 signatures across 60 updates | 2.275 / 9.426 ms | 0.332 / 0.497 ms |
| 16 high-detail strikes | 2.469 / 2.689 ms | 0.872 / 1.603 ms |

The 16 signatures went from 392 to 24 meshes and from 200 to 16 animation callbacks while retaining 5,120 triangles. The replay matched the shader source, index and vertex bytes for a stream and 16 seeded strikes at each detail setting. In the boundary tests, two strikes at each setting went from 2,578 vector clones to four, one for each mesh's up direction.

These local timings cover each entire CPU sample. They exclude GPU submission, shader compilation, network delays and device frame pacing. See the [combat checks](../evidence/combat-0344.md) for browser coverage and remaining hardware checks.
