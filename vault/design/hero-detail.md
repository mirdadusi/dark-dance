---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Keeping the mage recognizable on mobile Low

[DD-071](../requirements/DD-071-hero-detail.md) covers the player in the world. The wardrobe, character selection, combat rules and saved appearances use the same data as before.

## Starting distance

The drawing buffer is the grid of pixels the GPU shades before the browser scales the result to the display. For example, a 1097 × 659 viewport rendered at 60% gives 658 × 395. In the original overhead view a standing mage occupied only about 46 of those 395 vertical pixels.

[The view](../../src/render/view.js) reads [initial zoom](../../src/render/frame-budget.js) once. A mobile client starting below quality 1 uses 0.73. Other clients keep 0.96. Pinching still covers 0.52–1.24. A closer camera sacrifices some peripheral scenery, so pinch to pull back for larger fights. The frame controller can lower detail during combat without undoing that choice. [The camera rig](../../src/render/camera.js) still handles walls, stairs and the shoulder offset.

## What survives a detail change

The school crest moves with the fabric. The original compact mesh sampled only ten cells across nearly nine pleats. The cloth could cut through a line of trim, leaving a row of flashing dots. [The compact index](../../src/render/actors/patch-index.js) now retains the open 26 × 10 mobile cloth grid. Its 297 vertices share the original skin weights, normals and pattern coordinates. The [mobile outfit](../../src/render/actors/actors.js) uses broader edges in place of tiny shoulder studs and scallops. Armor rank, school seal and legendary piping still follow the moving cape.

Nearby mages share this outfit. Distant companions keep their separate silhouette. Choosing Full before entry builds the detailed outfit. Changes during play switch between index buffers on the current outfit, so rebuilding the base suit can wait until the next load.

The [surface shader](../../src/render/actors/surface-detail.js) adds a soft reflection on the camera side of the local mage on mobile Low. The effect scales with how much of the model fits in one pixel. Metal highlights broaden as the detail shrinks. The shader reuses the existing footprint calculation. A separate material cache entry enables the effect without changing a companion or portrait using the same school colors. It adds one scalar uniform and no texture, scene light or render pass.

## Measurements and checks

| Repeatable check | Earlier | Current |
| --- | ---: | ---: |
| Height of a 2.1 m reference on level ground, overhead | 45.6 px | 61.2 px |
| Same reference in landscape | 108.5 px | 142.7 px |
| Compact starter mage, body and head | 18,276 triangles | 18,096 triangles |
| Distinct vertices referenced by those indices | 14,797 | 14,469 |

Run `node --test --test-name-pattern=DD-071 tests/behaviour.test.js` for the [camera projections and cape budget](../../tests/hero-detail-steps.js). Run `node --test tests/actor-pressure.test.js tests/camera.test.js tests/menu-budget.test.js` for material reuse, clothing changes, camera clearance and portrait limits.

For a visual check, enter the Sanctuary in solo with a starter mage, automatic character detail and minimal weather. Compare the crest and staff against the same paving in both views. Turn toward the camera, walk and cast. Zoom out and check the spell controls again. A Chromium touch preview at 1097 × 659 with a 658 × 395 drawing buffer verified the idle framing, face and crest. A physical tablet still needs a moving comparison under adaptive load. Triangle counts alone cannot predict frame rate.
