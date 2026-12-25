---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Terrain during startup and travel

[DD-054](../requirements/DD-054-streaming.md) requires continuous ground during exploration. The first live frame after a crossing must draw the ground under the mage even if the device worker has never replied. Startup and a map preview have time to accept prepared buffers before falling back to the same calculations locally.

## What stays in the scene

The [cache](../../src/render/terrain-cache.js) reserves the full 56 m catchment before explicit destinations and then common waystones. It holds at most 42 finished meshes including hidden ones. Count distances from the nearest point of each 24 m square to the last planned position. Replan on travel selection or when either horizontal coordinate changes by more than 2 m. The [renderer](../../src/render/realm.js) releases both the ground and its river geometry on eviction.

| Distance | Live frame policy |
| --- | --- |
| Below 23 m | Complete every missing tile now. A local generator already in progress can finish without restarting. |
| 23 m to below 38 m | Complete one additional urgent tile. |
| 38 m to below 46 m | Publish a finished visible tile or spend one local slice. |
| 46 m and beyond | Keep the mesh hidden. A selected pending preload may defer up to four frames before local work begins. |

After covering the inner 23 m, the frame spends at most one more tile or slice across the remaining bands. A cold crossing submits new worker jobs after that foreground pass. When all the landing tiles are visible the live patch takes ownership. Its old preview can no longer displace the next set of common waystones. The return-door test covers this even when a room prompts the same landing twice. The separate staging area holds at most four pending or ready data sets. Each uses the original 43 × 43 vertex grid, normals, texture coordinates, terrain weights and the two compact index arrays from [terrain data](../../src/render/terrain-data.js). The common full-detail index grid, waterline, edges and collision rules are unchanged.

## When a worker is busy

A plain generator yield can resume in the same browser task. [The slice runner](../../src/render/slices.js) recognises an explicit wait for a worker reply and resumes through its cancellation check on settlement or timeout. All tiles for one startup or preview share a **32 ms deadline** from the first wait. This limits the time requested for replies. A busy browser can deliver a timer later. Synchronous callers can drain the generator immediately. Rejection, a missing worker or an expired wait selects the local sliced builder for any still missing data.

The [realm preview](../../src/render/realm.js) advances buildings and trees while terrain waits. If every worker slot is occupied, a new destination can displace an outer preload while preserving underfoot jobs. The [device queue](../../src/client/world-jobs.js) still serves routes ahead of queued tiles. Each response belongs to its original cache entry. A foreground build, retarget or cancellation can retire that entry, even when the player next selects a cached destination. Revisiting the same coordinates creates a separate request. Leaving the realm closes unfinished preview generators and releases speculative jobs, including those for popular destinations. A worker already calculating one tile can finish, but a retired answer cannot publish a mesh.

## Reproduce the work counts

Run from the root of the game checkout.

```bash
node --test --test-name-pattern=DD-054 tests/behaviour.test.js
node --test --test-concurrency=1 tests/{terrain-cache,world-worker,streaming,camera,loading,terrain-pressure}.test.js
```

The [next-turn test](../../tests/terrain-cache.test.js) fixes the scheduler clock and sends one job at a time through the production queue. A simulated worker returns [real tile buffers](../../src/client/world-preparation.js) in a microtask. Prepare (12, 12) and then preview (252, 252). Check nine visible tiles and nine hidden ones against the local builder, including all six arrays. For the before measurement, run that fixture with the cache and slice runner from revision `058a3df` in an isolated checkout. The baseline intentionally fails the zero-local-build assertion after printing its counts.

| Scheduling check | 0.34.2 | 0.34.3 |
| --- | ---: | ---: |
| Local terrain builds for the 18 published meshes | 18 | 0 |
| Vertex samples on the local fallback path | 33,282 | 0 |
| Worker calculations including lookahead | 5 | 23 |
| Requests submitted during the first live cut at (0, 0) | 9 | 4 |
| Tiles started for the interrupted northwest square | 2 | 1 |
| Local meshes after 250 stationary frames with a silent worker | 16 | 32 |

The last three rows use separate fixtures. The 18-mesh comparison still calculated **23 tiles in total** in each version. The change moved work off the local fallback path in this schedule. The simulation does not measure a device's worker startup, CPU parallelism, GPU uploads, travel latency or frame rate. The [worker transfer tests](../../tests/world-worker.test.js) separately verify the six transferred arrays in a Node thread. Use the [frame guide](../guide/frame-time.md) for device measurements.
