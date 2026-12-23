---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Standing water in the Vale

[DD-072](../requirements/DD-072-puddles.md) addresses a shallow roadside puddle that looked like a fast stream. The previous renderer applied up to 31 mm of wave displacement and rolling foam to every wet triangle. Around (3, −12), that displacement was almost the full depth of the puddle.

## Where a current belongs

When a landscape tile loads, [the water mesh](../../src/render/world/cascade.js) copies the terrain positions and stores three values per vertex in `channel`.

| Component | Meaning | Use |
| --- | --- | --- |
| x | Water level of −0.42 m minus the bed height | Fade the shallows so the ground shows through. |
| y | Signed distance along X from the river centre at this Z | Keep texture coordinates aligned with the bends. |
| z | Current strength from 0 to 1 | Scale waves, foam, turbulence and downstream drift. |

Use the 1.6–4.7 m bank transition from [naturalHeight](../../src/world/terrain.js). Include the wider [plunge pools](../../src/world/fallbanks.js) around both waterfall impacts. Fade the current from zero at 1.5 cm depth to its local maximum at 22 cm. Depth alone would give a deep pond a current.

The shader interpolates strength across triangles. Scale the amplitude of moving waves and leave their clock alone. Multiplying elapsed time by a varying speed would stretch the texture at the banks during long sessions. The extra strength value costs four bytes per water vertex. The renderer reuses the same mesh, draw call and texture samples.

## Weather and footsteps

The [terrain material](../../src/render/realm.js) supplies the same rain intensity and detail setting to standing water and wet paving. Minimal weather skips extra rain motion. Sky reflections still follow daylight and the cloud deck. In still water, foot rings spread at 0.55 m/s around the impact and fade within 1.82 s. In the river they expand at 1.42 m/s and drift downstream.

This affects rendering only. The server still owns movement and water depth. Eirn tides, Selka floods and cavern channels use separate materials.

## Check in play

1. In the Vale, stop around (3, −12) and look down. The puddle should stay level. Walk across it, stop and watch the rings fade.
2. Compare the deeper pond near (54.5, −56) with the river at (22.5, 0). Check for current in the river and foam around the falls at (20, −150) and (21, 112).
3. During rain, switch weather detail to Minimal. Rain ripples should subside while the reflected sky remains visible.

Run `node --test --test-name-pattern=DD-072 tests/behaviour.test.js` to check the sampled water vertices. This test checks the geometry. To assess visual motion, hold the camera and lighting fixed and compare the same patch over several frames.
