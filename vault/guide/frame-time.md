---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# How a frame reaches the screen

A display refreshing 60 times a second has about 16.7 ms between pictures. A single 100 ms pause holds the old picture for six refreshes. An average near 60 can hide that pause. Start by asking whether the *pictures* are arriving late, whether movement *inside* the pictures is uneven, or whether the local picture is waiting for the server.

## Reproduce the problem

Open [Game diagnostics](diagnostic-reports.md) before leaving the world for a chart of recent activity, loading times and world update gaps. The frame sampler stays local. A separate preview lets the player choose whether to submit one report on servers where this feature is enabled.

In a fresh local profile join the shared realm and stand at the starting point. Turn the camera all the way around, walk in a straight line and cast a spell. Repeat once. Open **Menu → Settings**. The first line reports up to five seconds of play, the slowest interval in that window and the current 3D buffer size. A very short session needs half a second of samples first. Pauses and background intervals are excluded. [The sampler](../../src/client/frame-report.js) keeps up to 1,200 durations in memory and sends nothing. Compare the same camera path with adaptive resolution off before attributing an improvement to a faster shader.

The last line identifies the active weather effects and averages the last 60 submitted frames. A triangle is one face handed to WebGL. Each draw is a request to render a batch of geometry. Shadows and film passes count too. The game loop time spans the update and draw submission, including any waits inside the graphics driver. GPU work can finish later. For example, 15 fps means around 67 ms between frames. If the loop reports 8 ms, the gap alone cannot tell you whether the device was waiting for the GPU, the compositor or something else. Keep the route, camera, thermal conditions and other controls constant and change one variable at a time.

The second line counts gameplay frame intervals of at least 250 ms and reports the longest interval since entering the world. That count survives opening Settings and resets on the next entry. The eight-character code next to the client version identifies the hosted build. The third line reports active play seconds and p95 and p99 frame intervals. A p95 of 33 ms means 95% of the sampled intervals rounded to 33 ms or less. A fixed 4 KiB histogram groups intervals of 1,023 ms or longer together. Check the maximum and freeze count too, because rare pauses can fall outside both percentiles. For an Android report, collect all three lines with the steps in the [closed-test record](../../mobile/play/closed-test-feedback.md). Avoid screenshots of account details or chat.

Run the paired test on an otherwise idle machine. Use the same browser build and power mode. Run one command at a time. Use an installed WebKit Playwright launcher via `WEBKIT_BIN` to repeat the run. `FIXED_QUALITY=1` requests Balanced without adaptive changes. No remote login is used.

```sh
df -h .
npm run build
npm run profile:frames -- mac
npm run profile:frames -- tablet
npm run profile:frames -- phone
FIXED_QUALITY=0.75 node tests/frame-profile.mjs landscape
FIXED_QUALITY=0.6 node tests/frame-profile.mjs compact
FIXED_QUALITY=0.75 LIGHT_SCENE=1 node tests/frame-profile.mjs compact
FIXED_QUALITY=0.75 ROUNDS=2 node tests/travel-profile.mjs landscape
node tests/controls-browser.mjs
node tests/cache-browser.mjs
```

[The profiler](../../tests/frame-profile.mjs) runs an isolated loopback server and signs in one disposable account. It observes game WebGL draws from the browser, including shadow and post-processing passes. It records wall time to the HUD, arrival, standing, moving and casting, then a straight walk. Each three-number array gives the median, 95th percentile and maximum. The foliage cutaway uniform follows the mage. Changes in its horizontal coordinates divided by time give an independent speed estimate. Read the straight segment for that comparison. On turning frames the HUD and the camera can be sampled at different points in an animation callback. A scene without that shader can omit speed observations. Instrumentation has a cost. Treat these numbers as comparative measurements, never universal frame limits. [Review the data](../evidence/steady-stride.md).

## Compare the same browser route

Build once. Run `npm run profile:render -- redmi baseline` and `npm run profile:render -- mac baseline` in sequence. The [harness](../../tests/render-profile.mjs) runs on loopback. It measures entry from the same world twice with HTTP caching enabled. It then samples standing, walking, combat and eight menu interactions separately. Change the label on each repeat. Use `compact` to force the earlier 658 × 395 tablet buffer. Keep the matching high-detail reference. The three profiles use the computer's actual processor and GPU.

For a separate JavaScript allocation experiment, prefix the command with `VELTHRAIN_SAMPLE_ALLOCATIONS=1`. Chromium samples allocations at a nominal 32 KiB interval. The summary retains the sample count and estimated allocation size, including objects already collected. Stack frames are discarded. Keep this extra overhead out of the ordinary timing comparison. The [measurement notes](../evidence/rendering-0340.md) explain the scope and limits.

## Check combat and crowd animation

Work with two local checkouts and the same dependencies. Pass the older checkout root as the last argument. Run the tests one at a time on an idle machine. Use the same physical GPU throughout.

```sh
npm run profile:animation -- "$REFERENCE"
node tests/rig-profile.mjs "$REFERENCE"
node tests/spell-profile.mjs "$REFERENCE"
node tests/visibility-browser.mjs "$REFERENCE"
VELTHRAIN_COMBAT=1 node tests/visibility-browser.mjs "$REFERENCE"
VELTHRAIN_VISIBILITY_TIMING=1 node tests/visibility-browser.mjs "$REFERENCE"
node tests/falls-profile.mjs "$REFERENCE"
```

* The [pose replay](../../tests/animation-profile.mjs) compares the bytes of every joint matrix and the weapon or muzzle transform at each frame. Compare matching rates across versions. A 15 Hz run samples fewer instants than a 60 Hz run. Counts of rotation conversions measure CPU work avoided, without predicting frame rates.
* The [rig replay](../../tests/rig-profile.mjs) separates the longest uninterrupted build step from total construction. Check both. A nearby threat still needs its whole rig right away. The [spell replay](../../tests/spell-profile.mjs) isolates geometry and animation work, leaving out the driver, lighting and common sprays.
* The [camera test](../../tests/visibility-browser.mjs) checks the hero, companions, nameplates and ground warnings. Combat mode injects confirmed signatures at Sanctuary, fixes cosmetic placement for comparison, checks expiry and saves the release frames under `test-results/combat-low.png` and `test-results/combat-ultra.png`. Inspect the staff, fingers, overlapping crystals and terrain contact. Use the timing mode separately. Reading every pixel stalls the GPU and distorts frame times.
* A failed or rejected cast must clear the local anticipation without showing a confirmed attack. Run `node --test tests/responsiveness.test.js` and test a second cast during cooldown. Repeat in both languages and on the target hardware. See the [0.34.4 measurements](../evidence/combat-0344.md).

## Reproduce the iPad movement report

Open the production client from a clean browser context. Sign in or enter solo on a tablet. Start a turn and hold the stick while using the world with another finger. Switch to portrait, return to landscape, briefly switch apps and resume. Also open chat and dismiss its keyboard. Check the stick, all six spell slots, Jump and the menu. If browser zoom occurs, press the stick again and verify it moves in the direction you expect. Try **Menu → Restore camera and controls**, then cast and move again.

Run `node tests/viewport-browser.mjs` to force a real browser scale change in Chromium. To compare a previous production bundle, append its dist directory. Set `WEBKIT_BIN` to an existing Playwright WebKit executable for a separate event replay. See the [coordinate conversion](../design/play-viewport.md) and [coverage limits](../evidence/viewport-0345.md).

To separate slow-frame recovery from page zoom, run `node tests/adaptive-browser.mjs "$REFERENCE/dist"`. It uses a real renderer with synthetic callback times. The expected Low drawing widths are 822, 658, 731 and 822 pixels. The movement control stays in CSS coordinates throughout. For Winter Crown use `VELTHRAIN_COMBAT=falls node tests/visibility-browser.mjs "$REFERENCE"` in addition to the Sanctuary run. The two views use identical equipment.

## Measure crossings and returns

For a longer route with six nearby mages, repeated combat and a single connection, follow [sustained exploration](../design/sustained-play.md). Keep a launch on Low separate from a switch to Low in Settings. Compare both the Settings interval and the first visit to each site. See [0.34.6 measurements](../evidence/exploration-0346.md).

Build the production client, then run `ROUNDS=3 npm run profile:travel -- mac` followed by `ROUNDS=3 npm run profile:travel -- redmi`. To measure an old build pass its dist directory after the profile. These are isolated loopback runs. A synthetic mage receives one packed state per stop. Each crossing must reach the right zone and, at doors and exits, the right action prompt. Inspect the first visit and each return separately.

* **firstDrawMs** measures packet arrival to the first realm draw submission. The GPU can still be working at that point.
* **frameMs** measures animation callback intervals. **drawMs** measures intervals between submitted pictures, so a skipped draw is visible even if callbacks continue.
* **byPhase** separates draw gaps with two active endpoints, two covered endpoints or one of each. On mobile Low a covered online view intentionally runs at 10 fps. A 100 ms map gap can coexist with responsive input. Keep the full series and the callback times so a slow panel transition remains visible. **linksAfterReceipt** counts shader links between the first state and the end of the observation, including background work for the next room.
* **links** counts submitted WebGL program links. Include the starting count when judging work moved earlier. **liveBuffers** counts creations less explicit deletions. Compare the same stop every lap. A stable count does not measure bytes, leaks in JavaScript or the driver's private cache.
* Follow the same doors by walking in the real client. An abrupt packet bypasses map selection and normal approach time. See the [travel design](../design/travel-preparation.md) and [0.34.3 results](../evidence/travel-0343.md).

For a second route, use `MAP_HOLD_MS=350 ROUNDS=1 npm run profile:travel -- mac` or change the device to `redmi`. This opens the real world map and focuses a waystone for 350 ms. The local fixture waits for the correct travel input before returning a synthetic destination. Focus and confirmation use a keyboard in both profiles. The frame series includes the menu while the first draw timer begins at packet receipt. [The menu clock](../../src/render/frame-budget.js) deliberately limits covered world draws to 20 Hz on desktop and 10 Hz on mobile Low. Keep those draw intervals separate from active play.

## Measure one minute on a tablet

[DD-050](../requirements/DD-050-displays.md) adds an optional test in **Settings → Game diagnostics → Local performance test**. In Czech, open **Nastavení → Diagnostika hry → Měření výkonu na zařízení**. You must already be in the world. The result stays in memory. It is excluded from both **Copy report** and **Send to developer**. Leaving the session, rejoining or starting another test clears it. Collect the numbers before doing any of those.

1. Use landscape orientation, the same saved starting spot, time of day where possible, and the same camera pitch and zoom. Note the game version, quality, adaptive setting, resolution and effective buffer size. Keep power mode, temperature and background workloads comparable.
2. Select **Start measuring** and resume play. Stand still for ten seconds. Orbit past trees and nearby stonework for fifteen seconds. Walk toward the village for twenty seconds. Spend the final fifteen seconds casting and turning back toward the starting point. The interval counter excludes menus and time in the background. Opening a menu interrupts both frame and world-update intervals.
3. Return to the test. It stops automatically after 60 seconds of active frame intervals. Choose **Stop measuring** to finish earlier. Record the values or crop a screenshot to this section alone. Compare a first traversal with a warm repeat, then repeat with just one change, such as a lower fixed resolution. Compare solo with online at the same spot if the screen looks smooth but movement jumps.

Each row shows the mean and the 95th percentile in milliseconds. The summary also gives the 99th percentile and the longest interval. A 250 ms hitch contributes to the 50 and 250 ms counts. For 30 fps the frame budget is about 33.3 ms. Under Scene preparation, read the four indented rows as parts of the same total. Adding their p95 values would combine different frames.

| Row | What is measured | Next check |
| --- | --- | --- |
| Frame interval | Time between active animation callbacks | Compare repeat runs and the two hitch counts. Browser scheduling and display refresh affect this interval. |
| Game logic and HUD | Controls, solo simulation or online movement prediction, event handling and the HUD inside the client loop | Compare solo and online, then idle and casting. Server simulation and asynchronous packet handling occur outside this span. |
| Scene preparation | Actor and terrain updates, animation and scene matrices before drawing | Rotate in place, enter a crowded street and revisit it. Look for large changes during first use. |
| ↳ Camera and world | Camera, sky, weather, wildlife, shadow scheduling, scenery, residents and world markers | Compare the first turn and the same turn after streaming finishes. |
| ↳ Characters and monsters | Nearby player and enemy models, animation, gear, warnings and removal | Compare appearance of the first opponent with a second encounter. |
| ↳ Effects and labels | Projectiles, drops, impact effects, numbers and dust | Compare a quiet scene with spell combinations. |
| ↳ Scene matrices | Updating visible roots and their descendants before drawing | Compare the same viewpoint after a visit to a large interior. |
| WebGL submission | Time spent inside the render call, including driver waits, shadow and film passes | Compare draw counts in Settings and try a lower scenery tier. A driver wait can reflect earlier GPU work. |
| GPU | A subset of draw submissions with valid hardware timer results | Lower resolution first. GPU work can overlap CPU work, so adding this time to the other rows would double count some work. |
| World update gap | Elapsed time between consecutive state messages as observed on the client | Compare with frame hitches. The average absolute change between adjacent gaps measures jitter. Server pacing, the link and a busy browser can all change this value. It is not a round-trip measurement. |

The [client sampler](../../src/client/local-profile.js) allocates ten fixed histograms totalling 76,960 bytes on demand. It keeps totals and counts, without recording individual events. Percentiles use tenths below 100 ms and whole milliseconds above, with an overflow bucket at 1,023 ms. The maximum retains longer intervals. The [GPU timer](../../src/render/gpu-profile.js) allows a single WebGL2 elapsed-time query in flight, checks readiness on a later frame and polls a busy query at most every 125 ms. Disjoint or unavailable results are skipped. A missing GPU row means no valid sample was available. Sampling can itself add overhead. Repeat with the test off when investigating a borderline case.

The counters below the table use the renderer's existing totals across shadow, world and film passes. Draw calls and triangles are means per submitted frame. Texture and geometry counts are independent peaks. They cannot establish GPU memory usage. No additional readback or diagnostic upload is needed.

### Optional Android host check

On an authorized test device with Android platform tools, run the following from the developer machine immediately after the route. Use an isolated device or select the intended device with `adb -s` if several are connected.

```sh
mkdir -p test-results
capture=$(mktemp test-results/webview-frames.XXXXXX)
adb shell dumpsys gfxinfo tech.inspaired.velthrain framestats > "$capture"
printf 'Android frame capture saved in %s\n' "$capture"
```

Keep the file private and remove it after analysis. The rows cover recent Android window frames. A WebView can composite game content separately, so a smooth host timeline can coexist with slow WebGL frames. Read the local GPU and submission rows alongside it. No device or ADB capture is required for the in-game test.

### Repeatable browser check

Run `node --test tests/local-profile.test.js`, `node --test --test-name-pattern=DD-050 tests/behaviour.test.js` and `node tests/local-profile-browser.mjs`. The [browser check](../../tests/local-profile-browser.mjs) serves the game locally through Vite. It plays solo, intercepts report availability and rejects any POST. It checks the report preview before and after toggling the test, verifies consent stays off and rotates the viewport to 320 px wide.

During a 1.7 s Chromium walk at 1097 × 659 the English run with the timer disabled captured 104 intervals, a 16.7 ms frame p95 and the unavailable GPU message. The Czech run captured 103 intervals and five valid GPU samples averaging 2.7 ms. Neither issued a POST. This exercises the screen and sampling paths. A physical Redmi run and host capture remain separate measurements.

## Extend the test to twenty minutes

For a one-minute desktop rehearsal, run `TABLET_MINUTE=1 node tests/local-profile-browser.mjs` against the local production build. It starts the in-game stopwatch in solo play and uses browser touch events for the turn, stick and six spell presses. The solo mage takes short strides in alternating directions near Sanctuary to avoid dying while unattended. The separate multiplayer circuit covers city and dungeon entry.

After the one-minute check, do three separate passes on the same hardware. First launch with fixed Low, then launch with Balanced and select fixed Low while playing. Finally try Low with automatic quality. Keep the same device orientation, weather route and brightness where practical. Note whether the tablet is charging, and start each pass at a comparable temperature.

1. Start a local one-minute capture at the beginning, halfway through and near the end. Write down or privately retain each result before starting the next. The instrument stops at one minute. Leave the client open between captures.
2. Visit Rookhaven, a busy street and the Crypt. Use several spells and return via the map to Veilfall and Sanctuary. Repeat the same circuit. Note any delay in Settings separately from a delayed first view of the street.
3. During one return, rotate twice, switch apps while steering and come back. In solo mode check that releasing the old contact leaves the game paused. In an online session confirm movement stops and a fresh press works. Try a new cast.
4. Record screen dimensions, callback p95 and p99, worst gap, count at or above 250 ms, touch responsiveness and any visible heat warning, dimming or fall in sustained performance. Keep personal information out of captures. If the device asks you to cool it down, stop the test.

Compare with the [automated browser circuit](../design/sustained-play.md). It can check repeated travel on a single renderer. Only the device can demonstrate how its touch stack and thermals behave.

## Reuse work without reducing detail

Run `npm run test:assets` locally for fallback, cache and shadow transitions, the fixed-route texture and geometry limits, and actor visibility. Use [the paired commands](../evidence/textures-0342.md#reproduce) to detect regressions against a previous checkout. Budget counters make synchronous WebGL queries, so collect [timing samples](../../tests/render-profile.mjs) in another run.

The [ground calculation](../design/ground-sampling.md) reuses the camera target's exact elevation inside one frame. The [rook flight cache](../../src/render/world/fauna.js) holds only one realm timestamp and grid centre. Rewinds and sector changes rebuild all 25 cells. The camera, range check, wing movement and weather still update per frame.

The [forest writer](../../src/render/world/visibility.js) compares the new matrix to the current Float32 values, including the distance fade on its first three columns. The final column keeps the root fixed. Changing the visible count alone needs no new matrix bytes. If two rebuilds happen before a draw, retain one range covering all pending changes. Rebuilding an empty view must never discard those pending bytes. Run `node tests/forest-transfer.mjs` to check the simulated GPU against every visible transform. The [school portrait](../design/school-portrait.md) uses a separate context and its own upload queue.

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

[DD-049](../requirements/DD-049-motion.md) separates display coordinates from collision coordinates. For remote actors and clients without prediction, on each new snapshot measure distance between confirmed points divided by the server time difference. Use this speed to choose how long it takes to finish the remaining segment from the last drawn point. Start moving with a small buffer, clamp catch-up, and stop at the newest confirmed point. Large jumps, rewinds and long gaps snap. The same horizontal point drives the local camera and mage. Other actors and missiles own separate tracks that disappear with them. Solo keeps its own simulation loop. Spell costs, target selection, hit events, boss deadlines and saves never read the display track. This adds a short visual delay. It cannot recover missing packets or remove network latency.

With [DD-070](../requirements/DD-070-responsiveness.md), the local mage and camera can move ahead of the last confirmed sample. [Prediction](../../src/client/prediction.js) replays up to 32 unacknowledged movement samples through the same walking and collision function as the server. It stops projecting after 300 ms. Small corrections ease out over 85 ms. A teleport, death or long gap clears the old path. The acknowledgement travels only to the sender. A spell press can start the staff gesture and button cue. Only a confirmed event releases a spell. A refusal clears the gesture. Use the same presentation time for horizontal motion and the height of a jump or projectile.

[World preparation](../../src/client/world-jobs.js) moves numerical terrain and route work to a module worker when available. The scene and WebGL objects stay on the main thread. Each prepared tile transfers four vertex attributes and two index arrays. The [simplifier](../../src/render/terrain-data.js) preserves every sample along tile boundaries and retains the fine grid by water and steep relief. This avoids visible cracks when neighbours arrive at different times. The worker and the sliced fallback use identical code. If a job is stale, its answer must never replace a newer route. Compare time spent dispatching work with elapsed time until results arrive in the [verification report](../evidence/responsiveness-032.md).

### Spend the frame where it shows

[DD-050](../requirements/DD-050-displays.md) keeps the 3D scale at the smallest of the selected tier, device pixel ratio and the square root of the pixel budget divided by CSS area. The square root matters because both dimensions change. The label canvas gets up to 2× and four million pixels. CSS targets and the input ray remain in viewport coordinates.

| Tier | Desktop pixels, millions | Mobile pixels, millions | Shadow depth side, desktop / mobile |
| --- | ---: | ---: | --- |
| Temporary fallback | 0.76 | 0.34 | Off |
| Low | 1.18 | 0.81 | Off |
| Balanced | 2 | 1.35 | 1024 |
| High | 3.2 | 2.1 | 1536 / 1024 |
| Ultra | 6 | 3 | 2048 |

Adaptive resolution defaults on. Two seconds of samples can lower a tier below 43 fps at Balanced and above, below 32 at Low, or after four frames over 50 ms. A steady 30 Hz cap can hold Balanced or Low. Repeated 250–2,000 ms gaps can force a further step down even on Low. A lone interruption cannot cause this change. Allow three seconds to settle after a change. Four consecutive smooth windows at 54 fps or higher normally allow a step toward the saved ceiling. A steady 30 Hz cap can restore the temporary fallback to Low after five consecutive windows. A menu visit or background gap discards partial windows. A failed increase doubles the wait for that setting, up to four times the normal wait. See [adaptive recovery and the sustained replay](../design/adaptive-recovery.md). The desktop film pass retains its HDR targets while resizing within High. The mobile path renders directly. Size changes coalesce into the next animation frame.

Three consecutive frames longer than 250 ms and at most two seconds can lower one step even during the warm-up interval. Hiding the game clears that count. On mobile Low, the label canvas uses at most one pixel per CSS pixel, the HUD refreshes roughly 15 times a second between events and the map refreshes at most once per 150 ms. Game input and combat still use their original clocks.

### Keeping the image readable on a tablet

The [graphics controls](../../src/client/graphics-settings.js) save four independent choices on this device. Changing one takes effect on returning to play. No choice changes the shared weather clock, collision, attack ranges or quest visibility.

| Choice | What to check |
|---|---|
| Weather effects | On mobile Low, Automatic uses Reduced. In a strong storm that permits 780 raindrops and softer flashes. Minimal suppresses cosmetic precipitation, lightning, ground ripples and drifting mist. Wet surfaces, changing light and encounter warnings remain. |
| Terrain and plants | Reduced draws fewer triangles on tiles, trees and buildings. Full restores their original index ranges. Collision still follows the same world data. |
| Character detail | Reduced uses [fewer faces](../../src/render/actors/patch-index.js) from each supported skin while reusing the existing skeleton, fabric coordinates, armour and animation. A close portrait can keep the original mesh at the same time. |
| Adaptive priority | With adaptive resolution on, Sharp image keeps the resolution of the selected preset. Frame rate lets resolution drop with the scene tier. Automatic uses the extra test below on mobile. |

When [the governor](../../src/client/mobile-runtime.js) reaches 0.60, Automatic simplifies the scene first and initially keeps the Low 0.75 pixel scale. A [second check](../../src/render/frame-budget.js) samples two-second windows on mobile. One isolated 250–2,000 ms pause discards the incomplete window. Repeated gaps within four seconds count. Let the buffer return to 0.75 before raising the scene tier. At 100% on a 1097 × 659 CSS viewport the following sizes fit the pixel limits.

| Scale | Drawing buffer | When to change |
| --- | --- | --- |
| 0.75 | 822 × 494 | Below 27 fps go to the intermediate scale. Below 20 fps go straight to emergency. |
| 2/3 | 731 × 439 | Below 18.5 fps use emergency. Normally two windows at 36 fps or better, or four steady 30 Hz windows, restore 0.75. |
| 0.60 | 658 × 395 | Normally two consecutive windows at 24 fps or better restore the intermediate scale. |

Both lower scales retain the 340,000-pixel limit at 100%, so a large tablet can hit the same limit at either scale. Sharp image pins the selected preset’s pixel scale, while Frame rate follows the scene tier directly. See the [measured comparison](../evidence/clarity.md). Fixed Ultra uses its existing budgets. A Full override builds the high-detail rig for monsters and residents as well as the mage on Low. Automatic keeps the lighter fallback. See [the appearance audit](../evidence/monster-render.md).

On devices without a reflection map, [the actor shader](../../src/render/actors/surface-detail.js) uses the existing hemisphere light for a soft return on distant cloth and armor. The width of a pixel in the unposed model controls the blend. It broadens tiny metal highlights, respects the current sky color and leaves crevices darker. This path adds no light, texture or draw call. It bypasses the mage’s own fill and is compiled out with a reflection map. Inspect the [backlit wraith](../evidence/clarity.md) and [all 67 appearance samples](../evidence/monster-render.md).

For a fair comparison, select the preset before entering and restart the app between runs. WebGL chooses multisampling at context creation. Mobile Low and Balanced start without it. A Low launch also uses two local fire lights and one missile light, plus the staff. [Outfits](../../src/render/actors/actors.js) retain the detail level they were built with until the rig is recreated.

On mobile Low, [surface selection](../../src/render/ground-tiles.js) requests the eight common ground maps already filtered to 512 × 512. The originals remain available to [startup uploads](../../src/render/loading.js) if an image fails. Other presets keep the 1K files. The tier applies to the life of the view. A normal map describes which way light should bounce. Flipping its rows twice or interpreting its channels as display colour changes the shading even at the same resolution. See [texture delivery and GPU budgets](../design/texture-delivery.md) for regeneration and [paired measurements](../evidence/textures-0342.md) for what to compare.

The directional shadow comes from a second image of the scene taken from the light. The PCF shader compares distances in the depth texture. An unused colour attachment still occupies memory. The [shadow target](../design/shadow-target.md) now stores one byte per pixel in that attachment and retains the depth comparisons. A 2048 × 2048 shadow saves 12 MiB. On mobile Low with shadows off there is no such allocation.

Check [the local mage](../design/hero-detail.md) at the same drawing buffer size before and after each change. The closer mobile Low start is selected once. A change of adaptive quality must never zoom the camera. On a walk through the Vale, compare [still water and currents](../design/puddles.md) and [tree and granite visibility](../design/tree-sightlines.md). The latter uses one byte per instance. It updates on camera movement even if the cached forest cells stay put. Check the [tablet feedback](../evidence/field-feedback.md) for what still needs a device run.

During play, [visibility checks](../../src/render/world/visibility.js) test runs of 128 triangles in ruins and 24 in static masonry. [Full building detail](../design/scenery-visibility.md) moves the starting and ending index without replacing the geometry. Compact detail can pack several visible spans into one transfer. A caster outside the picture can still project a shadow onto the street.

Follow [one actor](../design/actor-visibility.md) from its animation to the final matrix walk. Turn around in Rookhaven and check whether an ally returns in the right pose. Turn away from a wind-up and check the warning at your feet. [Replay both views](../evidence/visibility-0341.md) and compare the HUD separately. [Approaching actors](../../src/render/actors/approach.js) share one incremental build slot. Combat, allies within 15 m and marked threats can finish immediately. Compare a cold teleport to the second visit because the first can still require new geometry or shader programs.

[DD-051](../requirements/DD-051-lights.md) reuses the depth image from the light between updates. Balanced and High refresh shadows about 30 times per second, immediately on cuts and after resizing. Ultra refreshes every frame. This trades fine shadow motion for headroom. The colour pass, foot planting, attack cues and light directions run each frame. A distant torch skips ember animation and upload. The visible batch uploads only the active range.

The [mesh builder](../../src/render/actors/mesh-buffer.js) fills reusable typed arrays and copies finished data into the model. The [pattern cache](../../src/render/actors/pattern-cache.js) tracks active owners separately from a 16 MiB least-recently-used allowance for spare mesh buffers. That allowance excludes active models, textures, scratch buffers and WebGL overhead. Preserve all bone indices, normal directions and UVs when changing packing. Use [actor tests](../../tests/actors-frame.test.js) for variable frame rates and [the trail sampler](../../src/render/spells/weapon-trail.js) for the 150 ms weapon trail. The shader filters tiny surface markings using their projected size. Review close-ups and distant movement together.

If a later turn stalls while the first turn was smooth, compare the number of shader links after warm-up. The [character shadow test](../design/actor-visibility.md#keep-a-late-caster-ready) records a program that was compiled at arrival, released, then linked again when a rig entered the light. A blocked WebGL call can dominate a frame even while scene preparation is fast. Measure the actual production settings because developer diagnostics can also synchronize with the driver.

### Storage and controls

For [DD-052](../requirements/DD-052-bundles.md), retain only small fingerprinted public assets when the reverse proxy replaces the origin's immutable policy with revalidation. The scope-specific bucket has room for 32 files of at most 1 MiB each. Normal direct hosts can use their HTTP cache. Mutable art needs a content validator, and navigation still goes to the network. The worker does not make the realm playable offline. A previous worker may control an existing tab until the last old tab closes. See [platforms](platforms.md).

For [DD-053](../requirements/DD-053-handling.md), trace each pointer by its ID. Pinching on the world changes zoom by the logarithm of the ratio of successive distances. A pair of small changes composes like one large change. The stick and held spells own independent pointers. Cache the stick rectangle at capture and release everything on cancellation or loss of focus. Defer the expensive terrain ray until a position is needed. Verify thumb reach on real devices, especially with a case, a display cutout or a connected trackpad.
