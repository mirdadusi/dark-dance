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

## First tile beyond a landing · 0.34.6

The [map route](../../tests/travel-profile.mjs) can prepare all eight inner tiles at Veilfall and still have to calculate a ninth on the first frame. From the waystone at (26, −139) the nearest missing tile beyond the landing has indices (−1, −6). Its eastern edge lies 26 m from the player, inside the urgent band. Calculating it locally samples another 1,849 vertices in the same frame as the arriving actors and scenery.

Once a distant preview has prepared the inner landing, the cache gives pending local work first choice of the four worker slots. It offers remaining slots to the nearest missing tiles below 38 m, ahead of routine town speculation. This last step queues raw arrays only. It never waits, reserves a mesh, publishes a tile or extends the 32 ms wait budget. A ready reply replaces the local calculation when that tile reaches the front of the live queue. A missed reply leaves the ordinary synchronous fallback in charge. A new destination or a cancelled preview releases optional work even if a town happens to reserve the same tile. Arrival itself retains valid replies in the new local catchment.

The [DD-054 example](../../tests/terrain-steps.js) starts with 32 Sanctuary tiles and no town speculation. The eight inner Veilfall meshes raise this to 40. Four timely replies leave it at 40 until travel. The old cache had no prepared data for (−1, −6). The new cache consumes the first reply immediately on arrival. The [route test](../../tests/terrain-cache.test.js) also runs with the production list of popular waystones and compares every key and visibility flag after each preview and each of the first four frames. The no-worker path and the timely-reply path matched throughout both waterfalls and both Sanctuary returns.

On 25 December 2026 a separate local replay compared [0.34.5](https://github.com/mirdadusi/velthrain/commit/aea101b) and 0.34.6 using the production list, a worker stub resolving each request in a microtask and 80 updates per stop. Each preview ended with 42 meshes in both versions.

| Four-stop replay | 0.34.5 | 0.34.6 |
| --- | ---: | ---: |
| Local tile calculations on the first frame, summed over four crossings | 4 | 0 |
| Tile requests during preview, in order from Sanctuary to Veilfall, back, Wyrmwater, back | 8 / 0 / 8 / 0 | 12 / 4 / 12 / 4 |
| Total worker requests across previews and 80 frames per stop | 102 | 106 |

Each additional worker calculation replaced a foreground calculation on that route. Cancelling a trip can waste speculative work. A busy phone may finish fewer tiles before the crossing. These are counts from a scheduler replay. Use the [travel profiler](../guide/frame-time.md#measure-crossings-and-returns) for browser timing and repeat on the actual device before claiming a frame-rate change.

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
