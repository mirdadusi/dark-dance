---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# How a frame reaches the screen

A display refreshing 60 times a second has about 16.7 ms between pictures. A single 100 ms pause holds the old picture for six refreshes. An average near 60 can hide that pause. Start by asking whether the *pictures* are arriving late, whether movement *inside* the pictures is uneven, or whether the local picture is waiting for the server.

## Reproduce the problem

In a fresh local profile join the shared realm and stand at the starting point. Turn the camera all the way around, walk in a straight line and cast a spell. Repeat once. Open **Menu → Settings**. The recent-play line reports the preceding five seconds of play, the slowest interval and current 3D buffer size. A very short session needs half a second of samples first. Pauses and background intervals are excluded. [The sampler](../../src/client/frame-report.js) keeps up to 1,200 durations in memory and sends nothing. Compare the same camera path with adaptive resolution off before attributing an improvement to a faster shader.

Run the paired test on an otherwise idle machine. Use the same browser build and power mode. Run one command at a time. Use an installed WebKit Playwright launcher via `WEBKIT_BIN` to repeat the run. `FIXED_QUALITY=1` requests Balanced without adaptive changes. No remote login is used.

```sh
df -h .
npm run build
npm run profile:frames -- mac
npm run profile:frames -- tablet
npm run profile:frames -- phone
node tests/controls-browser.mjs
node tests/cache-browser.mjs
```

[The profiler](../../tests/frame-profile.mjs) runs an isolated loopback server and signs in one disposable account. It observes game WebGL draws from the browser, including shadow and post-processing passes. It records wall time to the HUD, arrival, standing, moving and casting, then a straight walk. Each three-number array gives the median, 95th percentile and maximum. The foliage cutaway uniform follows the mage. Changes in its horizontal coordinates divided by time give an independent speed estimate. Read the straight segment for that comparison. On turning frames the HUD and the camera can be sampled at different points in an animation callback. A scene without that shader can omit speed observations. Instrumentation has a cost. Treat these numbers as comparative measurements, never universal frame limits. [Review the data](../evidence/steady-stride.md).

## Locate the wait

| Symptom | First place to check | How to narrow it down |
| --- | --- | --- |
| The landscape jumps while the frame rate stays high | [Presentation](../../src/render/presentation.js) and [delivery](../../src/rooms.js) | Compare a solo walk with the same online path. Inspect frame-to-frame distance. |
| A slow first turn or spell | [Scene](../../src/render/view.js), [film](../../src/render/motion/film.js), [materials](../../src/render/world/masonry.js) | Look for a shader link, texture upload or a new geometry allocation during that frame. Repeat the same turn. |
| The display slows with a large window | [Pixel limits](../../src/client/mobile-runtime.js) and [shadows](../../src/render/frame-budget.js) | Check buffer area and shadow passes at fixed settings. The HUD has a separate budget. |
| Buildings or crowds become slow | [Architecture](../../src/render/world/architecture.js), [actors](../../src/render/actors/actors.js), [terrain](../../src/render/terrain-cache.js) | Compare the first approach, walking back and forth at the edge, and revisiting after a long trip. |
| Input sticks or zoom jumps | [Controls](../../src/client/controls.js) and [HUD](../../src/client/styles/hud.css) | Test one finger, simultaneous contacts, pointer cancellation and a background round trip. |
| A repeat visit downloads a texture again | [Static responses](../../src/server/static-site.js) and [worker](../../public/vale-worker.js) | Distinguish a 304 with no body from a 200. Check the URL, headers and scope. Preserve the player's saved data. |

### Timing and authority

The [simulation](../../src/core/sim.js) on the [server clock](../../src/server/realm-clock.js) advances in 50 ms steps. An ordinary shared session receives up to 20 updates per second. Above 128 connected players the server can combine two or more ticks. A 60 Hz display usually draws three frames per update. Damping toward a fixed sample makes one large step followed by two short ones, even on a perfect network.

[DD-049](../requirements/DD-049-motion.md) separates display coordinates from collision coordinates. On each new snapshot measure distance between confirmed points divided by the server time difference. Use this speed to choose how long it takes to finish the remaining segment from the last drawn point. Start moving with a small buffer, clamp catch-up, and stop at the newest confirmed point. Large jumps, rewinds and long gaps snap. The same horizontal point drives the local camera and mage. Other actors and missiles own separate tracks that disappear with them. Solo keeps its own simulation loop. Spell costs, target selection, hit events, boss deadlines and saves never read the display track. This adds a short visual delay. It cannot recover missing packets or remove network latency.

### Spend the frame where it shows

[DD-050](../requirements/DD-050-displays.md) keeps the 3D scale at the smallest of the selected tier, device pixel ratio and the square root of the pixel budget divided by CSS area. The square root matters because both dimensions change. The label canvas gets up to 2× and four million pixels. CSS targets and the input ray remain in viewport coordinates.

| Tier | Desktop pixels, millions | Mobile pixels, millions | Shadow depth side, desktop / mobile |
| --- | ---: | ---: | --- |
| Temporary fallback | 0.76 | 0.54 | Off |
| Low | 1.18 | 0.81 | Off |
| Balanced | 2 | 1.35 | 1024 |
| High | 3.2 | 2.1 | 1536 / 1024 |
| Ultra | 6 | 3 | 2048 |

Adaptive resolution defaults on. Two seconds of samples can lower a tier below 43 fps at Balanced and above, below 32 at Low, or after four frames over 50 ms. Steady 30 Hz pacing can hold Balanced. Allow three seconds to settle after a change. Four consecutive smooth windows at 54 fps or higher allow a step back up to the saved ceiling. A background gap resets the sample window. The desktop film pass retains its HDR targets while resizing within High. The mobile path renders directly. Size changes coalesce into the next animation frame.

[DD-051](../requirements/DD-051-lights.md) reuses the depth image from the light between updates. Balanced and High refresh shadows about 30 times per second, immediately on cuts and after resizing. Ultra refreshes every frame. This trades fine shadow motion for headroom. The colour pass, foot planting, attack cues and light directions run each frame. A distant torch skips ember animation and upload. The visible batch uploads only the active range.

The [mesh builder](../../src/render/actors/mesh-buffer.js) fills reusable typed arrays and copies finished data into the model. The [pattern cache](../../src/render/actors/pattern-cache.js) tracks active owners separately from a 16 MiB least-recently-used allowance for spare mesh buffers. That allowance excludes active models, textures, scratch buffers and WebGL overhead. Preserve all bone indices, normal directions and UVs when changing packing. Use [actor tests](../../tests/actors-frame.test.js) for variable frame rates and [the trail sampler](../../src/render/spells/weapon-trail.js) for the 150 ms weapon trail. The shader filters tiny surface markings using their projected size. Review close-ups and distant movement together.

### Storage and controls

For [DD-052](../requirements/DD-052-bundles.md), retain only small fingerprinted public assets when the reverse proxy replaces the origin's immutable policy with revalidation. The scope-specific bucket has room for 32 files of at most 1 MiB each. Normal direct hosts can use their HTTP cache. Mutable art needs a content validator, and navigation still goes to the network. The worker does not make the realm playable offline. A previous worker may control an existing tab until the last old tab closes. See [platforms](platforms.md).

For [DD-053](../requirements/DD-053-handling.md), trace each pointer by its ID. Pinching on the world changes zoom by the logarithm of the ratio of successive distances. A pair of small changes composes like one large change. The stick and held spells own independent pointers. Cache the stick rectangle at capture and release everything on cancellation or loss of focus. Defer the expensive terrain ray until a position is needed. Verify thumb reach on real devices, especially with a case, a display cutout or a connected trackpad.
