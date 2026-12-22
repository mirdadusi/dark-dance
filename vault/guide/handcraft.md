---
type: note
project: "[[vault/projects/dark-dance]]"
area: Art
status: active
---

# Edit a mage, a room and a spell by hand

[Start here](start.md) · [How characters work](characters.md) · [External models, scenes and clips](art-workshop.md)

Dark Dance builds these shapes from JavaScript when it needs them. A line in a function can move both ears, a row of metal leaves or a whole circle of floor tiles. These four independent exercises use existing art and leave character stats, collision rules and spell timing alone.

## Set up a comparison

1. From the game repository root, run `git status --short` and note any edits you already have. Follow [local setup](start.md) if dependencies are missing.
2. Run `npm run dev`, open [the local game](http://127.0.0.1:4177/) at the port printed in the terminal and enter solo. Use a separate browser profile if you want a fresh save. Find the view described in your chosen exercise and capture it before editing.
3. In VS Code, search the named function for the line marked `-`. Replace it with the line or lines marked `+`. Omit the markers. Save and reload the page to rebuild cached shapes. Compare the same camera angle, lighting and equipment.
4. Run the exercise's tests in a second terminal. They check geometry and behavior. You judge the silhouette, surface detail and motion. To undo an exercise, replace only its added lines with the original line, reload and inspect `git diff -- src/render`. This preserves unrelated work.

Distances use metres. Y is up, X runs across the body and an unturned actor faces +Z. Angles use radians. The **bind pose** is the shape before the bones move it.

## 1. Shorten a dark elf's ears and keep the jewelry fitted

Open the hero panel, choose **Appearance → Dark elf → Portrait** and rotate the head. Try both **Studio** and **Forge** lighting. Close the preview without choosing **Apply** to keep your saved appearance.

In [dark-elf.js, line 15](../../src/render/actors/dark-elf.js#L15), find `elvenFeatures`. Follow the local function `ear(t, a)`. The first parameter travels from the root at 0 to the point at 1. The second travels around the ear. The two sides use opposite signs of X.

```diff
-    const reach = p.age > 0.85 ? 0.254 : 0.274
+    const reach = p.age > 0.85 ? 0.254 : 0.262
```

Each tip moves 12 mm inward in the bind pose. The root stays put. The copper clasp, gold bands and pendant sample the same surface, so they follow the change. The elder branch stays at 0.254. Check both profiles for hair crossing the ear and a gap where the clasp forks. Try **Woman** and **Man**. Leave the grey skin and amber accents unchanged while comparing shape.

Measure the result without a browser. This prints the outer X extent of the unposed head in world and portrait detail. In version 0.30.0 both read about `0.2741` before and `0.2621` after. The slight extra width comes from surface detail.

```sh
node --input-type=module <<'JS'
import { createActor } from './src/render/actors/actors.js'
const actor = createActor('mage')
try {
  for (const portrait of [false, true]) {
    actor.animate(0, 0, { appearance: 'woman', darkElf: true, portrait })
    const mesh = actor.root.getObjectByName('mageHead')
    mesh.geometry.computeBoundingBox()
    console.log(portrait ? 'portrait' : 'world', mesh.geometry.boundingBox.max.x.toFixed(4))
  }
} finally {
  actor.dispose()
}
JS
node --test tests/appearance.test.js tests/likeness.test.js tests/people.test.js
```

## 2. Open the laurel engraving on one breastplate

Pause solo play and open **Combat Codex → Tempest → View attack**. This [demonstration](../../src/client/codex/field-codex.js#L42) wears armor 5 even if your own mage has starter gear. Drag to turn the model. Watch the chest when the staff rises.

Find `cuirass` in [cuirass.js, line 33](../../src/render/actors/cuirass.js#L33). Each plate, rivet and leaf uses the same curved surface called `layer`. The value `sweep` controls how far the paired leaves open across that surface. It is a fraction of the plate profile.

```diff
-      const sweep = tier === 5 || tier === 7 ? 0.145 : 0.082
+      const sweep = tier === 5 ? 0.172 : tier === 7 ? 0.145 : 0.082
```

Tier 5 gains a wider fan around each rivet. Tier 7 keeps its original sweep. Compare the reflected brass edge from the front and at a grazing angle. The leaves should clear the rolled rim, stay attached as the torso twists and avoid flickering where two surfaces meet. Keep the dark recess behind the metal. Increasing emission would wash out that depth.

```sh
node --test tests/wardrobe.test.js tests/surface-detail.test.js
```

## 3. Give Meridian Observatory four compass marks

Use the world map (`M`) to find **Alderwick** and follow the guide to **Meridian Observatory**. Enter with the interaction key (`T`). Look down at the twelve glowing diamonds around the central instrument. Toggle the camera with `U` to check the floor from a lower angle.

In [interiors.js, line 398](../../src/render/world/interiors.js#L398), find `observatory` and the branch `if (j % 8 === 0)`. The floor has 96 divisions. Every eighth division has a diamond. Every twenty-fourth division is a quarter turn.

```diff
-      box('glow', ice, sin(a) * 7.83, 0.19, cos(a) * 7.83, 0.43, 0.015, 0.43, a + PI / 4)
+      const size = j % 24 === 0 ? 0.53 : 0.29
+      box('glow', ice, sin(a) * 7.83, 0.19, cos(a) * 7.83, size, 0.015, size, a + PI / 4)
```

The [box builder](../../src/render/world/masonry.js#L324) takes a material, tint, centre, width, height, depth and rotation. Only width and depth change. Count four large and eight small ice-blue diamonds. Each should sit inside its bronze backing. Walk from the chart to the prism and telescope, then leave and re-enter. Check that the marks remain aligned and the quest targets stay reachable.

The room builder already places its origin at `hall.cx`. Use local X and Z here. For a solid prop, update the matching rectangle or circle in [houses.js](../../src/world/houses.js#L17) and check [quest coordinates](../../src/world/stories.js) as well. A visible mesh alone cannot block a player. These shallow inlays need no new obstacle.

```sh
node --test tests/houses.test.js tests/doors.test.js
```

## 4. Settle the wrist after Fireball

Open **Combat Codex → Your mage → Fireball**. Choose **½ speed**, drag to a three-quarter view and use **Replay cast**. Pick a fixed point behind the tip so you can judge its sideways travel. Check normal speed too.

In [choreography.js, line 45](../../src/render/motion/choreography.js#L45), find the Fireball row in `recovery`. Its first three numbers move the staff hand right, up and forward. The fourth rolls the wrist.

```diff
-  [0.083, -0.062, 0.039, 0.194], // Fireball carries the throw forward
+  [0.083, -0.062, 0.039, 0.126], // Fireball carries the throw forward
```

This reduces the roll by about 3.9 degrees before blending. The solver bends the elbow to reach the hand target. A small wrist turn moves the end of a long staff much farther than the grip. Watch the elbow, the shaft near the cheek and the return to idle.

The incoming `cast` value counts down from 1 to 0. [Casting motion](../../src/render/motion/choreography.js#L126) uses elapsed fraction `t = 1 - cast` within that range. The roll uses `lag`, which starts at 49% of the [451 ms gesture](../../src/core/spell-duration.js) and peaks at 67.5%. Keep the release targets in `marks` and the simulation's damage rules intact.

For a precise comparison, follow the [frame sampling test](../../tests/choreography.test.js#L14). At 120 frames per second, sample frames 21 and 36 after the cast begins. With the same [breathing phase](../../src/render/actors/actors.js#L2605), the tip should match at 175 ms and follow a different arc at 300 ms. Each new actor starts at a random phase, so two live previews can vary slightly.

```sh
node --test tests/choreography.test.js tests/duel-motion.test.js
```

## When a part moves unexpectedly

| Symptom | First check |
|---|---|
| An ornament follows the hips | Check the spelling against [the rig](../../src/render/actors/actors.js#L63) before building the mesh. `hand1` ends in the digit one. An unknown name such as `handI` can become joint index zero when written to the byte array. A later bounds check will accept zero. |
| A seam stretches through a joint | [Suit.grid](../../src/render/actors/actors.js#L208) turns `['spine', 'head', 0.25]` into weights 0.75 and 0.25. With a third influence the first weight becomes `1 - t - u`. Use finite, nonnegative weights that sum to one. The fourth slot stays zero. |
| A change to a braid bends a bow | The mage uses `fin1` and `fin-1` for the braid. The archer uses those names for the bow. Scope edits to the correct rig. |
| A spell starts beside the staff | Check the [tip attachment](../../src/render/actors/actors.js#L2584) under `hand1`. Its mage offset is `(0, 1.095, 0.022)` in hand space. If the staff changes length, check the socket and [projectile handoff](../../src/render/view.js#L1417) together. |
| A second player inherits your edit | Actors share [cached geometry](../../src/render/actors/pattern-cache.js). Put motion on each actor's bones. For a permanent shape variant, include its inputs in the cache key and release the actor through `dispose()`. |

For a change you plan to keep, record the view, lighting and equipment with the before and after images. Check a narrow screen and a distant player as well. Use [frame timing](frame-time.md) if you added geometry or materials. Stop the local server with Ctrl+C.
