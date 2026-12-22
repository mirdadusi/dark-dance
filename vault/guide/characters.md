---
type: note
project: "[[vault/projects/dark-dance]]"
area: Art
status: active
---

# From a vertex to a spell

[Start here](start.md) · [Architecture](architecture.md) · [Source map](source-map.md) · [Manual edits](handcraft.md) · [External models and clips](art-workshop.md)

An **actor** is the visible body of a player, villager or monster. The simulation owns its position, health and attacks. The renderer gives that state a body, a surface and a pose. Moving a wrist in the renderer changes where a staff appears. Changing when the staff inflicts damage belongs in the rules.

Start in [view.js](../../src/render/view.js) at `let a = actors.get(p.id)`. Read forward to `a.animate(t, dt, …)`. A character can appear in thousands of frames. We construct its body once, then pose it once for each rendered frame.

| What you see | Where it comes from |
|---|---|
| A human, dark elf or dwarf | [lineage.js](../../src/core/lineage.js) selects appearance. [mage-court.js](../../src/render/actors/mage-court.js), [dark-elf.js](../../src/render/actors/dark-elf.js) and [dwarven-groom.js](../../src/render/actors/dwarven-groom.js) shape the head and hair. |
| A moving face | [features.js](../../src/render/actors/features.js) and [eyes.js](../../src/render/actors/eyes.js) construct it. [expression.js](../../src/render/motion/expression.js) drives speech, gaze and blinking. |
| Fitted plate, a crown and an emblem | [cuirass.js](../../src/render/actors/cuirass.js), [plating.js](../../src/render/actors/plating.js), [armorer.js](../../src/render/actors/armorer.js) and [heraldry.js](../../src/render/actors/heraldry.js) supply parts assembled in [actors.js](../../src/render/actors/actors.js). |
| The Cantor's skull, Inara's jaw and the links on their armor | [northern-regalia.js](../../src/render/actors/northern-regalia.js), [under-court.js](../../src/render/actors/under-court.js) and [foundry-regalia.js](../../src/render/actors/foundry-regalia.js) reuse two existing warden rigs. |
| An arm gathering power, then extending | [choreography.js](../../src/render/motion/choreography.js) positions the wrist. [casting-hand.js](../../src/render/actors/casting-hand.js) shapes the individual fingers. |
| A bestiary pose or a face close-up | [field-codex.js](../../src/client/codex/field-codex.js) and [conversation.js](../../src/render/conversation.js) reuse the rigs with a studio camera. |

The examples below use the repository root as the working directory. Art references are [faces](../../previews/dhoram-cast.jpg), [equipment](../../previews/dhoram-armor.jpg) and [the bosses](../../previews/dhoram-combat.jpg). These are staged close-ups of the procedural game models. Lighting, framing and mesh detail differ from the live world.

## 1. Find your bearings

Imagine the character standing on a sheet of squared paper. The paper is the `XZ` plane. Height is `Y`. In the unrotated model, +Z points forward. The side with a positive X coordinate carries the staff. Source distances for the rig are in metres and rotations are in radians. A quarter turn is `Math.PI / 2`.

Three operations answer three different questions.

- **Translation** places the body at a point in the world. The root group sits at the terrain position.
- **Rotation** turns it around that point. The heading is a turn about Y. Rotating a bone moves its descendants around the joint.
- **Scale** changes proportions. A dwarf can stand shorter in an identical garment. The actor's visual scale does not resize a gameplay hit test.

A point can have several coordinates at once. The staff tip has a tiny offset from the hand in **local space**. In **world space** that same point follows the fingers, elbow, shoulder, spine, hips and root. The camera looks at world space. A vertex shader transforms the world into the camera's reference frame and projects it onto the screen. Perspective makes the nearer end of a pointing staff look bigger.

### A runnable inspection

This exercise needs the installed project dependencies and Node. It uses no browser, network or save file. Try the same command with `spell: 4` or `dwarf: true`.

```sh
node --input-type=module <<'JS'
import { Vector3 } from 'three'
import { createActor } from './src/render/actors/actors.js'
import { castDuration } from './src/core/spell-duration.js'

const actor = createActor('mage')
const gear = { armor: 7, weapon: 7, appearance: 'woman', darkElf: true, spell: 1 }
const point = new Vector3()
try {
  const [body] = actor.root.children
  const head = actor.root.getObjectByName('mageHead')
  const fps = 60
  for (let frame = 0; frame <= 48; frame++) {
    const t = frame / fps
    const cast = Math.max(0, 1 - t / castDuration(gear.spell))
    actor.animate(t, 1 / fps, { ...gear, cast })
    actor.root.updateMatrixWorld(true)
    if (frame % 6 === 0) {
      actor.tip.getWorldPosition(point)
      console.log(t.toFixed(2), point.toArray().map(n => n.toFixed(3)))
    }
  }
  console.log('Body vertices', body.geometry.attributes.position.count)
  console.log('Head vertices', head.geometry.attributes.position.count)
  console.log('Shared skeleton', body.skeleton === head.skeleton)
} finally {
  actor.dispose()
}
JS
```

Expect the tip to move throughout the cast. At rest it still moves slightly with breathing. Each actor has its own idle phase. The head and body should share one skeleton. Set `portrait: true` to compare vertex counts without changing equipment. Use `actor.root.getObjectByName('head')` for the head bone and `mageHead` for its skin.

## 2. Make a shape

A **mesh** is geometry drawn with a material. Geometry contains vertices and an index. Vertices are points carrying extra values. Every three consecutive indices refer to the corners of a triangle. Two triangles cover a rectangular patch. Sharing their adjacent vertices permits smooth shading across the diagonal.

Read `class Suit` in [actors.js](../../src/render/actors/actors.js). These bodies are built from mathematical surfaces in JavaScript. No exported animation clip or replacement character file is required for a shape change.

| Helper | Use it for | How the shape is built |
|---|---|---|
| `g.grid(mat, cols, rows, point, loop)` | Fabric, an armor plate, an eyelid | The callback receives fractions `u` and `v`. Evaluate them at a regular grid of points and connect each cell with two triangles. |
| `g.shell(mat, x, z, rings, sides)` | A cuff, a bottle, a skull | Each row describes height, horizontal radii and optional offsets. Sample an ellipse at each height and connect neighbouring rings. |
| `g.oval(mat, x, y, z, rx, ry, rz, n, m)` | A gem or a rivet | Wrap horizontal rings from pole to pole with three different radii. |
| `g.cord(mat, points, radius, sides)` | Trim, a braid, a horn | Find the path tangent, orient a circular cross-section perpendicular to it, then sweep that section along the path. |

A non-looping 8 by 4 grid has 45 vertices and 64 triangles. A looping one has 40 vertices and 64 triangles. Looping reconnects the last column to the first. Keep both columns when a texture coordinate changes abruptly from one to zero, as on the iris. Otherwise interpolation smears the whole texture across the closing triangle.

A **normal** is a direction perpendicular to a surface. Triangle corner order, also called winding, determines which way it points. The mesh builder averages neighbouring normals for smooth lighting. Split vertices where a sharp ridge needs two distinct normals. Use a side view to inspect a silhouette. Additional etched lines in a shader cannot round a visibly angular outline.

### Change one detail without growing the mesh

In [foundry-regalia.js](../../src/render/actors/foundry-regalia.js), find the two `chain(g, …)` calls in `cantorFittings`. The horizontal position is `span * t`. Height is `top - drop * (1 - t²)`. At either end, `t² = 1`, so the pins hold the links at `top`. At the centre, `t = 0`, so the chain hangs exactly `drop` below the pins.

1. Record the current view of the Hanging Choir in the Atlas. Rotate it to see where the lower chain crosses the breastplate.
2. As a local experiment, adjust the lower chain's drop from `0.203` to `0.22`. The centre moves down 17 mm in bind space. The end positions and link count stay the same.
3. Inspect the pendant between the two chains. Its attachment may now need to move or lengthen. Watch the entire chant to catch clipping.
4. Restore the original drop after the experiment. Keep a deliberate design change only after verifying the joints, count and silhouette.

## 3. Bend the mesh

The **rig** is the system of bones and controls. The **bind pose** is the reference pose saved before animation. Here is a shortened version of `skeleton()`.

```text
root group
  body mesh
    hips
      spine
        head
          jaw
          lids
            pupils
        arm1
          elbow1
            hand1
              tip
        mantle
          hem
      leg1
        knee1
          foot1
    mageHead mesh, bound to the same skeleton
```

The head mesh is a sibling of the hips bone. Its vertices follow bones through **skinning**. Parenting the entire face to the head bone as well would apply the head motion twice.

A rigid rivet belongs to one bone. Set `g.bone = 'spine'` before generating the rivets on a breastplate. A moving cape needs a blend. A grid callback can return `[x, y, z, shade, ['spine', 'mantle', 0.25]]`. The builder writes weights `0.75` and `0.25` into `skinWeight` and matching bone numbers into `skinIndex`. For three joints the final arguments are `[first, second, t, third, u]` and the first weight becomes `1 - t - u`. Keep all weights nonnegative and their sum one.

Each bone transform first undoes its bind transform, then applies its current transform. For a point expressed in a common coordinate frame the simplified formula is

```text
moved_by_bone = current_matrix × inverse_bind_matrix × rest_point
final_point   = sum(weight × moved_by_bone)
```

Three also converts between mesh and bind coordinates. At rest the two matrices cancel. If the spine takes a vertex to height 1.60 and the mantle takes it to 1.52, the 75/25 blend gives 1.58. That is how embroidery attached with the same weights stays stitched to the fabric.

Watch for the distinction between skeleton layout and bone names. The mage's `fin1` and `fin-1` carry a braid. The Cantor's carry organ pipes. An archer uses them to bend the bow. Check the actor kind before reusing a joint. A mistyped joint can produce index 65535 when `-1` is stored in a 16-bit unsigned array. Compare every index with `skeleton.bones.length` in tests.

## 4. Give each surface a material

Three's `MeshStandardMaterial` models how a surface scatters and reflects light. **Base color** controls pigment or the reflected tint of a metal. **Roughness** controls the spread of reflected light. A polished edge has a tight glint. A scuffed plate spreads it over a wider area. **Metalness** shifts energy from colored diffuse shading into reflection. **Emission** adds light at the shaded pixel. A bright stone needs a separate scene light to illuminate a nearby face.

A shader is a program on the graphics processor. The vertex shader moves the mesh and passes values to the fragment shader. Each fragment is a candidate contribution to a pixel. The GPU interpolates the three corners' values across each triangle.

| Geometry attribute | Contents |
|---|---|
| `position`, `normal` | Three numbers each in the unposed mesh. |
| `color` | Linear RGB. The builder starts with an sRGB hex color and multiplies by a scalar shade or three channel factors. |
| `finish.xy` | Authored metal mix and a material code. Zero is common on cloth or metal. Negative values select special shading. Positive values can emit light. |
| `finish.zw` | Surface coordinates, often called UVs, for patterned parts. Unpatterned parts can carry `-1`. |
| `shelter` | A single byte of local occlusion. The graphics processor normalizes 0…255 into 0…1. |
| `skinIndex`, `skinWeight` | Four slots for bone numbers and weights. The suit builder uses up to three. |

Follow `surface()` into [surface-detail.js](../../src/render/actors/surface-detail.js). The hook `onBeforeCompile` inserts code into the standard material's shader. For instance, `[0x9b5934, 0.53]` selects bronze-like metal and `[0x422c26, 0.035, -1]` selects leather. The final roughness and metalness are resolved by the shader. Skin uses codes near `-2`, bone `-4`, the wet eye `-5`, iris `-6`, lips `-7` and long hair `-8`. Different codes should occupy separate triangles. Interpolating from a cheek code to a hair code across one face creates unrelated materials in the middle.

### How detail stays attached

- [visages.js](../../src/render/actors/visages.js) loads the existing `visages.webp`, `elf-graphite.webp` and `dwarf-faces.webp` atlases from `public/assets/`. A texture atlas packs multiple regions in one image. The shader maps skin pigment to face landmarks, reducing the contribution around movable eyes. [dermis.js](../../src/render/actors/dermis.js) supplies smaller skin variations. A failed asset request can leave flat-looking skin even when geometry is correct.
- The vertex shader sends the **bind** position to the fragment shader. Basing wear marks on that position keeps a scratch on a moving plate. [river-finish.js](../../src/render/actors/river-finish.js) deliberately uses the **posed world** position to decide which part of a moving garment is submerged.
- Fine relief changes the lighting normal using the screen-space derivatives of a small height signal. A surface raised by one millimetre corresponds to `0.001` model units. Filtering the signal at distance limits shimmer. The fine detail does not change hit tests.
- [contact-shadow.js](../../src/render/actors/contact-shadow.js) marks vertices and triangle centres on a temporary three-dimensional grid. A blur counts occupied neighbours. Samples on both sides of the normal estimate how enclosed a point is, even on double-sided cloth. More enclosure cuts indirect light and increases tarnish in recesses. The longest dimension spans 88 cells. Two reusable arrays occupy about 1.8 MiB together. The only extra per-vertex GPU data is one byte.
- This is a local approximation baked when a shared mesh is built. It cannot see another mesh, a raised arm's new position or a passing torch. The scene's shadow map handles moving shadows. Meshes under 1,500 vertices get a zero-filled field to avoid baking small accessories.

### A material debugging exercise

Find `crownBand` in [plating.js](../../src/render/actors/plating.js). The metal rim, inset liner and embroidered bands follow one profile. Changing a radius in just one consumer could make polished trim hover over the leather. Inspect the same crown on a human, dark elf and dwarf. Rotate from front to side, then compare the forge light with studio light. A gap that remains in silhouette is geometric. A highlight that travels over an otherwise continuous shape is a lighting response.

## 5. Turn time into motion

The render clock is in seconds. `t` is a sample time. `dt` is time elapsed since the previous frame. At 60 frames per second, `dt` is approximately 0.0167. Advancing a rotation by the same amount on every frame would make a fast display play the animation faster.

[spell-duration.js](../../src/core/spell-duration.js) gives the length of the visual gesture. Fireball takes 0.451 seconds. At 0.2255 seconds after it starts, `cast` is 0.5. [choreography.js](../../src/render/motion/choreography.js) computes progress as `1 - clamp(cast, 0, 1)`. It shapes that progress with `smoothstep`, an eased transition that starts and ends with zero slope.

| Progress through a Fireball | What to look for |
|---|---|
| 0–0.13 | The hips lower and the hand draws in. |
| 0.13–0.40 | The torso unwinds, the throwing hand extends and the staff follows. |
| 0.39–0.54 | The release checks the forward motion. A smaller counter-rotation stabilizes the face. |
| 0.54–1 | The arm relaxes, the chest rebounds and the pose blends back to rest. |

These ranges overlap intentionally. A character moving every joint at the same instant appears mechanical. Always sample the cast state that the view passes in. An interruption, a delayed packet or a slower Codex replay can skip a frame.

### How the elbow knows where to go

**Forward kinematics** rotates a shoulder and elbow to obtain the resulting hand position. **Inverse kinematics** starts with a desired hand position and solves for those rotations. The function `reach` in the choreography module uses a two-segment arm.

1. Transform the target from the actor's facing frame to torso space. A counter-rotated torso still needs a hand pointing at the target.
2. Measure the upper arm length `a`, lower arm length `c` and shoulder-to-target distance `d`. Clamp `d` just inside the range from `abs(a - c)` to `a + c`. A perfectly straight elbow can flip between bend directions.
3. Compute the elbow's distance along the target line with `along = (a² + d² - c²) / (2d)`. Its distance away from that line is `sqrt(a² - along²)`. For two 0.30 m bones reaching 0.48 m, these distances are 0.24 m and 0.18 m.
4. Choose a bend direction away from the ribs. The source calls this a pole. Rotate the upper arm first, then solve the forearm in its rotated parent's frame.
5. Blend the wrist heading separately. **Quaternions** encode rotations without tying the interpolation to three ordered axis angles. `slerp` follows a spherical path between orientations. A small wrist error can sweep a long staff across the face.

[pose-transition.js](../../src/render/motion/pose-transition.js) captures the previous local pose for interruptions. [motion.js](../../src/render/motion/motion.js) adds foot placement, movement, reaction and cloth motion. Look at `spring` for a simple physics example. A displacement pulls the mantle toward its target, friction resists velocity, and velocity moves the mantle. Substeps limit the effect of a slow frame. These visual springs never push the character through a wall.

### Trace the Hollow Cantor through a missed cue

[The encounter definition](../../src/expeditions/dhoram/dhoram-encounters.js) supplies the actions, durations and hazards. [timed-ward.js](../../src/expeditions/timed-ward.js) changes phases, checks the participants and invokes the wave. The view selects the existing Cantor with `variant = 'cantor'` or Inara with `abyss = 4`. It passes `world.dhoram.choir` or `world.dhoram.crucible` as `params.foundry`.

| Encounter | First cue | Second cue | Third cue | Successful opening |
|---|---|---|---|---|
| Hanging Choir | low, 5 s | high, 3 s | echo, 3 s | strike, 4 s |
| Black Crucible | vent, 5 s | quench, 4 s | steam, 3 s | strike, 5 s |

[foundry-motion.js](../../src/render/motion/foundry-motion.js) changes the lead shoulder between cues. The repeated cue carries greater tension. A successful response leaves the boss bowed as the party attacks. Missing a cue starts a two-second warning. When it ends, the wave hits and the three-second rest begins.

To keep the motion continuous, the pose samples **time relative to impact**. During warning the value is `-remaining`. During rest it is `3 - remaining`. Thus 0.05 seconds before impact is `-0.05` and the first rest sample with 2.95 seconds left is `+0.05`. The torso leads the cut and the wing tips lag. A late observer can reconstruct the downswing from the current phase and remaining time. If the rest duration changes, update the conversion and its boundary test. Check both encounters in the Atlas. [shores-ui.js](../../src/client/atlas/shores-ui.js) feeds the same cue poses from [a separate rehearsal clock](../../src/client/atlas/rehearsal.js) without issuing gameplay commands.

## 6. Keep art affordable and verify the change

A **draw call** tells the GPU to render geometry with a material. A **vertex budget** bounds mesh complexity. A detailed shader can still dominate frame time on a phone even with few draw calls. Inspect the device and the scene under load before raising budgets.

[actors.js](../../src/render/actors/actors.js) caches geometry in `patterns` and materials separately. Two players can share clothes and still have independent skeletons. A school dye or hit flash must never mutate another player's shared material. Release an actor with `dispose()` when removing it. Avoid disposing a cached mesh or texture still used by peers.

The [shared geometry cache](../../src/render/actors/pattern-cache.js) keeps up to 16 MiB of idle buffers. A mesh acquires the replacement pattern before releasing its previous one. Last release makes the old pattern eligible for eviction. See [frame timing](frame-time.md) for testing at different refresh rates and the limits of this budget.

The world uses multiple **levels of detail**. A remote mage switches to a simplified model beyond 21 units and back inside 18. Between those distances the previous choice persists. This prevents a model rapidly switching as the camera jitters around one threshold. The portrait uses a denser head. Compare it with the moving model before attributing a difference to a texture issue.

| Symptom | First diagnostic |
|---|---|
| A shoulder piece stays behind | Inspect `skinIndex`, bone names and weights. Compare against a nearby working piece. |
| An arm jumps at a cast boundary | Sample the shoulder, elbow and staff tip just before and after the transition at 30 and 120 Hz. Check the bend direction and torso transform. |
| A boss takes damage at the wrong time | Inspect `phase` and `remaining` in the simulation. An animation edit cannot fix a damage decision. |
| The whole actor turns black after a shader change | Read the first WebGL shader compiler error. Check that the Three shader include still exists, varyings have matching types, and every mesh has the expected attributes. |
| A scenic close-up looks fine but the world flickers | Check units, nearly coplanar faces, material depth settings, camera distance and transitions between detail levels. |
| A first visit stalls | Profile mesh creation, image decoding and shader compilation separately. Repeating the visit with warm caches measures a different path. |

### A test-first workflow

For a change to the warning swing, write the expectation in ordinary language. Given a player joining at the beginning of rest, when the boss appears, its weapon should already be following through. Turn that expectation into a failing observation on the real shoulder and chest bones. Keep the time, phase and hero inputs explicit. Verify the new behavior at multiple frame rates, then refactor the pose calculation. [foundry-cast.test.js](../../tests/foundry-cast.test.js) contains this example as well as a geometry experiment comparing exposed and trapped surfaces.

Run focused tests from the project root.

```sh
node --test --test-concurrency=2 tests/foundry-cast.test.js tests/choreography.test.js tests/strike-motion.test.js
node --test --test-concurrency=2 tests/lifelike.test.js tests/likeness.test.js tests/sculpt.test.js tests/surface-detail.test.js
node --test --test-concurrency=2 tests/norrveil-actors.test.js tests/under-court.test.js tests/wardrobe.test.js
```

The equipment test crosses all eight weapon and eight armor choices. The body must stay below 33,000 vertices. The portrait head must stay below 65,535 and keep 16-bit indices. Other parts have their own limits. Read the corresponding test before adding geometry.

Finish in the running client. The Node tests exercise data and poses. Compiling a shader, checking silhouettes and spotting a seam between two moving pieces need a real render. Compare the same camera angle before and after the change. Inspect both shoulder directions, an interrupted cast, a frozen pose, the recovery and a distant player. Record the device, lighting, pose and observed result when attaching a capture.
