---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Sharing the exact ground height in a frame

[DD-050](../requirements/DD-050-displays.md) covers the same view at different display settings. Terrain detail, actor posture, water effects and the camera must agree while a mage crosses a stream, climbs stairs or rides the wind. Repeating the terrain formula for every use costs CPU time on both a tablet and a desktop.

## What to preserve

Take the raw ground height at the current smoothed horizontal camera target once per frame. Share it through the scenery update. Use the raw number for sightlines and foot ripples. The wind lift and vertical camera smoothing apply later. They must never change where a rock blocks the view or where a foot disturbs water.

An actor can reuse that sample only at the identical pair of coordinates. A player walking ahead of the camera or a remote mage between updates needs one fresh terrain sample at the displayed position. In outdoor water the mage’s ground floor is −0.73 m and a monster’s is −0.43 m. Interior floors retain their exact height. Apply wind lift once, then let the existing animation add the jump after interpolation. A scratch vector belongs to one view. No actor, warning or spell may retain it.

## Follow the calculation

1. [The view](../../src/render/view.js) computes `groundY` after smoothing the horizontal target. The camera adds wind lift separately. [Actor placement](../../src/render/ground-sampling.js) writes the destination into one reusable vector. Interpolation copies the result into the actor’s own position before another actor uses the scratch space.
2. [The realm](../../src/render/realm.js) supplies the raw height to [waystones](../../src/render/world/waystones.js), [waterfalls and current](../../src/render/world/cascade.js), [the forest](../../src/render/world/wilds.js), [architecture](../../src/render/world/architecture.js) and ruins. The original 1.08 m sightline offset and −0.4 m ripple threshold still apply. A direct component call outside the frame loop can still sample its own ground.
3. [Terrain routing](../../src/world/terrain.js) selects a different surface in a castle, dungeon or expedition. The forest uses mainland terrain directly. Share its sample only within the mainland boundary. Keep each terrain vertex, foot probe, distant boss and camera collision probe at its own coordinates.

## Verification on 25 December 2026 UTC

The original placement calculation failed the scratch vector and height reuse checks. The [regression tests](../../tests/ground-sampling.test.js) now exercise an exact match, a displacement of one machine epsilon, water depths, interior floors, both wind directions and interpolation. A separate water test checks the pulse coordinates, spacing and interval. All 26 focused checks passed on the development Mac.

Run the following command in Bash.

```bash
node --test --test-concurrency=1 tests/{ground-sampling,world-cover,terrain-pressure,camera,scenery,cascade}.test.js
```

For a call-count comparison, start with the [terrain fixture](../../tests/terrain-pressure.test.js) and its substitute canvas. Set the horizontal target to (−125.25, 0.02), use a clear sky, advance four frames and count entries to `terrainHeight` at that exact point. On the measured frame, call `height(x, z)` once for the view and pass that result as the final argument to `update(x, z, 0.2, world, null, hero, air, undefined, groundY)`. Exclude other coordinates and actor updates. Repeat at quality 0.75 and 2. A temporary Node module hook counted the calls in the isolated process.

| Scenery and view at one point | 0.33.6 | 0.34.0 |
| --- | ---: | ---: |
| Mobile, quality 0.75 | 6 | 1 |
| Desktop, quality 2 | 6 | 1 |

This comparison measures repeated CPU work. It does not estimate the effect on frame rate. The exercise used no physical tablet or GPU. No terrain resolution, texture, animation rate or quality threshold changed here.
