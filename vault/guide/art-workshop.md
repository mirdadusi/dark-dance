---
type: note
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Try an external model, a scene or an animation

[Edit the existing art by hand](handcraft.md) · [Local preview](http://127.0.0.1:4177/tools/art-lab.html) · [Rights checklist](commercial-readiness.md) · [Rendering](renderer.md)

Start with one piece the player already knows. We will make a moving bronze collar for Sada’s prism in Karstwatch. You can try it without modifying a quest, adding a character or touching a save. The same steps work for an artist's finished prop.

The game at 0.30.0 generates its meshes and movement from code. The [workshop](../../tools/art-lab.html) is a separate development page. A file opened there stays in the browser tab. It never becomes part of the public game. The integration exercise below is a temporary local edit. Production import, packaging and retargeting still require engineering.

## 1. Compare a file against the mage

1. Open the game repository in VS Code. Follow [local setup](start.md), then run `npm run dev`. Use the printed loopback address, normally [the art workshop](http://127.0.0.1:4177/tools/art-lab.html). Keep the terminal open.
2. To start immediately, choose **Try prism collar**, then **Play**. Choose **Save example GLB** to take the generated part into Blender or use it in step 3. This example contains just the collar and its movement. To try your own file, choose **Open GLB**. Use a trusted, self-contained binary glTF 2.0 file up to 32 MiB with a mesh in its default scene. Choose uncompressed geometry and embed PNG, JPEG or WebP textures. Leave external files, Draco, Meshopt and KTX2 out of this preview. A small compressed file can still exhaust memory when decoded.
3. The left model is the game's existing mage. Each grid cell is one metre. Both stands move for comparison at their original scale. Read **Dimensions** as width X, height Y and depth Z. The bounds describe the initial pose. A well-grounded preview can still have a bad pivot in play. A pivot is the point around which a part turns.
4. Drag to orbit, wheel or pinch to zoom, right-drag to pan. **Frame both** restores the starting view. Look from ground level and high above. Compare a doorway to the mage's shoulder width, staff and head. Check the side profile against the [existing equipment](../../previews/othrys-armor.jpg).
5. Pick a **Clip**, press **Play**, then **Pause** or drag the timeline to a specific pose. Watch the feet, wrists and trailing cloth. **Remove** releases the imported scene. Re-export and open the same file to compare revisions. The triangle and draw-call estimates apply to the selected subject only and exclude additional passes such as shadows.

To test the workshop in isolation, run `node tests/art-lab.mjs`. Its [fixture](../../tests/art-lab.mjs) constructs a small GLB in memory. It needs no third-party art or running game server.

## 2. Make one animating part in Blender

You can import the example with **File → Import → glTF 2.0** and change the material or action. To learn how to construct the same part, follow the steps below. The [example generator](../../tools/art-lab.js) uses the same dimensions and key poses. Interpolation between keys can vary.

Keep the editable `.blend` and source packs outside the checkout. Work on a duplicate. Disable automatic script execution for someone else's project. Confirm that you can use the source before importing it.

1. Choose metric units with a unit scale of 1. Start a blank scene. At the world origin use **Add → Mesh → Torus**. Set major radius to 0.65 m, minor radius to 0.035 m, major segments to 32 and minor segments to 8. Name the object `PrismCollar`. Leave its origin at the centre of the hole. This object turns around the prism.
2. In Object Mode check scale (1, 1, 1). Before rigging, apply unintended rotations and nonuniform scales on a clean mesh. For an existing bound rig, correct scale in an export copy with its armature and clips together. Applying transforms to just the skinned mesh can separate it from its bones.
3. Give the torus one Principled BSDF material. Try a tarnished copper base, metallic 0.8 and roughness 0.45. Compare the brass in [Karstwatch](../../previews/dhoram-karstwatch.jpg). Keep the bronze darker than the objective glow. Smooth the shading and examine the silhouette for flat spots.
4. Set 24 fps and a frame range of 1–49. Insert rotation keys for local X at frames 1, 13, 25, 37 and 49 with values 0°, +10°, 0°, −10° and 0°. Leave other axes at zero. In the Dope Sheet name the Action `PrismTilt`. Use a smooth curve through the middle and check the loop boundary. The first and last sample are two seconds apart.
5. Select the torus. Choose **File → Export → glTF 2.0**, **GLB**, selected objects only, +Y up, materials and animations enabled. Export the active Action or use Actions mode with only the intended action associated. Omit lights and cameras. Save as `prism.glb`. For static scenery, switch animation export off. See the [Blender glTF manual](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html) for version-specific controls.
6. In the workshop expect approximately **1.37 × 0.07 × 1.37 m**, 512 triangles, one material draw and one roughly two-second clip. At 0.5 and 1.5 seconds the tilt should reverse. A 137 m ring indicates a centimetres-to-metres conversion error. If it spins in place without tilting, check the keyed axis in Blender.

### Adapt a purchased model or a larger scene

- **Mesh.** Import GLB, glTF, OBJ or FBX into an empty Blender file. Use a one-metre cube for scale. Delete hidden demonstration geometry, logos, duplicate cameras, lights and unused actions. Inspect face orientation and recalculate reversed normals. Keep authored hard edges at stone fractures and smooth normals on curved metal.
- **Materials.** Start from a readable silhouette and a small set of stone, worn metal and cloth surfaces. Bake unsupported node networks to UV textures. Use sRGB for base colour and emissive colour, data space for roughness, metalness, occlusion and tangent-space normals. Verify the green channel of the normal map under a moving side light. A flat painted shadow conflicts with changing sun direction. See [Three.js colour management](https://threejs.org/manual/pages/color-management.html).
- **Scene.** Split a castle into exterior, interior and dungeon exports sharing a surveyed doorway origin. Use separate pivots for gates and wheels. Export repeated arches as one reusable piece. Preserve named sockets for entry, exits and interactions in the art file. The quest IDs and usable coordinates come from the simulation. Keep the sky and weather in the existing renderer.
- **Budget.** A 2,048² RGBA8 texture uses 16 MiB before mip levels, about 21.3 MiB with a full chain. Three such maps cost roughly 64 MiB uncompressed on the GPU. Test a 1K version first. Reserve fine detail for a close view. Compare the same camera and device before and after each change. The lab file limit is unrelated to a frame budget.

## 3. Place the collar in a local copy of Dhoram

Version 0.31 already includes an animated collar. Inspect the [Blender generator](../../tools/prism-collar.py), [runtime mount](../../src/expeditions/dhoram/prism.js) and [tests](../../tests/prism.test.js) first. To try the original exercise below, temporarily comment out `collar.update(root, w.time)` in [dhoram-art.js](../../src/expeditions/dhoram/dhoram-art.js) so two rings do not overlap. Restore it after the experiment.

The station [`bells[1]`](../../src/expeditions/dhoram/dhoram-plan.js#L13) is at world X 5205, Z 276. The [exterior root](../../src/expeditions/expedition-art.js#L109) already contributes 5200 along X. The [prism](../../src/expeditions/dhoram/dhoram-cities.js#L217) is 1.62 m above a one-metre terrace. Its parent-relative target is **(5, 2.62, 276)**. Place a new parent there so the clip can still animate its children around the authored origin.

For this exercise only, use your own self-contained torus or the workshop's exported example. Copy it to `test-results/art/prism.glb`. This ignored folder can be served by the local development server. Keep that server bound to loopback. Keep restricted vendor files outside every served directory. Check `git status --short` before editing.

In [dhoram-art.js](../../src/expeditions/dhoram/dhoram-art.js#L34), immediately after `cities(piece)` in `exterior`, insert the following block. The function already has access to the region root and plan.

```js
let tilt
if (import.meta.env?.DEV) {
  const preview = async () => {
    const { Group, AnimationMixer } = await import('three')
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
    const file = await new GLTFLoader().loadAsync('/test-results/art/prism.glb')
    const p = bells[1]
    const anchor = new Group()
    anchor.position.set(p.x - dhoramCenters[p.zone], dhoramHeight(p.x, p.z) + 1.62, p.z)
    anchor.add(file.scene)
    root.add(anchor)
    const clip = file.animations.find(c => c.name === 'PrismTilt') ?? file.animations[0]
    if (clip?.duration > 0) {
      const mixer = new AnimationMixer(file.scene)
      const action = mixer.clipAction(clip).play()
      tilt = seconds => {
        action.time = seconds % clip.duration
        mixer.update(0)
      }
    }
  }
  preview().catch(error => console.warn('Collar preview skipped', error))
}
```

Add `tilt?.(w.time)` after `spans(w.time)` in the returned function. The existing scene builds once per region and updates only the current area. Sampling world time keeps the collar in phase when you leave and return. The prop remains decorative. The original prism works even if loading fails.

Reload solo. Take the freight cage from Veyra to Karstwatch and approach Sada's prism. Check for a single ring, a clear quest diamond and readable interaction text. Turn to see the back. Enter a room and return. If the ring fails, inspect the GLB request, its clip name and the browser console. To undo, remove only the inserted lines and your scratch GLB, then reload. Review `git diff -- src/expeditions/dhoram/dhoram-art.js`.

For a solid building, update the corresponding [district footprints](../../src/expeditions/dhoram/dhoram-obstacles.js), [floor height](../../src/expeditions/dhoram/dhoram-terrain.js) and station positions as needed. [Movement, the 0.3 m actor radius and line of sight](../../src/world/land.js) are independent of triangles. Test both sides of every doorway, camera obstruction, player-width clearance, projectiles, respawn and two-player interaction. Standard imported materials do not inherit [masonry fading](../../src/render/world/masonry.js) automatically.

## 4. Fit an external piece or movement to an existing mage

A rigid attachment, a deforming garment and a recorded action need different handling. Preserve the existing roster and test both body choices for humans, dark elves and dwarves.

| Change | Blender preparation | Game integration |
| --- | --- | --- |
| Buckle, staff ornament or rigid armor plate | Put the origin at its attachment. Model in the local orientation of the bone. Remove any extra armature. | Attach once beneath the intended bone. For a mage grip find `actor.root.getObjectByName('hand1')` and check `isBone`. The current staff shares a mesh with equipment. Suppress its old geometry for a replacement. Preserve the [effect tip](../../src/render/actors/actors.js#L2584). |
| Sleeve, robe or mail | Match the target rest pose. Transfer weights, paint seams, normalize and bend the elbow through the full range. Include the armature when exporting. | Match bone order and inverse bind transforms or supply a dedicated skin adapter. Keep GLB materials while prototyping. The [procedural surface](../../src/render/actors/mesh-buffer.js#L85) also expects custom `finish` and `shelter` attributes. |
| Walk, spell or monster strike | Retarget the licensed motion to the target rig and bake it. Include a reference mesh for the workshop. An animation-only file needs a compatible receiver before preview. | Choose one pose driver per joint. Sample combat by phase and preserve interruption, weapon sockets and the original encounter clock. Compare to [the manual wrist exercise](handcraft.md). |

**Retargeting** means adapting movement between skeletons with different rest poses, joint orientations or bone lengths. Merely renaming tracks often twists the arms.

1. Build a reference armature from [the game joints](../../src/render/actors/actors.js#L71). Values in `joint` describe absolute rest points before parent subtraction. Hips sit at Y 1.04, spine at 1.22 and head at 1.815. Positive X is the staff side. Blender normally uses Z up. With the standard +Y-up export, convert game (X, Y, Z) to Blender (X, −Z, Y) once. Use a front marker and a posed export to verify.
2. Align source and target shoulders, palms, pelvis and knees. Match joint axes and bone roll at rest. Map the source upper arm, forearm and wrist to `arm1 → elbow1 → hand1` on the staff side, using the −1 partners on the other side. Constrain rotations with the rest-pose offsets preserved. Test just the wrist before adding the spine and legs. The mage braid and archer bow use the same joint names differently.
3. Bake visual transforms onto the target Action over its exact frame range. Remove preview constraints on a copy and replay. Keep the feet planted during contact. Remove horizontal root translation and heading changes from locomotion. Retain appropriate vertical hip movement. Simulation position and yaw move the group. Export only the receiver and its mesh. Reimport to a blank file to catch missing tracks.
4. For a complete compatible imported skeleton use [SkeletonUtils.clone](https://threejs.org/docs/pages/module-SkeletonUtils.html) on the hierarchy containing mesh **and** bones, then one [AnimationMixer](https://threejs.org/docs/pages/AnimationMixer.html) per actor. For the procedural rig, convert to its actual parent-relative rest transforms and map tracks explicitly. Validate bone names before packing. Avoid having [animate](../../src/render/actors/actors.js#L2605) and the mixer both write the same shoulder.
5. A looping walk can advance by elapsed seconds. [Combat](../../src/render/view.js#L986) supplies a remaining `cast` fraction from 1 down to 0. For an active clip sample `clamp(1 - cast, 0, 1) × clip.duration`, where clamp limits a value to that interval. Stop on cancellation and return to the correct idle, frozen or death pose. Use a one-shot action for a strike. Fireball's [visual gesture](../../src/core/spell-duration.js) lasts 451 ms. A one-second source clip should be halfway through at about 226 ms of gesture time. The [effect origin](../../src/render/view.js#L494) and the [simulation](../../src/core/sim.js) determine what players actually see and hit. Never trigger damage from a local clip event.
6. Compare normal speed, half speed, an interrupted cast, remote playback, jump, crouched landing and two simultaneous attackers. Keep foot contact and aim consistent through the remote level-of-detail transitions at 18 and 21 m. Make sure a warning remains visible in Czech and English while the weapon crosses the screen.

## 5. From a successful preview to a release

- **Record permission first.** For each model, embedded texture, reference, rig, clip and derivative, record source URL, author, receipt reference, license and version, modification and commercial scope, raw redistribution, web delivery, attribution, owner, output path and SHA-256. A license allowing inclusion in a finished game might prohibit a public repository or downloadable model. Keep private evidence outside the checkout. If unclear, use a cleared substitute. Follow the [commercial review](commercial-readiness.md).
- **Load safely.** Keep [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) out of sign-in. Use a reviewed asset list and fingerprinted, subpath-safe build URLs. The exercise's root-relative URL works only in the local example. The [static server](../../src/server/static-site.js) now serves GLB as `model/gltf-binary`. Only fingerprinted GLBs within the size budget qualify for [worker caching](../../public/vale-worker.js). Check the [file manifest](../../tools/asset-rights.json), run `npm run notices:check` and test under both / and /dark-dance/ before shipping. Keep the procedural fallback through failure, cancellation and offline revisits.
- **Own resources.** Decode outside the frame loop, stage all texture channels including roughness, metalness and occlusion, then swap complete objects. A late load must check that its destination still exists. Keep an instance's skeleton and mixer separate from shared geometry and textures. On removal stop actions, uncache the root, detach it and release instance resources. Only the last owner should dispose shared surfaces and close image bitmaps. Extend [hall cleanup](../../src/render/world/architecture.js#L942) for added children. The short local exercise relies on a page reload to discard its preview.
- **Verify.** Run the checks below. Repeat the same path with cold and warm caches, high and reduced detail, and on physical phones and tablets. Compare p95 and worst frame time, draw calls, decoded textures and memory after ten room changes. Verify that missing files leave the quest playable. Document the result in Vaultbench using the [workflow](../workflow.md).

```sh
node tests/art-lab.mjs
node --test tests/dhoram-art.test.js tests/dhoram-network.test.js tests/choreography.test.js tests/duel-motion.test.js
npm run notices:check
npm run guide:check
npm run check:vault
```
