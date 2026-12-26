---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# From game state to a picture

[Guide](start.md) · [Client resource lifetimes](client-lifetime.md) · [Models and animation](characters.md) · [Building the world](environment.md)

Open the [south bridge](../../previews/dhoram-bridge.jpg) and [the lab](../../tools/learning-lab.html). Both images have a centre path, edges and a player position. One draws weather, armor, scenery and shadows. The other draws enough geometry to check a rule. The same simulation can support both.

## Draw one tile

Read [learning-lab.js](../../tools/learning-lab.js) alongside this example. The following lines illustrate the construction order inside a module that has already imported Three.js as T.

```js
const geometry = new T.BoxGeometry(1, 0.5, 1)
const material = new T.MeshStandardMaterial({ color: 0x29716a, roughness: 0.82 })
const tile = new T.Mesh(geometry, material)
tile.position.set(0.5, -0.25, 0.5)
scene.add(tile)
```

A box starts at its centre. Its top is half its height above that centre, so this tile's top lies at Y = 0. It covers [0, 1] on X and Z. Increasing its height without adjusting its centre would raise the surface. The actual lab packs many boxes into one `InstancedMesh`, stores a different transform matrix per box and gives the boxes different colors. Its narrow gaps reveal the metre grid. The game uses detailed bridge meshes instead.

A vertex is a point. Three vertices define a triangle. Many triangles form the outside of an object. Their winding, the order in which the corners are listed, determines the front face. A normal points out from a surface and guides lighting. Adjacent faces with shared, smooth normals look curved. A hard corner often needs duplicated vertices with different normals. UV coordinates tell the material where to sample a texture. A seam on a UV island can require two vertices at exactly the same position.

## Who does the work?

| Stage | Task | Typical failure |
| --- | --- | --- |
| CPU game logic | Advance players, projectiles, objectives and hazards | The health bar changes at the wrong moment |
| CPU scene update | Select an area, move its visible actors and calculate poses | A remote mage slides while a local one walks |
| CPU submission | Group visible geometry and send draw commands to WebGL | Thousands of individual bolts or roof tiles cost more than expected |
| GPU vertex stage | Skin and transform the corners of triangles | A shoulder moves, but a buckle floats |
| Rasterization and depth | Determine which pixels triangles cover and which surface is nearest | A distant roof sparkles because two faces overlap almost exactly |
| GPU material stage | Sample textures and calculate surface lighting | A normal map appears to emboss stones inward |
| Final image and UI | Apply the lens pass and place labels and controls | A HUD prompt moves incorrectly after rotation |

The pipeline is a dependency diagram. CPUs and GPUs can work on different frames concurrently. A short JavaScript call to render may only mean the commands were queued.

## How a point reaches the phone

A point on the cuff starts in that mesh's local coordinates. Skinning weights blend the transforms of the bones influencing that point. Each bone inherits its parent's motion, so a moving shoulder also carries the wrist. The mesh's world matrix places the deformed cuff in the scene. The inverse camera transform converts the result to view space. A perspective projection makes distance reduce apparent size. After dividing by the fourth coordinate, the centre of the view is near (0, 0), with visible edges at ±1. The game's label projection maps this interval to CSS pixels, reversing the vertical direction for a top-left page origin. For a normalized x of 0.5 on an 800 CSS-pixel viewport, the label appears at (0.5 + 1) × 800 / 2 = 600.

[view.js](../../src/render/view.js) constructs a perspective camera with near distance 0.25. It blends a 39° field of view toward 55° in landscape view. Dhoram's exterior extends the far plane to 205 m. Outdoor fog there starts at 20 m and ends at 160 m. The distant cutoff is beyond the fog. Moving the near plane extremely close for an armor detail would reduce depth precision. The [inspection view](../../src/render/inspection.js) has a separate job from outdoor play.

**Try it.** In the lab change elevation from 89° to 14°. The far end gets smaller while the red warning area remains at the same coordinates. Change the viewport from wide to narrow. The resize observer changes both the buffer size and camera aspect and calls `updateProjectionMatrix`. Remove that last call temporarily in a scratch copy to see a squashed projection.

## Light and material are separate controls

[realm.js](../../src/render/realm.js) loads surface maps. Color pictures are tagged as sRGB. Numeric normal maps encode directions and need their original channel values. In a shader, converting a sampled normal from [0, 1] into [−1, 1] uses `sample * 2 - 1`. Applying a display color curve first would bend the vector. A normal map changes lighting at a pixel. It cannot change a silhouette or block a character.

| Material parameter | Try changing it | Inspect |
| --- | --- | --- |
| Base color | Hold it fixed across weather | Can the material still be identified at dawn? |
| Roughness | Reduce on polished edges | Highlights get narrower. A uniform value makes worn armor look molded |
| Metalness | Separate steel from wool | Reflections on a metal should inherit its tint |
| Normal strength | Start at zero, restore gradually | Raking light should expose wear without making skin look like stone |
| Occlusion | Compare a buckle interior and its outer face | A recess should stay deep without painting a permanent shadow across moving skin |
| Emission | Raise only at runes or hot metal | An emissive surface can look bright with no corresponding light on nearby bricks |

The world renderer selects ACES filmic tone mapping at exposure 1.13. The [portrait](../../src/render/conversation.js) uses its own lights and exposure. The main directional shadow map uses a limited orthographic area. Automatic shadows are off below Balanced and range from 1024 × 1024 at Balanced to 2048 × 2048 at Ultra. A manual override can change this. See [the frame budget](frame-time.md) for cadence, device limits and cut handling. Its coverage follows the action. Big coverage spreads the same texels over more metres. A bias helps prevent self-shadow noise. Too much bias makes feet float. A [local occlusion bake](../../src/render/actors/contact-shadow.js) calculates how enclosed each vertex is when constructing the outfit. The shadow map responds separately to the current light direction.

## Read the scene as a collection of lifetimes

Use [the ownership tables](client-lifetime.md#static-scenery) to trace an individual resource through startup, travel, inspection, a lost connection and the return to the menu.

1. **Once per view.** Create the renderer, common materials, sky, camera and environment coordinators. Reuse shared maps. Inspect the render scale in [mobile runtime](../../src/client/mobile-runtime.js). Doubling the drawing-buffer width and height costs four times as many pixels per full-screen pass.
2. **When crossing a boundary.** [Terrain cache](../../src/render/terrain-cache.js) schedules 24 m tiles and keeps a band beyond the 46 m visible radius out to 56 m. The queue is tied to world position. Turning your head should not rebuild the entire forest. [Expedition art](../../src/expeditions/expedition-art.js) handles a different lifetime for region roots. The outgoing region still needs an update to hide its scene.
3. **While an entity is nearby.** Match a stable entity ID to its actor, then update transforms and gear. A boss can change phase many times with one rig. Rebuilding it on every packet discards pose continuity and creates avoidable garbage. The client can release the rig when the entity leaves view range while the simulation keeps the entity alive.
4. **Each displayed frame.** Advance display-only movement, pose existing rigs, update light uniforms, project labels and draw. Use world time for a shared cue and elapsed display time for camera smoothing. A separate random flash on each client would undermine the shelter rule.
5. **At release.** Removing a mesh from its parent hides it. GPU memory belongs to its geometry, textures, materials and render targets. Follow the ownership checks in [view.js](../../src/render/view.js) and actor disposal. Release exclusively owned resources once. A common map must survive the removal of one user of it.

## Diagnosing a slow or incorrect scene

Capture the same route at the same graphics setting. Record a quiet view, a first visit, a second visit, a turn and combat. Browser developer tools can show CPU time, memory, JavaScript stacks and long tasks. At a breakpoint in the renderer inspect `renderer.info.render` and `renderer.info.memory`. The world view disables automatic counter resets. It calls `renderer.info.reset()` once per world draw, so its totals include shadows and any film passes. The portrait uses a different renderer and separate counters. Stable high cost points to steady-state drawing or logic. A spike on first sight suggests construction or shader compilation. Increasing counts after every return warrant an [ownership review](client-lifetime.md#verify-a-suspected-leak).

| Symptom | First experiment |
| --- | --- |
| Visible from one direction only | Verify triangle winding before changing side flags |
| Correct material in a studio, flat outdoors | Check light direction, fog and exposure at the same hour |
| Patch appears at the origin | Print the local point, parent transform and world point together |
| Mouse works, touch aims offset | Compare canvas bounds, CSS size, buffer size and normalized click coordinates |
| Actor jitters but damage is correct | Trace interpolation, ground sampling and camera smoothing before changing the host tick |
| A shader fails on a specific device | Keep the first compile diagnostic. Inspect the shader injection points and simplify one feature at a time |

The [Dhoram art checks](../../tests/dhoram-art.test.js) guard geometry and cues. The [browser journey](../../tests/dhoram-browser.mjs) also watches for shader errors. Both can pass when a face still looks artificial. Compare silhouette, gaze, skin, weight transfer and motion under at least two lights before accepting a visual change.
