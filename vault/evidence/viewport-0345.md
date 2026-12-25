---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Tablet movement, lighting and recovery · 0.34.5

On 25 December 2026 UTC we compared [0.34.4](https://github.com/mirdadusi/velthrain/commit/0822a89) and 0.34.5 on an Apple M2 Pro. Production entry bundles were `index-DTJzravE.js` and `index-CVbTTntU.js`. The timing runs used Chrome 159.0.8154.113 with ANGLE Metal. The tests below use local worlds. They establish a browser reproduction and a software fix. Physical iPad Pro and Redmi Pad SE verification remains open.

## Losing the stick during movement

An iPad Pro player reported that the screen enlarged while moving, the stick disappeared and only restarting helped. In [the production regression](../../tests/viewport-browser.mjs), we held the stick on a 1366 × 1024 touch layout and forced page scale to 2×. The previous build lost the joystick, Jump, camera toggle and all six spell slots. The stick stayed deflected at 70%. The 3D buffer stayed at 1341 × 1005. This reproduces the failure without identifying the exact browser action that triggered it on the player's device.

On 0.34.5 the same browser zoom kept every checked control inside the visible area. The old press stopped and a new drag moved the same solo mage. **Menu → Restore camera and controls** worked while the browser was still magnified. After portrait at 1.6× and a return to landscape at 1× the original buffer dimensions returned and Fireball consumed mana. No restart, sign-out or preference reset was needed.

| Coverage | What ran |
| --- | --- |
| Chromium on Mac | Three-finger steering and camera pinch, real page scale command, English recovery button, rotation, page restoration and casting |
| Playwright WebKit on Mac | Replayed visual viewport size, zoom and offset events, pointer drag, Czech recovery button and touch casting |
| [Input tests](../../tests/controls-input.test.js) | A pan interrupted a stick, two camera contacts and a held spell. Late releases stayed neutral. Subsequent camera drag and aim used the transformed coordinates |
| [Viewport tests](../../tests/play-viewport.test.js) | Page offsets, centring, ordinary keyboard resize, repeated events, zero-size measurements and restoration |

Use the [tablet procedure](../guide/frame-time.md#reproduce-the-ipad-movement-report) to repeat the checks. Browser magnification can remain active while the [play surface](../design/play-viewport.md) compensates for it. The game has no control over iPadOS accessibility magnification outside the browser.

## Graphics recovery

The [adaptive replay](../design/adaptive-recovery.md) reproduced a mobile drawing buffer that stayed below the selected Low preset after a fight when frame delivery stabilised at 30 Hz. In the 180-second synthetic trace the previous version ended at scene quality 0.60 and drawing scale 2/3. With the revised recovery rule, both returned to Low at 51.33 seconds, 21.33 seconds after the slowdown ended. On deliberately unstable schedules the number of desktop scene changes fell from 22 to 11 and tablet buffer changes from 57 to 21. Low can recover at a steady 30 Hz. Higher tiers still require sustained headroom. Manual choices and saved settings remain independent of live adaptation.

The [browser replay](../../tests/adaptive-browser.mjs) applied an artificial animation clock to both production clients. We imposed 450 frames at 15 Hz followed by 900 frames at 30 Hz. Both started at 822 × 494 and reduced to 658 × 395. The old client ended at 731 × 439. The new one returned to 822 × 494 at frame 805. Both retained the saved 0.75 preference and WebGL context. This tests how the client responds to a timing pattern. It does not measure Redmi hardware speed.

## Sky, shadows and water

* The [sky replay](../design/moving-sky.md) matched the texture digest and 5,040 lighting, dust and visible mist states. Median cold texture construction over nine fresh Node processes per build fell from 8.11 to 5.47 ms.
* [Shadow scheduling](../design/shadow-target.md) skips redundant depth passes at zero direct light, refreshing on first light, cuts and target changes. A simulated 720-second day at 60 Hz used 42,626 Ultra passes in the Vale and 35,996 at Stillglass, down from 43,200 in each location. These are scheduled pass counts.
* The [water replay](../design/puddles.md) retained every referenced triangle attribute and the original sorting bounds at four sites. Water buffers in the Veilfall foreground fell from 674,572 to 126,332 bytes and Wyrmwater from 1,008,072 to 170,004 bytes. These figures exclude terrain, waterfall curtains, lighting and driver storage.

## Fixed-quality gameplay

The [play profiler](../../tests/render-profile.mjs) used a fresh and cached sign-in to an isolated local realm, then standing, walking, combat and eight menu interactions. Automatic scaling was disabled. The combat runs each recorded eight casts, three hits, 60 fps and a maximum interval of 16.8 ms. No active interval reached 250 ms.

| Profile | Submit to play, fresh / cached | Combat p95 / p99 | Longest menu interval |
| --- | ---: | ---: | ---: |
| Mac Ultra at 2880 × 1800 | 1,651 / 1,449 ms | 16.8 / 16.8 ms | 50.0 ms |
| Tablet Low at 822 × 494 | 1,615 / 1,420 ms | 16.7 / 16.8 ms | 33.4 ms |
| Compact tablet at 658 × 395 | 1,599 / 1,409 ms | 16.8 / 16.8 ms | 33.3 ms |

In two measured 180-frame Rookhaven turns per build after warmup, calls and triangle counts matched with zero new shader links. On Low the callback p95 went from 16.8 to 16.7 ms. Ultra stayed at 33.3 ms p95 and reached 50 ms on a slow frame in both builds. A short isolated 60 fps fight cannot establish sustained 60 fps while exploring a city.

## Ice visibility and memory

In [the comparison scenes](../../tests/visibility-browser.mjs) we measured Winter Crown 0.2 seconds into release with six companions. Each near-white pixel had red, green and blue values of at least 245. The new tint and transparency let the player see the mage and riverbank through the ice. The test allows a deliberate change during this effect and requires at least a 20% decrease in near-white area. We checked the [spike positions and lifetime](../../tests/spell-work.test.js) separately.

| Scene | Near-white pixels before → after | Draws in each build | Triangles in each build |
| --- | ---: | ---: | ---: |
| Sanctuary Low | 64,598 → 1,138 | 99 | 332,705 |
| Sanctuary Ultra | 460,120 → 16,239 | 182 | 1,476,704 |
| Veilfall Low | 47,098 → 1,210 | 89 | 372,818 |
| Veilfall Ultra | 335,452 → 9,784 | 123 | 1,341,958 |

All 14 ordinary Low and Ultra comparisons retained the existing limit of 0.02% changed pixels. The [browser allocation check](../../tests/asset-budget-browser.mjs) recorded 1,262,580 fewer bytes in WebGL geometry buffers after the street and sanctuary route at both presets. Texture allocations and asset transfer sizes were unchanged.

## Travel still has slow frames

The [travel test](../../tests/travel-profile.mjs) measures the delay from receiving the destination state to issuing the first draw. Display presentation can take longer. These paired runs are single samples, in milliseconds. The final two columns give the longest intervals across the route.

| Route and preset | Veilfall before → after | Wyrmwater before → after | Callback gap | Draw gap |
| --- | ---: | ---: | ---: | ---: |
| 350 ms map focus, Mac Ultra | 41.0 → 42.6 | 40.0 → 40.5 | 33.4 → 33.2 | 68.8 → 71.0 |
| 350 ms map focus, tablet Low | 57.7 → 57.5 | 36.7 → 30.9 | 50.1 → 49.9 | 117.3 → 118.6 |
| 16 forced stops, Mac Ultra | 73.8 → 67.0 | — | 50.0 → 50.0 | 77.2 → 71.2 |
| 16 forced stops, tablet Low | 71.7 → 68.1 | — | 50.0 → 49.9 | 75.0 → 73.5 |

We ran the previous build first for map travel and the new build first for forced travel. Shader links and final buffer counts matched for corresponding scenes. The reduced water footprint did not consistently shorten travel. Investigate the 118.6 ms draw gap and repeat on physical devices before drawing a conclusion about smoothness.

## Regression coverage

All 1,226 local tests passed, including 207 behaviour scenarios. All four vault checks and the 813-entry source map check passed. Sixteen additional browser suites passed for controls, sky light, shadow targets, weather, Ultra clarity, tablet menus, diagnostics, local profiles, mobile safety, mobile startup, caching, languages, the Cinder Ring, Echoes, landscape and reconnection.

For a paired replay, set `PREVIOUS_DIST` to a separate 0.34.4 production build and `WEBKIT_BIN` to an installed Playwright WebKit executable. Run the following in a checkout with the current production bundle in `dist`.

```sh
env -u WEBKIT_BIN node tests/viewport-browser.mjs
WEBKIT_BIN="$WEBKIT_BIN" node tests/viewport-browser.mjs
node tests/adaptive-browser.mjs "$PREVIOUS_DIST"
```

## Live rollout

[Revision 1154af8](https://github.com/mirdadusi/velthrain/commit/1154af809e512da3979e1ec96881e6667352e0ad) went live at [Relax → Velthrain](https://relax.inspaired.tech/velthrain/) on 25 December 2026 at 18:28 UTC. The hosting checkout rebuilt the bundle and passed 1,226 game tests and 31 Relax and integration tests. All 100 live files matched the local build by SHA-256. The private snapshot verified before the switch and again after startup. The saved roster, market and progress records matched.

A disposable Chromium session ran the same movement test against the public site in solo mode. No account or multiplayer connection was needed. Steering with a camera pinch, 2× page zoom, renewed movement, the recovery button, rotation at 1.6×, restoration and spell casting all passed. The checked controls stayed visible throughout. This was an emulated tablet on a Mac. Physical iPad Pro Safari and Redmi Pad SE remain on the [device plan](../roadmap.md).

A fresh Czech mobile context reached sign-in with 0.34.5 and the service worker active. Resource transfers measured 1,352,041 bytes on first entry and 2,463 on reload. Both ground texture sizes matched the local build. The mobile texture was cached and returned 397,502 bytes on repeat. No page exceptions or HTTP errors appeared.

The service was ready on three consecutive idle checks, with zero failures, alerts or warnings. The limit stays at 200 simultaneous players. There was no live load test or capacity increase. The work used existing local tools and the confirmed hosting allowance with no additional cost. The [mobile clients](../../mobile/README.md) remain at 0.32.0. Reopen online to load 0.34.5 without reinstalling.
