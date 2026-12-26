---
type: note
project: '[[vault/projects/velthrain]]'
status: active
area: World
---

# Building a landscape you can walk through

Stand on the [first suspension bridge](../../previews/dhoram-bridge.jpg). The boards support your feet, the roofs shelter the sides, and lightning can strike the middle. These three things come from different parts of Velthrain. Follow this bridge from a few numbers in a file to a lit scene, then add a small landmark of your own.

In **Vaultbench → Projects → Velthrain**, open [DD-025](../requirements/DD-025-dhoram.md) and follow its implementation and verification links. Keep the [source map](source-map.md) available while exploring. All commands below run in the directory containing the game's `package.json`.

## Start with a map

Imagine looking straight down at squared paper. One square spans one metre. Moving east increases X. Moving north decreases Z. In the 3D view, Y measures height above a common reference plane. A player's ground position only needs X and Z because the game can look up Y. This is a **height field**, a function assigning one floor height to each point.

Try a short walk north at X = −59 from Z = −90 to −106. At world second 103 the first point gets rain, the last gets snow and the middle gets both. Move the character back to the middle. It looks the same even if you approached from the opposite direction. Read [how the renderer weights both fronts](../design/moving-sky.md#the-northern-snow-line) before adding another effect. Reading only the label makes the scene jump at the boundary.

The world can have rooms on top of one another in the story. The simulation gives each room a separate horizontal range. Walking through a portal changes the player's world coordinates. That lets the floor of a dungeon and the road over it use the same height lookup without ambiguity.

| Place | Origin X in metres | What to look for |
| --- | ---: | --- |
| [Karstwatch](../../previews/dhoram-karstwatch.jpg) and [Garn Hold](../../previews/dhoram-garn.jpg) | 5200 | Paving, ramps, exposed crossings and covered walks |
| [The Hanging Choir](../../previews/dhoram-choir.jpg) | 5500 | Organ pipes, suspended bells and a safe western strip |
| [Black Crucible](../../previews/dhoram-crucible.jpg) | 5700 | Three danger strips, paired mechanisms and moving slag |

The [plan](../../src/expeditions/dhoram/dhoram-plan.js) uses local X offsets when declaring stations and exports their world positions. Sada's prism is five metres east of the road at Z = 276. Its world position is (5205, 1, 276). The visible city lives in a Three.js **group**, a parent object that moves its children together. That group's X is already 5200. The artist places the prism at X = 5 inside the group. Adding 5200 twice would put it far beyond the camera.

### Try a floor sample before opening a browser

```sh
node --input-type=module - <<'JS'
import { DHORAM, exposed, stormAt } from './src/expeditions/dhoram/dhoram-plan.js'
import { height, walkable } from './src/world/land.js'

const { index, z, remaining } = stormAt(71)
console.log({ index, z, remaining })
console.table([0, 4.99, 5, 6.75, 9].map(offset => {
  const x = DHORAM + offset
  return { offset, x, y: height(x, z), free: walkable(x, z), danger: exposed({x, z}, index) }
}))
JS
```

With one second left before the first strike, all five samples return Y = 6. The centre and 4.99 m east are exposed. At 5 m the danger ends. At 6.75 m you can walk under cover. At 9 m you are outside the playable deck. **Height, permission to stand somewhere and danger are independent questions.** A safe-looking shortcut can still be impassable.

## Turn the map into a model

A **mesh** combines a shape with a material that describes how its surface looks. A camera projects the mesh onto the screen. The graphics processor draws its triangles, applies textures and lighting, and usually keeps the nearest visible surface at each pixel. This explains why two surfaces occupying exactly the same plane can flicker. Tiny rounding differences change which one wins the depth comparison.

### Shape the road

Open [dhoram-terrain.js](../../src/expeditions/dhoram/dhoram-terrain.js). The function `grade(z)` joins level platforms using smooth ramps. For a ramp between `lo` and `hi`, calculate `t = (z - lo) / (hi - lo)`, clamp it to the interval from 0 to 1, then calculate `t² × (3 - 2t)`. The result starts and ends with zero slope. At the midpoint it is 0.5. A five-metre climb is halfway up after half the horizontal distance.

The function `ridge(u, z)` adds hills only where the verge and the rough stretch overlap. The multiplier for the verge stays zero within nine metres of the centre. This keeps the footpath and bridge seats level. The [obstacle plan](../../src/expeditions/dhoram/dhoram-obstacles.js) uses the same ramp formula to widen the road gradually as it leaves a bridge.

### Build triangles

In [dhoram-gorge.js](../../src/expeditions/dhoram/dhoram-gorge.js), `shelfGeometry(from, to)` walks along Z at one-metre intervals. At each row it samples 73 points across 72 intervals of paving. Three extra points on each edge turn the ground down into a cliff. Each row has 79 **vertices**, the corner points of the triangles. Ground stops eighteen metres on either side of each bridge centre. [The bridge builder](../../src/expeditions/dhoram/dhoram-bridges.js) fills that opening with a deck.

Consider one cell on flat ground as viewed from above.

```text
             +X →
   A (0,0,0) ───── D (1,0,0)
      │  ╲            │
  +Z  │      ╲        │
   ↓  │          ╲    │
   B (0,0,1) ───── C (1,0,1)
```

The two triangles use corners A B C and A C D. If C has index `a`, then B is `a - 1`, D is `a - 79` and A is `a - 80`. Reusing corner indices lets adjacent triangles share data. The order of the corners is called **winding**. For A B C, the cross product of the vectors AB and AC is (0, 1, 0), pointing upwards. Swap B and C and it points downwards. A single-sided material can disappear from above when the order is wrong.

A Three.js `BufferGeometry` stores compact numeric arrays. Entry 42 of every vertex attribute belongs to the same corner.

| Attribute | Numbers per vertex | Meaning |
| --- | ---: | --- |
| `position` | 3 | X, Y, Z in the mesh's own coordinates |
| `normal` | 3 | The direction the surface faces for lighting |
| `uv` | 2 | Horizontal and vertical position within a texture |
| `color` | 3 | Red, green and blue multipliers, used here to darken the cliff |

`computeVertexNormals()` blends the directions contributed by triangles sharing a vertex. The road uses shared corners for a smooth change of slope. The basalt columns in `flutes()` keep separate vertices on adjoining faces so each face catches light differently. A seeded number sequence varies column height and lean. Identical seeds reproduce the same skyline after a reload.

## Build a city from reusable shapes

Start in [dhoram-art.js](../../src/expeditions/dhoram/dhoram-art.js). This module gives [expeditionArt](../../src/expeditions/expedition-art.js) the coordinates, residents, markers and builders for one expedition. On first entry it builds only the active area. Subsequent visits reuse it. Hidden groups keep their memory. Only the current area receives animation updates.

Each call to `piece(draw, x, z)` gives the drawing function a builder from [masonry.js](../../src/render/world/masonry.js). It collects primitives by material and merges them into buffers. Hundreds of window frames in one piece can share one metal draw call. A **draw call** asks the graphics processor to render a batch with a given set of settings.

| Builder | How to think about it |
| --- | --- |
| `box(type, color, x, y, z, w, h, d)` | A block centred at the position. A two-metre post standing on the floor needs its centre one metre above the floor. |
| `drum(type, color, x, y, z, top, bottom, h, n)` | A cylinder with two end radii and n sides. Give the top a smaller radius to taper it. |
| `beam(type, color, x, y, z, X, Y, Z, width)` | A block rotated to run between two endpoints. The builder computes its midpoint, length and orientation. |
| `footprint(x, z, width, depth)` | Attach the next pieces to one building for camera fading. Call `footprint()` to end that building. |

[City blocks](../../src/expeditions/dhoram/dhoram-cities.js) read the same lot dimensions as collision and the local map. A frontage transforms coordinates on a wall into coordinates in the city, so one window pattern can face any street. The [works module](../../src/expeditions/dhoram/dhoram-works.js) stacks tapered drums to make a bell. Every pair of neighbouring profile samples specifies a vertical interval and the radius at each end.

**Plan the pivot before merging moving parts.** Build a swinging bell around its hanging point at local (0, 0, 0). Put its group at the actual beam, then change the group's rotation about Z. Geometry below the pivot travels in an arc. If the builder bakes the beam position into every vertex first, the bell will orbit the room's origin. The [hall builders](../../src/expeditions/dhoram/dhoram-halls.js) give independent groups to the two playable bells and the foundry gears.

A suspended cable uses a different approximation. Interpolate between endpoints A and B at fraction `t`, then lower Y by `4 × sag × t × (1 - t)`. Both ends stay attached. At the midpoint the full sag applies. The game samples the curve into short beams once. The result is a static model with the appearance of a hanging cable. It has no simulated tension or load response.

## Give the model a surface

An image wrapped over a model is a **texture**. In the simplest case UV (0, 0) picks one corner of the image and (1, 1) picks the opposite corner. Repeating the image lets a large field use one small file. On flat paving the gorge multiplies local metres by 0.17, so one image spans about 5.88 m. Doubling that factor halves the apparent size of each stone.

The [surface loader](../../src/render/realm.js) caches textures and sets their colour spaces. Calling `surface('rock_wall_08')` loads a colour image tagged sRGB. Calling `surface('rock_wall_08', true)` loads the OpenGL normal map. Those red, green and blue values encode directions. Applying an sRGB correction to that data would tilt the normals and distort lighting. The shader decodes the stored range of 0 to 1 into −1 to 1 with `2 * sample - 1`.

The material uses **physically based rendering**, a model for how light reflects off a surface. A few settings account for much of the difference between paving and polished brass.

- **Roughness** spreads reflections. A dry stone can have a wide dull highlight. A smooth wet stone gives a tighter, brighter highlight.
- **Metalness** changes the balance between body colour and reflection. A metal needs something to reflect. Check the environment lighting if a brass fitting looks black.
- **Normal maps** change how light hits a pixel. Use actual geometry for an outline such as the lip of a bell or the teeth on a gear.
- **Emission** keeps hot glass bright in shadow. To light the cobbles beneath it, supply a nearby lamp as well.

The gorge blends cobblestone with rock using the same weight for colour and normals. A [small repeating noise texture](../../src/render/patina.js) varies that weight and the amount of wetness. At full wetness roughness changes from 0.79 to 0.23. The underlying shape and the player's traction stay the same. When adding an external texture, check its licence and update [third-party notices](../../THIRD_PARTY_NOTICES.md).

### Follow the light

In [view.js](../../src/render/view.js), a perspective camera makes distant objects appear smaller. Its near and far planes set the visible depth range. Fog starts 20 m from the camera on Dhoram's surface and reaches its full colour at 160 m. The 205 m far plane leaves space to fade distant towers before they vanish. The dungeon setting shortens the fog range to 12–80 m.

[Weather](../../src/render/weather.js) reads the [sky cycle](../../src/render/sky-cycle.js). The sun or moon direction determines where to place the main light relative to its target. When a cloud crosses the source, only the direct part of the light needs to fade sharply. [Trace one cloud](../design/moving-sky.md) to see how this works. The hemisphere light blends illumination from above with a ground colour from below. In the gorge that lower colour picks up amber from the ravine. An environment texture contributes reflections. At the end, tone mapping compresses a broad range of light intensities into the range the display can show. Check a surface under daylight, thunder and dungeon lighting before changing its base colour.

## Decide what moves and what hurts

A **shader** is a program running on the graphics processor. Its vertex stage handles individual corners. Its fragment stage computes the appearance of a sample on a triangle. A **uniform** supplies a value shared across a draw call, such as world time. An **attribute** can supply a different value at every vertex.

The [molten channels](../../src/expeditions/dhoram/dhoram-slag.js) use flat sheets. Each corner has a flow rate. The shader subtracts time multiplied by rate from one texture coordinate and samples the noise at several scales. Fast falls get long streaks. Slow pools show broad cooled plates. The position buffers stay in place, so a frame only needs a new clock value. This is a visual approximation of flow. The [encounter rules](../../src/expeditions/dhoram/dhoram-encounters.js) decide whether a mage takes damage from an eruption.

| Signal | Owner | Display |
| --- | --- | --- |
| Approaching strike | `stormAt(world.time)` in the plan | Swaying brass markers and diagonal warning stripes for two seconds |
| Strike instant | [Dhoram rules](../../src/expeditions/dhoram/dhoram.js) and [climate](../../src/world/climate.js) | Lightning and a brief increase in illumination |
| Missed dungeon cue | [Timed encounter](../../src/expeditions/timed-ward.js) | Floor strips aligned to the danger region |
| Current instrument | `dhoramAction(world, player, index)` | A gold ring and waypoint when the action is available |

The bridge cycle lasts 96 simulation seconds. Strikes arrive at seconds 72, 80 and 88 at Z = 170, 0 and −240 respectively. Recovering a frame after a pause should immediately show the current phase. Using elapsed render frames to decide hits would let two players see different outcomes. Keep decorative motion local when a difference between devices is harmless. See the [cooperative fight guide](encounters.md) for what happens when two players operate the bells.

## Separate movement, collision and camera visibility

A building has three representations. The detailed mesh is for drawing. A simple footprint blocks movement. A visibility test decides how much the building should fade when it comes between the player and camera. Each one needs the same location and scale.

1. [Land](../../src/world/land.js) looks up nearby obstacles in a grid. For a rectangle, clamp the player's X and Z to the rectangle to find its closest point. Compare squared distance to the square of the obstacle's rounding radius plus the player's 0.3 m radius. Squared distances avoid a square root on every check.
2. [Lens clearance](../../src/render/lens-clearance.js) tests the desired camera path against enlarged building rectangles. The test finds when the path enters and leaves each axis interval. If the intervals overlap, there is an obstruction. The camera can shorten its distance or reduce the shoulder offset. Small lamp posts are ignored here to keep the view steady on a street.
3. [The camera rig](../../src/render/camera.js) samples ground between the mage and lens, then lifts the eye if a slope gets in the way. Looking up changes the direction of view separately from the height of the eye.
4. The masonry material blends the obstructing house, shutters and roof together. A [textured base](../../src/render/world/contact.js) remains visible at walking distance. The collision grid still blocks the wall. Thin posts use a local cutaway around the mage.

To check an obstacle, walk into it and hold forward. Orbit from behind the mage to behind the obstacle, pitch down and then walk away. The mage's boots should stop at a visible surface. Check both detail settings with `node tests/contact-browser.mjs` and inspect the [walking route](../../tests/contact-route.js) when adding new shapes. Keep [sightline tests](../design/tree-sightlines.md) separate from [movement](../../src/world/land.js) so an invisible obstacle cannot pass simply because the collision test succeeds.

## Try a small change with a failing test

Suppose the north approach to the first bridge needs a pair of existing lanterns. Put them at Z = 125, on level ground between the Hanging Choir and the bridge. This exercise changes two files in a working copy.

1. Add the following test to [dhoram-art.test.js](../../tests/dhoram-art.test.js). Its imports are already present.

```js
test('Two approach lanterns leave the centre road clear', () => {
  assert.ok(walkable(DHORAM, 125))
  for (const sign of [-1, 1]) {
    const x = DHORAM + sign * 6.9
    assert.equal(height(x, 125), 6)
    assert.equal(walkable(x, 125), false)
  }
})
```

2. Run `node --test tests/dhoram-art.test.js`. The current road permits both positions. Expect the last assertion to fail.
3. Open [dhoram-obstacles.js](../../src/expeditions/dhoram/dhoram-obstacles.js) and change the list to `export const lamps = [283, 251, 125, -168, -194]`. The same list supplies positions to the city builder and collision registration. Each location also adds a barrel, so inspect its clearance.
4. Repeat the test, then run `node --test tests/dhoram.test.js tests/camera.test.js tests/sky.test.js`. Launch the local game and walk the road in both directions. Orbit the mage from directly above down to shoulder height. Check the posts sit on stone, the centre stays clear and neither lamp forces the camera to zoom.
5. For a practice run, remove just the added test and the extra value 125. For a permanent change, follow the [Vaultbench workflow](../workflow.md), describe the player-visible outcome and attach the test result.

## Debug the first broken layer

| Symptom | First check | Next experiment |
| --- | --- | --- |
| Building appears in the wrong city | World X versus local X | Print the group origin plus the child position. Compare with the [local map](../../src/expeditions/dhoram/dhoram-map.js). |
| Floor vanishes from above | Index order and normal Y | Inspect one triangle by hand. Check the finite buffer and winding tests. |
| Feet sink into a road | Height at the player's exact X and Z | Compare the ridge formula with the mesh vertices and the slope between samples. |
| Trim shimmers while walking | Surfaces sharing the same plane | Move the trim a small distance outwards and inspect it from an oblique angle. |
| Warning arrives late | Server clock, zone and phase | Sample times immediately before and after each boundary. Try reconnecting during the two-second warning. |
| First entry stutters | Geometry construction, image decode or shader compilation | Record first entry and a return in browser performance tools. Compare CPU time, draw calls, triangle counts and texture memory separately. |
| Every frame stutters | Work repeated per frame | Look for fresh geometry, material or texture allocations. Reuse buffers, change uniforms and animate group transforms. |
| Node tests pass but the room is black | Browser console and texture requests | Check shader compilation errors, image paths and lighting. Node tests inspect buffers and game logic. Only an actual graphics context compiles the shaders. |

For a performance experiment, temporarily inspect `renderer.info.render.calls`, `renderer.info.render.triangles` and `renderer.info.memory` beside the render path. A postprocessing pipeline can reset counters between passes. Measure the same passes in each run, keep the same device, quality, camera and weather, and record the median and slowest frames. Restore instrumentation afterwards. A low draw count can still hide expensive full-screen shaders or a very large mesh that stays visible from every angle.
