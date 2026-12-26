---
type: decision
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Seeing the mage through ruins and along the river

The [DD-074](../requirements/DD-074-tree-sightlines.md) rule for [forest sightlines](tree-sightlines.md) extends to the ruins. A brazier that crosses the mage fades as one object. Its stone base, iron bowl, fire and glow recede together. A nearby brazier stays solid. Previously a screen-space noise threshold opened tiny holes in the metal. In daylight the fire showed through as isolated bright pixels. A darker background could also show through a lighter surface. This observation alone cannot identify every speck seen on the tablet.

## What fades

[Ruin assembly](../../src/render/realm.js) assigns connected pieces to a section before merging meshes by material. Use one section per brazier, arch, standalone pillar, wall segment or grave marker. Keep more than one bounding box for an arch so the camera can see through the opening. Leave stairs, road stones, rubble and floors solid. This is purely a camera effect. Collision, shadow casters and the warm light cast on the ground stay in place.

[Visibility](../../src/render/world/ruin-sightlines.js) checks a finite segment from the lens to the mage's chest against the boxes in world coordinates. It checks separation along the three world axes and along normals perpendicular to the segment and each axis. A section behind the camera or beyond the mage can therefore stay visible. Use the closest overlap among its boxes. Away from contact the section disappears when the gap is at most 8 cm. A smooth curve brings it back to full opacity at 70 cm. A box can cover empty space near a curved or tilted edge, so a section may start to fade slightly early.

At walking distance the [stone calculation](../../src/render/world/ruin-sightlines.js) measures the gap to the horizontal box. A blocking section keeps up to a 20% opacity floor and returns toward solid as the camera moves to the mage's side of it. Apply this to ruin sections, waystones and waterfall rocks. A deer passing through the same view keeps the ordinary fade. [Check both cases](../../tests/ruin-sightlines.test.js) when adjusting boxes.

## Cost and draw order

- The opaque batch has one additional byte per vertex. Only a change between fully solid and less than solid updates the affected range. The vertex shader clips the entire affected piece in the opaque pass.
- During a partial fade, draw just the affected index ranges with depth testing, front faces and no depth writes. They share the original vertices. In reduced detail use the stable compact index list because the mobile culler can reorder its working list. Fully hidden and fully visible pieces require no extra draw. Overlapping translucent pieces can still darken one another.
- The [fire shader](../../src/render/world/fire.js) defaults to full visibility. Only these braziers supply the section fade to the core and halo, reduce the number of sparks and hide the effect at zero. Other world fires retain their existing opacity.

## Waterfall banks, waystones and deer

The [waterfall banks](../../src/render/world/cascade.js) contain hundreds of separate pieces merged by material. Compute each piece's world-space bounds while tinting its vertices. Reject the entire bank material quickly when its bounds are clear. A single byte per vertex then controls visibility for each affected rock, strip of vegetation or piece of gilding. Keep the opaque geometry and shadows. For partially transparent pieces, collect their consecutive vertex numbers into a shared index buffer per material. Rebuild that list only when membership changes. Each affected material costs at most one additional draw, even when several slabs overlap. Only the changing opacity ranges need uploading between those transitions. Water, mist, spray and the cave entrance remain independent.

For [waystones](../../src/render/world/waystones.js), use one box around the pylon, prongs and crystal. Keep the travel seal on the ground legible. [Deer](../../src/render/world/fauna.js) use a box that follows heading and body scale so the camera never needs to scan the skeleton. Both use a private blended material only when needed. The original shared material stays opaque for neighbouring objects. The mesh keeps its geometry, textures and animation, with no second draw. A completely obscuring waystone or deer stops casting its model shadow while hidden. The deer's contact shadow stays on the terrain.

## How to verify

Run `node --test tests/ruin-sightlines.test.js` for [opening, overflight and draw-range checks](../../tests/ruin-sightlines.test.js). Run `ULTRA_CAPTURE=ruin node tests/ultra-clarity-browser.mjs` for the [fixed Sanctuary view](../../tests/ultra-clarity-browser.mjs). In the 1920 × 1080 daylight view the right rim had 50 isolated bright pixels on desktop and 23 on touch at `b0ecf32`. The repaired view had zero in both. Draw counts remained 161 and 159 respectively in that run.

Orbit the mage toward the right brazier, then return to the start. In a Chromium check at world time 35, yaw 0 kept it solid, −0.70 radians yielded about 34% visibility, −0.80 hid it and −1.35 restored it. Partial coverage added two draws, 64 stone and 256 iron triangles at full detail or 40 and 208 at reduced detail. Both endpoints added zero. These browser checks cover rendering and submission cost. They do not measure frame times on a physical Redmi.

Run `node --test tests/world-cover.test.js` for [both banks, the waystone and the moving deer](../../tests/world-cover.test.js). To reproduce the waterfall spot check, use the compact browser settings at 731 × 439, place the mage at (28, −150) at world time 35 and turn toward the northern cave exit. Count pixels where all four horizontal and vertical neighbours are more than 35 brightness units lighter, on a 0–255 scale. This also counts tiny details in the scene, so compare matching camera poses.

| Yaw in radians | Previous screen pattern | Whole pieces |
| --- | ---: | ---: |
| 2.40 | 21,050 | 70 |
| 2.82 | 11,978 | 99 |

This Chromium comparison substituted the three previous renderers from `b0ecf32` into the same working tree as a control. Across 14 camera poses each at the waterfall, a pylon and a deer trail, the sampled frames showed no extra texture uploads or WebGL errors. The bank added at most two draws and 532 triangles. Waystones and deer added no draws.
