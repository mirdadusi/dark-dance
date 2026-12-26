---
type: decision
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Forest sightlines

[DD-074](../requirements/DD-074-tree-sightlines.md) covers the trees in the Vale. The former shader removed a camera-facing ellipse from individual fragments. Wind and successive layers of needles emphasized the outline. A blocking fir or ash recedes as a whole until the mage reaches its trunk. Neighbours, the ground shadow and collision remain in place. The player retains control of zoom and pitch.

## Deciding which tree overlaps the mage

1. Draw an imaginary line segment from the lens to the mage's chest, 1.08 metres above the ground. A line extending beyond the player would remove distant trees.
2. Reject roots outside the segment's padded horizontal bounds. For each remaining tree approximate the trunk and crown with overlapping spheres, scaled with the tree. A taller fir has one additional tier. Find each centre's closest point on the segment by projecting onto its direction and clamping to the two endpoints.
3. For each sphere, coverage grows smoothly from zero at its radius to full opacity another 0.95 m outside it. Use the smallest coverage for the entire tree. A nearby boss can also reduce coverage, blended by the existing hunt distance. Wind bends branches without changing these anchors.
4. Use one byte per instance for the solid pass. Set it to zero for both hidden and partially visible objects so the vertex shader can skip rasterization. Keep their original shadow casters. During a transition, copy only the affected transforms to a reusable transparent batch, with a second byte for the actual opacity. The two draws reuse the same vertex and index buffers, including when a granite mesh changes detail. The second draw is inactive as soon as the last transition ends.
5. Apply the leaf texture's cutout first. Reduce the opacity of each overlapping leaf layer so that two layers together approximate the chosen opacity. Keep depth testing on and depth writes off in the blended batch. This avoids the pattern of opaque dots made by discarding a percentage of fragments. Transparent instances within one batch share a draw, so dense overlapping leaves can still look darker.

[Forest batches](../../src/render/world/wilds.js) can stay cached while the camera moves. Refresh [coverage](../../src/render/world/tree-sightlines.js) after any batch rebuild and on smaller changes of lens, mage or boss. Skip the solid opacity upload when its bytes match. Limit the transition upload to its active prefix. This deliberately simplifies individual branch positions. A broad tree can start fading before a twig touches the character. The granite boulders and ridges instanced by the same forest renderer share this byte across all three detail meshes. For them, clip the horizontal segment at the rock's summit and test its nearest distance to the root. Skip small stones. See [stone and fire](ruin-sightlines.md) for freestanding ruins, waystones and waterfall rocks.

## Walking into a solid object

In 0.35.0 the closest point on the segment could be the mage's chest itself. Even a tree beyond the mage could vanish when a player walked into it. The walking grid correctly stopped the mage. Changing the grid would let players walk through trunks.

Use the same [trunk and rock radii](../../src/world/grove.js) as the walking grid. Measure the horizontal gap from the mage's centre to the obstacle edge. At contact the gap is about 30 cm. [Contact weight](../../src/render/world/contact.js) stays full through 42 cm and eases to zero by 94 cm. Use the dot product of the lens and obstacle directions to restore an object on the far side of the mage. A sloping view changes this weight continuously. Close needles can still recede around the head while the high crown remains visible.

A blocking trunk or boulder retains at least 16% opacity at contact even when a boss shares the sightline. The blended material brings the actual bark or stone close to opaque near the ground. Measure height from the boots in both world and camera coordinates. Take the smaller height so the top of a rock below the boots on screen remains visible from above. Ease the extra opacity away from 28 cm to 1.02 m in height and from 2.4 to 3.9 m in horizontal distance. Use the same materials, UVs and shadows at both quality settings. This adds work to the translucent pass only.

## Approaching a wall in landscape view

The [view](../../src/render/view.js) owns one [rig](../../src/render/camera.js) and one [lens clearance index](../../src/render/lens-clearance.js). Each frame, follow the displayed position of the local mage, apply requested zoom and pitch, then test two paths from the mage to the proposed lens. One ends over the shoulder and the other on the centre line. The rig eases towards the centre when the shoulder is obstructed. It shortens the boom when both paths are obstructed. After a travel cut it takes the new result immediately. Terrain and water can still lift the lens. [Wall rendering](#passing-a-house) follows this calculation and can reveal the mage even when the 4.35 m minimum distance places the lens inside a wall.

In 0.36.0 the outer probe extended 48 cm around both ends. Walking stops about 30 cm from a wall. Even with the camera looking toward the wall from an empty street, that probe could report a collision at its starting point. At normal zoom a clear 7.65 m boom settled at 5.63 m on 14 market facades in Rookhaven and Alderwick. The wall also moved the camera sideways. This was separate from [browser magnification](play-viewport.md).

In 0.37.0 both probes start at zero width at the mage. Let `t` run from zero to one along the proposed path. Each probe widens with distance, reaching its full margin of 16 or 48 cm only at the lens. With a wall centre `u` metres from the mage along X, half-width `w`, and camera displacement `dx`, the interval inside the wall satisfies `abs(u - dx * t) <= w + margin * t`. Intersect that interval with the one for Z and discard crossings above the roof. Weight the first inner and outer intersections by 80% and 20%. A miss contributes one. Use the smallest result over all candidates. Looking back across the same building still shortens the boom. A camera correction never changes the chosen zoom, walking radius, input, server position or save.

### Keeping the probe local

Build a static grid from the same registered city and expedition footprints when creating a view. Keep the existing exclusion for narrow posts and rails. Each retained box goes into every 16 m cell touched by its bounds plus the outer margin. Floor division also covers negative coordinates. Even at the 10.8 m boom limit, the path including its lateral offset spans at most four cells per probe. Repeating an intersection across a cell seam leaves the minimum unchanged. A query needs no new list or visited set. The grid belongs to the view and stays fixed as the player travels. A new movable or destructible building would need an explicit index update or a separate set of dynamic obstacles.

On 26 December 2026 the full map contained 1,068 retained boxes in 1,192 cells, with 2,189 shared references and at most ten entries per cell. The previous loop scanned all 1,068 for each path. On the local M2 Pro, the median for 30,000 queries fell from 83.25 to 4.47 ms. This isolates lens queries and excludes view construction, rendering and the GPU. It does not measure phone frame rates.

To repeat the timing on Node 26.15.1, create the default index once per build. Precompute 1,000 queries numbered from zero. Cycle through villages then castles using the index modulo the number of sites. With `a = index * Math.PI / 128`, use arguments `site.x + 9*sin(3*a), site.z + 8*cos(2*a), -7.65*sin(a), 7.65*cos(a), 2.1*sin(2*a)`. Time 30 passes over this array, consuming each returned fraction. Warm up once, then take the median of five trials. Compare against 0.36.0 on the same machine.

The [walking example](../../tests/contact-steps.js) checks a northern Rookhaven facade at three zoom levels in portrait and landscape. The first failing frame at 0.8× returned 5.72 m instead of 6.12 m. The revised path held distance and offset through all six approaches. The [camera tests](../../tests/camera.test.js) compare 1,024 deterministic sweeps against clipping every plane of 32 boxes, including parallel edges and seam crossings. All 18 [contact views](../../tests/contact-browser.mjs) retained the earlier measured pixel counts in Chromium. A physical phone or tablet check is still open.

## Passing a house

[The masonry builder](../../src/render/world/masonry.js) gives each footprint its own number. A single stone batch can span an entire street. Project the eye-to-chest line onto the ground, clipping it at roof height. Measure the gap to each rectangular footprint along the ground axes and perpendicular to the line. Away from contact an obstructing plot is hidden out to 4 cm. Its opacity rises smoothly to solid at 29 cm. The facade, roof and overhangs change together. [Lamps and flames](../../src/render/world/architecture.js) follow that plot.

For each material with footprints, a normally hidden child shares the live geometry and reduced index ranges. While any associated plot is partly visible, a single transparent double-sided draw for that batch selects just the transitioning plots in the vertex shader. This revisits the batch’s vertices while crossing a corner. It avoids resubmitting textures and duplicating geometry, and keeps the ordinary depth and shadow pass for neighbours. The wall in a room without a plot uses a solid section at the midpoint of the old cutaway, keeping floor inlays intact. At contact a plotted facade keeps a 9% minimum opacity and the same textured base as the rock. Rendering both faces in one pass keeps the inside surface visible if the camera enters the wall. Unplotted cutaways keep a low 35 cm lip. On steep camera moves a roof can switch at that threshold.

The [rendered wall check](../../tests/trees-browser.mjs) samples five camera positions outside and three inside. Before this change the worst partial facade had 3,815 one-pixel holes and the interior had 1,138. Both peaked at zero after the change. The halfway view had 25,630 translucent pixels. The isolated wall needed two draws during a partial crossing, one otherwise. No interior angle needed an extra draw.

## Checking it

[Walk into each obstacle](../../tests/contact-route.js) using the [solo, network and prediction checks](../../tests/contact-steps.js). Run `VELTHRAIN_CONTACT_CAPTURE=1 node tests/contact-browser.mjs` to capture all eighteen views under `test-results/`. The [browser check](../../tests/contact-browser.mjs) measures rendered alpha separately from the whole scene. A nonzero material opacity alone can still leave the rock unrecognizable. See [measurements](../evidence/reliability-0360.md).

Run [the two angles and granite check](../../tests/tree-steps.js) with `node --test --test-name-pattern=DD-074 tests/behaviour.test.js`. Run `node tests/trees-browser.mjs` to [render a Low fir](../../tests/trees-browser.mjs) with the actual materials. At 256 × 256, the obstructing trunk and needle buffers both read 0. The previous halfway sample left 2,589 one-pixel holes surrounded on four sides by visible pixels. The blended version produced 97, matching the fully solid tree. It covered 24,392 pixels, including 24,386 with fractional alpha. There were four draws at halfway and two at either endpoint. See the [Sanctuary comparison](../evidence/clarity.md) for whole-scene checks.

In the Vale walk behind a fir, orbit slowly without walking and then look down through an ash. Repeat with a nearby boss. Inspect the edges for an oval, any floating branches and trees disappearing behind the target. Check [the new starting view](hero-detail.md) on touch hardware.
