---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# First visits and return trips · 0.34.3

On 25 December 2026 UTC we compared the [0.34.2 source](https://github.com/mirdadusi/velthrain/commit/058a3df) and its production bundle `index-ojwXY2b0.js` with `index-CTfUXYFb.js`. [Worker reuse](../design/terrain-streaming.md) and [smaller construction steps](../design/hall-lifetime.md) reduce work on the main thread. The [travel changes](../design/travel-preparation.md) preserve full geometry. **A first trip can still hitch.** The measurements below separate construction, browser callbacks and actual WebGL submissions.

## What failed before the change

The new [terrain fixtures](../../tests/terrain-cache.test.js) exposed duplicate builds, work that survived retargeting and hidden tiles that could wait indefinitely. The [crossing examples](../../tests/crossing-steps.js) cover an abandoned generator, a repeated stair preview without spending a scroll and a shader that returns after a room is gone. [Room tests](../../tests/masonry-lifetime.test.js) exposed an older queued preview taking over from a newer one and incomplete builds holding resources. A return-door test caught a completed preview reserving terrain at the expense of common waystones.

The first detached shader samples omitted position and normal attributes. Ten additional programs linked ahead of travel but all 16 original links still happened at Veilfall. [Matching the attribute layout](../../tests/world-cover.test.js) with zero vertices fixed that mismatch. The live draw uses the same material objects as the samples.

## Construction and fidelity

Each row compares five local Node trials. Times are milliseconds. The middle column is the median of each trial's largest step. Cave samples time browser-style task slices, waterfall samples time individual generator calls. Neither includes a graphics driver. Treat differences as observations on this machine. The cave replay runs the reference first in one process. Waterfall sites and builds use separate fresh processes.

| Location | Median generator work, old → new | Median largest step, old → new | Largest observed step, old → new | Vertices |
| --- | ---: | ---: | ---: | ---: |
| The Glass Hollow | 63.55 → 40.98 | 7.64 → 3.53 | 14.93 → 3.70 | 183,425 |
| Cinderdeep | 60.17 → 45.67 | 6.95 → 4.06 | 7.61 → 4.50 | 181,328 |
| Veilfall | 19.83 → 14.80 | 2.39 → 1.16 | 5.06 → 6.03 | 78,709 |
| Wyrmwater | 24.38 → 22.76 | 3.18 → 1.21 | 5.88 → 4.05 | 93,593 |

[Both caves](../../tests/cavern-profile.mjs) and [both waterfalls](../../tests/falls-profile.mjs) matched their previous geometry digests, including the coloured cavern batches, normals, indices and the tested bank cutaway. Veilfall's worst individual step increased despite its lower median. [All ten large halls](../design/hall-lifetime.md) matched the separate local buffer comparison. The largest uninterrupted batch at Castle Veyr dropped from 5,154 to 669 transforms. The next-turn worker fixture published the same 18 terrain meshes with zero local builds in place of 18, while both versions calculated 23 tiles including lookahead. Real workers may miss the shared 32 ms deadline. Live ground has a synchronous fallback.

The [visual comparison](../../tests/visibility-browser.mjs) passed seven views per setting with identical draw and triangle counts, rig counts and matrix walks. Maximum differing pixels were 34 of 406,068 on Low and 189 of 5,184,000 on Ultra. The [separate allocation route](../../tests/asset-budget-browser.mjs) retained the same final texture and geometry storage and encoded artwork bytes on each profile. Peak requested texture and geometry bytes were 61,623,244 and 36,785,598 on Low and 156,962,148 and 46,654,780 on Ultra. These are WebGL request counts in bytes. They exclude driver overhead.

## Five hundred room visits

The [room replay](../../tests/streaming-profile.mjs) visited both castles, both crypts and all six Abyss floors on each of 50 laps. Before every visit it started and abandoned another preview. On alternate laps the traveller arrived after only one preparation step. Exactly one large room was attached at every stop. We tracked disposal of one private batch per visited room without holding references to discarded rooms.

| Lap | Arrivals | Disposed room samples | Process heap plus array buffers after collection |
| ---: | ---: | ---: | ---: |
| 1 | 10 | 8 | 37.38 MiB |
| 10 | 100 | 98 | 37.85 MiB |
| 20 | 200 | 198 | 38.24 MiB |
| 30 | 300 | 298 | 38.15 MiB |
| 40 | 400 | 398 | 38.15 MiB |
| 50 | 500 | 498 | 38.18 MiB |

Two completed rooms remained cached. The largest of the 50 readings was 38.29 MiB. This is a local Node process with explicit garbage collection, stub textures, no GPU and no live network. The counts test ownership. They cannot establish a device memory ceiling or absence of all leaks.

## Sudden arrivals

The [production travel harness](../../tests/travel-profile.mjs) uses a loopback server and a synthetic mage. It sends real packed v2 states with no ongoing simulation or real player traffic. Each lap visits 16 stops including Rookhaven, the Cathedral, Alderwick, the Observatory, both crypts, Veilfall, the Glass Hollow and returns. Each stop checks the HUD, relevant door prompt, resolution and actual realm draw submissions. A new browser session starts each profile. The graphics driver's cache can survive browser restarts.

Chrome 159.0.8154.113 used ANGLE Metal on an Apple M2 Pro throughout. Ultra drew 2880 × 1800 with multisampling. The Redmi profile emulated a touch browser at 1097 × 659 CSS pixels, DPR 1.75, fixed Low, 822 × 494 drawing buffer. Neither changed resolution during the run. **The physical Redmi Pad SE, Android WebView and sustained thermal behavior remain open.**

| Profile and build | Largest callback gap by lap, ms | Largest gap between draw submissions by lap, ms | New links by lap | Live buffers at lap end |
| --- | --- | --- | --- | --- |
| Mac Ultra 0.34.2 | 100 / 33.4 / 33.3 | 68.7 / 45.3 / 43.3 | 19 / 0 / 0 | 1351 / 1351 / 1351 |
| Mac Ultra 0.34.3 | 66.7 / 33.4 / 33.4 | 93.4 / 54.5 / 52.7 | 13 / 0 / 0 | 1331 / 1331 / 1331 |
| Tablet Low 0.34.2 | 99.9 / 16.8 / 16.8 | 82.6 / 33.4 / 33.0 | 21 / 0 / 0 | 1271 / 1279 / 1279 |
| Tablet Low 0.34.3 | 66.6 / 16.8 / 16.8 | 86.1 / 38.6 / 38.9 | 15 / 0 / 0 | 1251 / 1259 / 1259 |

The candidate kept p95 callback intervals at or below 16.8 ms and had zero intervals of 250 ms or longer across 96 stops. These short circuits cannot rule out a rare freeze. A separate exploratory reference run saw roughly 667 ms at Veilfall before the paired tests. We did not reproduce that outlier under controlled conditions.

First-visit Veilfall links fell from 16 to 10 on both profiles. Ten links moved into the initial outdoor period, so total links through the end of lap one rose by four, including variants for faded banks. Repeats required no further links. The last lap created and explicitly deleted the same number of buffers on each device. Final counts were 20 lower per profile. Peak counts over the three laps increased from 1496 to 1506 on Mac and 1332 to 1338 on Low. Counts alone cannot establish memory use or rule out leaks.

## Checking the first visit again

We repeated a fresh 16-stop lap per build and profile with the **candidate first**. This changes run order without changing the route, camera or settings. Each cell gives the first comparison, then the reversed-order comparison. Times are milliseconds at Veilfall.

| Profile and build | State received to first draw | Largest callback gap | Largest draw gap |
| --- | ---: | ---: | ---: |
| Mac Ultra 0.34.2 | 65.2 / 84.0 | 100 / 99.9 | 68.7 / 87.8 |
| Mac Ultra 0.34.3 | 88.4 / 67.2 | 66.7 / 50.1 | 93.4 / 70.9 |
| Tablet Low 0.34.2 | 77.5 / 77.6 | 99.9 / 100 | 82.6 / 84.0 |
| Tablet Low 0.34.3 | 81.2 / 79.9 | 66.6 / 66.7 | 86.1 / 85.4 |

Callback gaps shortened in both orders. Mac draw gaps changed direction when we reversed the order. The tablet profile submitted its first draw slightly later in both comparisons. These runs do **not** establish faster first draws. A callback timestamp, the first submitted WebGL command and a completed picture are different events. The test does not force the GPU to finish. Keep arrival cost and the slower warm Sanctuary return on Mac under observation.

## Selecting a waystone on the map

The [map route](../guide/frame-time.md#measure-crossings-and-returns) opened the real atlas, focused a waystone for 350 ms, confirmed the command on the socket and received a synthetic state. We visited Veilfall and Wyrmwater from Sanctuary, returning after each. This uses keyboard focus on both profiles. The callback series includes the focus interval. Covered world draws are intentionally throttled by the menu, so the first submitted draw after the state is reported separately. We ran each pair in both orders.

| Profile and build | First Veilfall draw in ms | First Wyrmwater draw in ms | Longest callback gap over the four stops in ms | Links during route |
| --- | ---: | ---: | ---: | ---: |
| Mac Ultra 0.34.2 | 38.6 / 36.5 | 43.4 / 34.5 | 33.4 / 16.8 | 20 |
| Mac Ultra 0.34.3 | 41.1 / 42.2 | 42.1 / 41.5 | 149.9 / 33.3 | 10 |
| Tablet Low 0.34.2 | 51.9 / 54.9 | 36.8 / 35.8 | 83.3 / 66.6 | 20 |
| Tablet Low 0.34.3 | 55.7 / 60.6 | 31.1 / 35.8 | 50.0 / 50.0 | 10 |

Ten links took place before map travel instead. Veilfall's first draw was 2.5–5.7 ms later in these comparisons. The largest Mac callback gap occurred on the first candidate visit to Veilfall. That sample also ran longer than usual, with 186 callbacks instead of about 92. The second visit in a fresh browser session did not reproduce that delay. Its cause is unresolved. Keep testing the full selection interval, including the menu, and measure on the actual device before changing the quality target.

## Short play profiles

[The gameplay profiler](../../tests/render-profile.mjs) ran against the production client and an isolated local realm. The active segments covered standing, walking roughly 14 m and casting eight times. The fourth segment opened and changed menus. All three profiles reported about 60 frames per second for each short active segment, with p95 intervals at or below 16.8 ms. This route does not include sudden location changes. A cached visit can still be slower, as the Mac sample shows.

| Profile | Submit to play, fresh / cached | Largest active interval | Largest menu interval |
| --- | ---: | ---: | ---: |
| Mac Ultra | 1238 / 1467 ms | 16.8 ms | 50 ms |
| Tablet Low | 1569 / 905 ms | 16.8 ms | 33.3 ms |
| Compact tablet at 658 × 395 | 1551 / 1399 ms | 16.8 ms | 33.2 ms |

## Release checks

All 1,190 Node tests passed, including 199 executable examples and the four vault checks. The [source map](../guide/source-map.md) covers 792 entries. Notices verified 186 asset paths and digests. Both [Ultra clarity checks](../../tests/ultra-clarity-browser.mjs) retained the 64,016-triangle hero, 2048-pixel shadows, environment lighting and multisampling with zero detected pinholes.

The [device worker browser check](../../tests/world-worker-browser.mjs) used its one local worker for 29 of 32 streamed tiles. The separate castle pathfinding sample matched the local route. Across 20 jobs, p95 submission cost was 0.1 ms with the worker and 8.3 ms inline. The worker's full p95 response took 14.1 ms versus 8.3 ms inline. This moves computation away from the render thread at a cost in response time. The [tablet menu check](../../tests/tablet-menus-browser.mjs) recorded 10–17 ms click-to-next-frame intervals across eight changes and no observed long tasks.

All 28 selected browser scripts passed. The selection covered atlas controls, lower dungeons, hunts, languages, long roads, shadows, device workers, returns, rivers, mobile ground tiles, menus, profiling, diagnostics, startup, controls, caching, Ultra detail, trees, landscape, monsters, doors, weather, sky lighting, multiplayer, the arena, safe areas, input response and reconnects. The [door journey](../../tests/doors-browser.mjs) completed street directions, Cathedral and Observatory objectives, mobile maps, and solo and shared save recovery.

The [lower-floor journey](../../tests/underking-browser.mjs) completed the Vesper battle, rewards, stairs and reload. The [river journeys](../../tests/echoes-browser.mjs) passed both quest hand-ins, cavern crossings and reloads. [Long roads](../../tests/long-roads-browser.mjs) covered the Cathedral, a castle, underground combat and four regions.

## Live rollout

The [0.34.3 source revision](https://github.com/mirdadusi/velthrain/commit/947dea21795451ac775b8798e755effb31814eb4) went live at [Relax → Velthrain](https://relax.inspaired.tech/velthrain/) on 25 December 2026 at 17:05 UTC. The hosting checkout rebuilt the same entry point, passed 1,190 game tests and 31 integration tests, and switched on an idle realm. All 100 files in the live web bundle matched the local build by SHA-256. The private snapshot verified before and after the switch. Roster, market and progress records matched. Keep the previous runtime and its private snapshot available for rollback under the hosting retention policy.

All three post-deployment checks were ready with zero failures, no alarms, no warnings and a 200-player limit. They sampled an idle host. No production load test or capacity increase was performed. The Relax menu linked to the game. A fresh Czech mobile browser session reached sign-in and reloaded 0.34.3 with the expected bundle, service worker and no HTTP failures or page exceptions. Both ground texture sizes matched the local files, and the worker cached and served the 397,502-byte mobile texture on repeat.

The release used local hardware and the confirmed included hosting allowance. No paid services, additional storage plans or CI runs were requested. Close and reopen the [installed client](../../mobile/README.md) online to receive the hosted game. The native wrappers remain at 0.32.0. There is no new store binary in this rollout.

## Reproduce

Use the installed dependencies and a separate 0.34.2 checkout with a matching production build at `$REFERENCE`. Run serially with an otherwise idle GPU. Keep reports local.

```sh
df -h .
npm run clean:preview
npm run build
HALL_LAPS=50 node --expose-gc tests/streaming-profile.mjs --halls
node tests/cavern-profile.mjs "$REFERENCE"
node tests/falls-profile.mjs "$REFERENCE"
node tests/visibility-browser.mjs "$REFERENCE"
node tests/asset-budget-browser.mjs "$REFERENCE"
for device in redmi mac compact
do
  npm run profile:render -- "$device" travel-$(date +%s)
done
for device in mac redmi
do
  ROUNDS=3 node tests/travel-profile.mjs "$device" "$REFERENCE/dist"
  ROUNDS=3 node tests/travel-profile.mjs "$device"
  ROUNDS=1 node tests/travel-profile.mjs "$device"
  ROUNDS=1 node tests/travel-profile.mjs "$device" "$REFERENCE/dist"
  MAP_HOLD_MS=350 ROUNDS=1 node tests/travel-profile.mjs "$device" "$REFERENCE/dist"
  MAP_HOLD_MS=350 ROUNDS=1 node tests/travel-profile.mjs "$device"
done
```

[Repeat on a tablet](../guide/frame-time.md#measure-one-minute-on-a-tablet) with the same graphics settings before and after the update. Check camera turns, a fast entry, backing away from a door, a return to the same floor and interrupted map selection. Record cold and warm runs separately. The [roadmap](../roadmap.md) retains the longer physical tests and the public limit of 200 simultaneous players.
