---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Keeping a street and its shadows intact · 0.34.1

[DD-050](../requirements/DD-050-displays.md) requires the same visible masonry at the selected quality. A whole district can share a single stone mesh. One tower entering the picture used to submit the full high-detail wall, including the street behind the camera. A shadow cast into the picture from that street must still reach the ground.

## How to follow a frame

1. [Architecture](../../src/render/world/architecture.js) selects the static, translated root meshes with a plot attribute and at least 3,072 indices. Moving doors, residents, orreries, lights and nested assemblies bypass this calculation. A separate [ruin fade](../../src/render/world/ruin-sightlines.js) needs its original full index offsets.
2. During sliced loading, [the visibility selector](../../src/render/world/visibility.js) builds an axis-aligned world box around each run of 24 masonry triangles, previously 48. Every box includes its final partial run and 0.1 m of padding on all sides. Compact columns and original columns have independent bounds. New boxes and the two lists of run numbers take extra preparation time and memory. Reuse them on every turn.
3. At full detail, search from both ends of a material until the first and last box touching the player's view. Move the draw range only. Keep the gaps in between to avoid rewriting the full buffer. The original owner temporarily restores all indices for Three's shadow draw, including when the player's range is empty. The next hook restores the player's range for the blended facade. On a Three upgrade check that `WebGLShadowMap` still calls both hooks around `renderBufferDirect` even with zero visible indices.
4. A compact draw can combine separate runs in the original order. Test each box against both the eye and the current directional light volume from [the realm](../../src/render/realm.js). The same conservative union protects meshes with existing shadow hooks. If the light volume is missing while shadows are enabled, retain all casters. Skip unchanged output slots and merge dirty slots with any pending transfer. A cut, a delayed upload or changing detail must restore the correct indices immediately.

## Evidence on 25 December 2026 UTC

The selector also remembers the exact camera projection multiplied by the inverse world transform. Reuse a result when the same view revision and topology recur. A light and eye union has no reusable revision because the light can move during a stationary shot. A compact frame with nothing in either volume must stay empty during the shadow pass, even when the previous buffer still holds the full topology. Consecutive changed slots share one native typed-array copy. See the [timing and image comparison](../evidence/visibility-0341.md).

The original selector failed both the full topology and delayed transfer examples. The [focused tests](../../tests/scenery-visibility.test.js) now exercise shadow overrides, camera cuts, empty ranges, custom hooks and compact switches. A seeded sequence of 512 cuts delays simulated uploads for up to three frames, comparing submitted indices with a fresh selection. All 26 checks passed with the actor visibility, scenery, terrain pressure, palace and cover suites.

```bash
node --test tests/{actor-visibility,scenery-visibility,scenery,terrain-pressure,palaces,world-cover}.test.js
node tests/scenery-replay.mjs
```

Replay the [same Node fixture](../../tests/scenery-replay.mjs) on 0.34.0 at `2ba1a10` and 0.34.1. Start in Rookhaven at (−24, 7), move west 0.2 m per frame and turn 4.5 degrees per frame. Exclude one warm-up frame. Sum 80 frames of root masonry inside the camera's mesh bounds. Count one potential draw per nonempty range. Exclude actors, blended copies, shadows and initial buffer creation from this table.

| Profile | Main triangles before → after | Draws before → after | Index transfers before → after | Requested bytes before → after |
| --- | ---: | ---: | ---: | ---: |
| Low mobile | 2,548,972 → 2,326,704 | 1,826 → 1,808 | 589 → 645 | 10,850,448 → 7,883,304 |
| Ultra desktop | 5,334,552 → 4,177,296 | 1,893 → 1,834 | 0 → 0 | 0 → 0 |

Low reduced submitted masonry triangles by 8.7% and requested 27.3% fewer index bytes over 56 more transfers. Ultra reduced triangles by 21.7% without requesting an index upload. The fixture invoked the shadow hooks 1,680 times on Ultra. All original indices and ranges were available for the light, including 66 cases with an empty eye range. This CPU replay measures work selected by the renderer. Real driver cost, frame time and physical tablet performance require separate measurements.
