---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Steady Stride · frame comparison

## What we measured

[One browser account](../../tests/frame-profile.mjs) on an isolated loopback realm, Apple M2 Pro, 16 GB, macOS. Chromium 159 used ANGLE Metal. Playwright WebKit 27.2 used the Apple GPU. Each pair used the earlier 0.27.0 production bundle from the local release archive followed by the 0.28.0 candidate, with fresh browser contexts. Both used the same route, browser, viewport and 3D buffer. Both included moving, reversing two turns and casting for about eight seconds. Playwright issues the same keys on touch layouts for comparability. Separate checks drive the actual touch controls. See [the reproduction procedure](../guide/frame-time.md).

One sample per combination shows what happened on this machine. Compiled GPU code, OS caching, timing of a route and background load can change the next run. A separate earlier WebKit desktop baseline had a 222 ms pause, while its paired run below had a 68 ms maximum. Rerun several times before setting a performance threshold.

| Browser and CSS size | Draw buffer | Mean fps | 95th percentile, ms | Longest frame, ms | Frames above 50.5 ms | Mean draw calls | Mean triangles |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chromium 1440 × 900 | 1800 × 1125 | 59.4 → 59.6 | 16.8 → 16.8 | 66.7 → 49.9 | 1 → 0 | 156 → 129 | 1,026,441 → 777,143 |
| WebKit 1440 × 900 | 1800 × 1125 | 57.1 → 59.9 | 23 → 18 | 68 → 34 | 4 → 0 | 157 → 125 | 1,027,548 → 762,889 |
| Chromium 1194 × 834 | 1194 × 834 | 59.3 → 59.8 | 16.8 → 16.8 | 66.7 → 33.3 | 1 → 0 | 150 → 121 | 922,170 → 675,263 |
| WebKit 390 × 844 | 390 × 844 | 57.6 → 59.6 | 19 → 19 | 230 → 58 | 2 → 1 | 129 → 98 | 767,449 → 537,445 |

The draw counts include shadow depth passes. Less frequent shadow updates reduce submitted triangles without removing those triangles from the visible model. The same 3D dimensions in each pair make a reduction in resolution an unlikely explanation for these changes. Neither browser run measures GPU energy.

### Walking and entry

On the separate straight walk in Chromium desktop, the median and 95th percentile of observed speed moved from 5.6 and 7.9 to 5.8 and 5.9 m/s. In WebKit desktop they moved from 5.2 and 8.4 to 5.8 and 7.0 m/s. The nominal speed on that section is 5.8 m/s. The [motion tests](../../tests/frame.test.js) check deterministic 10 Hz delivery, long stalls, rewinds and no overshoot. [DD-049](../requirements/DD-049-motion.md) covers 20 Hz. A heavily loaded remote host or network can still delay authoritative updates.

Starting a new account cold remains a different workload. From submit to HUD took 1,666 → 1,455 ms in Chromium desktop, 1,732 → 1,425 ms in WebKit desktop, 1,538 → 1,357 ms on the Chromium tablet layout and 1,577 → 1,689 ms on the WebKit phone layout. The time includes account and local world setup. The largest interval in the arrival window in Chromium desktop was 883 → 467 ms. It includes the first scene draw and initialization. Stage these separately in any comparison. The first turn still depends on nearby terrain, actor geometry, browser and shader cache state. Next investigate decode and upload costs during first entry and long traversal through many distinct districts.

## What to check after a change

- [Displays](../requirements/DD-050-displays.md) and [lighting](../requirements/DD-051-lights.md) cover automatic downshifts, recovery, pixel caps, shadow cadence, resizing and immediate refresh on travel. [Frame tests](../../tests/frame.test.js) also cover a locked 30 Hz display and recovery after pauses.
- [Controls](../requirements/DD-053-handling.md) cover wheel and trackpad equivalence. [Input tests](../../tests/controls-input.test.js) exercise lost and cancelled contacts and keyboard shortcuts. [Device layouts](../../tests/controls-browser.mjs) check 15 phone and tablet sizes plus four desktop sizes per engine. The Chromium harness dispatches two simultaneous native touch contacts to check the pinch. Actual iPhones, iPads and Android devices still need a thermal and ergonomics pass.
- [Actor regression tests](../../tests/actors-frame.test.js) cover packed skinning attributes, last-owner eviction, run timing and staff trails. A development probe on eight actor types took 316 → 180 ms for construction and warm reuse. That single Node CPU sample excludes all browser shading.
- [Bundles](../requirements/DD-052-bundles.md), [HTTP](../../tests/cache.test.js), [worker](../../tests/cache-worker.test.js) and [browser checks](../../tests/cache-browser.mjs) cover repeat visits, updated names, changed content at an old URL, storage denial and proxy behaviour. Inspect the live response headers separately.
- A one-account frame test cannot establish multiplayer capacity. Keep the 200-player deployment setting and the existing [capacity procedure](../../tools/capacity-report.mjs).
