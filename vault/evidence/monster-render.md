---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Monster visibility from level 1 through 100

This check addresses intermittent black specks and softness on a tablet and the possibility that reducing mobile detail also changed Ultra. [Display behavior](../requirements/DD-050-displays.md) governs graphics settings. [Field combat](../requirements/DD-073-field-combat.md) governs health and tactics. A level can change a creature’s combat stats while reusing its outfit.

## Coverage

Run `node --test tests/monster-render.test.js`. [The test](../../tests/monster-render.test.js) passes levels 1–100 through [the rank rule](../../src/core/almanac.js) for knight, wraith, archer and warden. It builds each result and checks that a new outfit appears at each rank transition. This covers 400 level and kind combinations. The first three kinds change at levels 3 and 6. Wardens remain bosses. This is a check of the levels the renderer accepts. Actual spawn ranges vary by location.

[The appearance list](../../tests/monster-render-cases.js) follows [the actor builder](../../src/render/actors/actors.js) and [expedition selectors](../../src/render/actors/expedition-cast.js). It covers 67 samples, including intentional reuse of rigs between encounters.

| Sample family | Count |
| --- | ---: |
| Three ordinary kinds at three ranks, three sailors, Mirror Hound and Frost Guard | 14 |
| Warden, three vault bosses, three timed hunts and three rift bosses | 10 |
| Six Abyss wardens | 6 |
| Two dungeons with three troops, a lord and two wing keepers each | 12 |
| Two caves with three troops and one guardian each | 8 |
| Vessa in Eirn and both boss rooms in each of the other eight regions | 17 |

## Geometry and animation

The checks cover valid triangle and joint indices, finite attributes, skin weights summing to one, consistent weapon sockets, independent detail levels and restoration of the previous index buffer after frame pressure clears. Movement, charge, release, hit, freeze and death samples use 16, 33 and 67 ms steps. Skeleton and weapon transforms must stay finite.

| Geometry | Sum of submitted skin triangles over all 67 samples |
| --- | ---: |
| Ultra | 2,400,806 |
| Mobile Low | 1,689,240 |
| Mobile Low under pressure | 684,804 |

The [detail policy](../../src/render/frame-budget.js) now honours **Full** when the [world view](../../src/render/view.js) builds monsters on mobile Low. The test asks for Full at quality 0.60 and checks that every sampled body uses the exact Ultra geometry. Ordinary adaptive play still reduces geometry. Enter the world after choosing Full to include already nearby creatures. A creature that was built with a simplified outfit can switch its index buffer while active, but the omitted geometry needs a fresh build. Full raises GPU work on a struggling device. The setting does not increase the resolution of the drawing buffer.

These totals add separate samples. A frame draws only nearby visible actors. Hadrun and the Mirror Hound currently retain their [four-legged rigs](../../src/render/actors/quadruped.js) at all settings, with 47,844 and 11,628 triangles respectively. Budget these explicitly when measuring a crowded encounter. The ordinary Warden body goes from 14,802 triangles on Ultra to 4,272 under mobile pressure. Vessa’s facial mesh includes 14 zero-length normals on collapsed patch ends. The attached triangles had zero area in the sampled bind poses.

## Inspect the pixels

Run `node tests/monster-render-browser.mjs` to create `test-results/monster-render.png`. Each label covers two renders. The left uses compact mobile geometry without multisampling and the right uses full geometry with antialiasing requested and the desktop reflection probe on devices with floating-point render targets. The [browser check](../../tests/monster-render-browser.mjs) draws the actual actor materials in isolation at 160 × 160 pixels with a fixed key light and hemisphere light. It takes an alert and attack sample of each. The random sequence resets before each tier. Geometry generation can still change animation phases. Compare shapes and material response alongside [the shaded Sanctuary sample](clarity.md).

In Chromium, the 268 rendered poses produced no empty bodies, WebGL errors or isolated black pixels in lit opaque areas. A suspect sample has all three channels at or below 3 of 255, with four immediate neighbours each above 24 in at least one channel. The sample and neighbours must have alpha of at least 250. This narrow check cannot detect larger dark patches, artifacts at transparent edges, foreground masking, weather, monitor scaling or device-specific driver problems.

For a physical check, compare an archer drawing a bow, a knight lifting a shield and a moving wraith. Repeat with a tree in front of them, then with the camera clear. Check both day and night. Compare Full against Automatic at the same camera distance and 3D resolution. Inspect the mage, the creature and the HUD separately. Report whether the specks move with the creature, stay on the screen or appear only as an obstacle crosses the camera.
