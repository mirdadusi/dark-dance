---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Sustained exploration on one renderer

Use [DD-050](../requirements/DD-050-displays.md) for graphics choices, [DD-054](../requirements/DD-054-streaming.md) for travel and [DD-070](../requirements/DD-070-responsiveness.md) for input. Compare against the [one-minute tablet route](../guide/frame-time.md#measure-one-minute-on-a-tablet) on real hardware when available.

## Reproduce a session

From the game checkout, use an existing production build or run `npm run build` after the disk check. The [travel profiler](../../tests/travel-profile.mjs) accepts a local production directory after the mode. Leave `ROUNDS`, `FIXED_QUALITY`, `MAP_HOLD_MS` and `WEBKIT_BIN` unset. Each command launches a fresh Chromium process, one loopback server and a synthetic mage. No account is created on a public server. Run one command at a time on an otherwise idle machine.

```sh
SOAK_SECONDS=60 node tests/travel-profile.mjs redmi
SOAK_SECONDS=1200 node tests/travel-profile.mjs redmi
SOAK_SECONDS=1200 node tests/travel-profile.mjs switched
SOAK_SECONDS=1200 node tests/travel-profile.mjs adaptive
SOAK_SECONDS=1200 node tests/travel-profile.mjs mac
```

| Mode | Surface and graphics |
| --- | --- |
| redmi | Touch at 1097 × 659 with device scale 1.75, fixed Low from startup |
| switched | Same layout, starts at Balanced and selects fixed Low through Settings before the first circuit |
| adaptive | Same layout, Low ceiling with automatic quality enabled |
| mac | 1440 × 900 with device scale 2, mouse, fixed Ultra |

A ten-second check covers the same four destinations with one cast per stop. Use 30-second multiples for paired comparisons. For a previous build, append its `dist` directory and run the same harness. Record build, renderer and run order. Fresh browser processes can share driver caches. Try the opposite order before attributing an improvement to code.

## Repeat a slow entry

Use `ENTRY_ONLY=1 node tests/travel-profile.mjs mac` to stop after the first stable Sanctuary sample. Pass the previous build's local `dist` directory as the last argument to repeat the same route there. Alternate the order, launch a new browser each time and avoid concurrent tests. Omit `SOAK_SECONDS`, `ROUNDS` and `MAP_HOLD_MS`. Entry-only runs cannot certify travel or sustained performance.

The original `entryMs` runs from the Playwright click request through both selector waits. It includes browser automation and polling time. The page measures `arrivalMs` from the dispatched click to the last change that hides the loading overlay before the initial Sanctuary sample. Initialization and arrival can each hide the overlay. Taking only the first hide would miss the second stage. The observer disconnects after sampling. Neither metric measures the moment a physical panel displays a pixel. Keep unexplained outliers visible in the evidence.

## What runs

The [sustained route](../../tests/sustained-profile.mjs) reuses the same WebGL context, six nearby companions and a single socket across Rookhaven, the Ashen Crypt, Veilfall and Sanctuary. Each 30-second circuit spends 7.5 seconds per destination. Forced changes of position exercise unexpected arrivals. Inside each destination, the simulation handles short scripted walking strides, collisions, enemies and projectiles. The fixture shields the group and refills the mage's mana to keep the route repeatable. Playwright taps or clicks Arc Bolt, Fireball and Frost Nova. The server processes commands at 20 simulation steps per second and sends one packed state for each pair of steps.

The run checks each zone, the fixed buffer dimensions when applicable, socket continuity, page errors, drawing activity, WebGL context health, spell commands and at least one confirmed cast per stop. An adaptive run reports the actual drawing buffer at the end of each stop. A desktop touch layout cannot measure tablet temperature, battery drain, thermal throttling or native touch delay.

## Read the output

Each line is one JSON record. Keep captures under `test-results/` and publish only aggregate results. No screenshots, packet payloads or gameplay accounts are needed.

* Compare animation callback intervals (`frameMs`) with first WebGL submission intervals (`drawMs`). Both include cuts and spell presses. The first draw delay starts when the first state arrives. Physical presentation and GPU completion occur later. The summary counts intervals at least 250 ms and reports p95, p99 and the maximum. Fixed histograms use 0.1 ms buckets up to 1,000 ms and track the uncapped maximum separately.
* `pressToSendMs` runs from the browser's pointer handler to the outgoing cast command. The per-site `dispatchMax` includes Playwright waiting for a button and completing a tap or click. `pressAt` and browser long tasks use milliseconds relative to the stop's start. A long task gives a start offset and duration. Compare these with the slowest simulation and packet construction time (`serverMax`) before blaming input.
* `newLinks` counts newly linked programs since the previous stop. The switched run first reports the menu change and 500 ms after closing it as a separate transition. Use that result as the starting count for the first stop. `linksAfterReceipt` counts links from the first incoming state until the end of a stop, including speculative work. `liveBuffers` counts created WebGL buffers less explicit deletions. Compare corresponding stops on later circuits after the first visit has filled caches.
* Heap figures are Chromium's reported used JavaScript heap, sampled at the beginning and after each stop without forced collection. They exclude driver storage. A rising peak alone cannot establish a leak. Inspect repeated low points, buffer counts, interval tails and the [tile and room lifetimes](travel-preparation.md) together.

## Locate the longest gap

Each destination reports two independent peaks. `framePeakMs` holds the browser's two animation timestamps spanning `frameMax`. `drawPeak.fromMs` and `drawPeak.toMs` mark the first world draw submissions spanning `drawMax`. The two peaks can fall on different frames. Browser animation timestamps can also precede callback execution. The harness checks each interval against the maximum in its own set of samples.

Both peaks use the first incoming state after the stop begins as time zero, before decoding. A negative endpoint means that the interval began or ended before receipt. A gap crossing zero can include the preceding location. To place a spell press or a long task on this timeline, subtract `receiptMs` from its start offset. Compare the result with `firstDrawMs` to distinguish arrival from a later hitch.

For sustained runs only, the [browser probe](../../tests/travel-profile.mjs) measures actual entry to and return from animation callbacks. The [summary](../../tests/sustained-profile.mjs) divides the longest draw interval into three elapsed times.

| Field in `drawPeak` | Boundaries | What to inspect |
| --- | --- | --- |
| `tailMs` | Earlier submission to return from its callback | The rest of that render pass and any synchronous waits inside it |
| `betweenMs` | Earlier callback return to entry into the next callback containing a measured draw | Other tasks, frames with no draw, browser scheduling and possible waits |
| `leadMs` | Later callback entry to its first submission | Updates and preparation before drawing |

These add up to `drawMax` within rounding. A draw outside a measured callback leaves affected segments `null`. For example, a 260 ms gap with a 7 ms tail, 238 ms between callbacks and a 15 ms lead warrants inspecting the browser timeline between callbacks. That interval alone cannot establish idle time or a GPU stall.

`drawPeak.links`, `created` and `deleted` count program links, buffer creations and explicit buffer deletions between the two submissions. `drawPeak.longTasks` counts overlapping long tasks reported by the browser at readout. Reports can arrive late and short tasks can accumulate. Use these counts to narrow a replay, then trace the recurring interval before changing the renderer. The probe retains only the winning endpoints and the preceding draw alongside the existing interval samples. It never waits for GPU completion.
