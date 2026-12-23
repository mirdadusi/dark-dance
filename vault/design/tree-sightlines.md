---
type: decision
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Forest sightlines

[DD-074](../requirements/DD-074-tree-sightlines.md) covers the trees in the Vale. The former shader removed a camera-facing ellipse from individual fragments. Wind and successive layers of needles emphasized the outline. In the new view the entire blocking fir or ash recedes together. Neighbours, the ground shadow and collision remain in place. The player retains control of zoom and pitch.

## Deciding which tree overlaps the mage

1. Draw an imaginary line segment from the lens to the mage's chest, 1.08 metres above the ground. A line extending beyond the player would remove distant trees.
2. Reject roots outside the segment's padded horizontal bounds. For each remaining tree approximate the trunk and crown with overlapping spheres, scaled with the tree. A taller fir has one additional tier. Find each centre's closest point on the segment by projecting onto its direction and clamping to the two endpoints.
3. For each sphere, coverage grows smoothly from zero at its radius to full opacity another 0.95 m outside it. Use the smallest coverage for the entire tree. A nearby boss can also reduce coverage, blended by the existing hunt distance. Wind bends branches without changing these anchors.
4. Store one normalized byte per instance. Bark and leaves have matching roots but can occupy different batch slots. Compute both from their actual instance transforms. During the transition both passes keep the same subset of screen pixels, so several layers of leaves cannot fill in the trunk. Fully hidden instances skip rasterization. No transparent sorting, extra render pass or new raycast is needed.

[Forest batches](../../src/render/world/wilds.js) can stay cached while the camera moves. Refresh [coverage](../../src/render/world/tree-sightlines.js) after any batch rebuild and on smaller changes of lens, mage or boss. Skip the upload if the bytes match. This deliberately simplifies individual branch positions. A broad tree can start fading before a twig touches the character. The granite boulders and ridges instanced by the same forest renderer share this byte across all three detail meshes. For them, clip the horizontal segment at the rock's summit and test its nearest distance to the root. Skip small stones. Separate room, facade and waterfall shaders still use their architectural cutaways.

## Checking it

Run [the two angles and granite check](../../tests/tree-steps.js) with `node --test --test-name-pattern=DD-074 tests/behaviour.test.js`. Run `node tests/trees-browser.mjs` to [render a Low fir](../../tests/trees-browser.mjs) with the actual materials. At 256 × 256, the obstructing trunk and needle buffers both read 0. The hidden, halfway and visible samples covered 0, 12,244 and 24,391 pixels in Chromium. The two original draws are retained.

In the Vale walk behind a fir, orbit slowly without walking and then look down through an ash. Repeat with a nearby boss. Inspect the edges for an oval, any floating branches and trees disappearing behind the target. Check [the new starting view](hero-detail.md) on touch hardware.
