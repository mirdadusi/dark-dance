---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Visible obstacles, load and recovery · 0.36.0

26 December 2026 UTC. This work used an existing Apple M2 Pro, Node 26.15.1, Chromium and isolated local worlds. Public admission stays at **200 simultaneous players**.

## Why walking stopped

In 0.35.0 the walking grid correctly stopped a mage about 30 cm from an obstacle. The sightline test could erase the same obstacle. On a real Vale fir, granite boulder and Rookhaven facade, all three obstructed views returned zero opacity. Even looking past the mage away from the camera, the fir and granite could disappear.

The [new walking example](../../tests/contact-steps.js) exercises solo and public-world simulation, prediction, diagonal movement, retreat and a nearby boss. The three objects stay solid beyond the mage at low pitch. At contact their upper parts can fade, with a visible [textured base](../design/tree-sightlines.md#walking-into-a-solid-object). Existing collision radii, server movement, shadows, zoom and detail settings remain in force. [Stone sections](../design/ruin-sightlines.md) also retain a visible surface nearby.

The first version passed the opacity checks but a rock seen from above still had zero strongly visible pixels on Low. Measuring the lower surface in both camera and world space restored the stone under the mage. The [browser test](../../tests/contact-browser.mjs) renders each encounter with the normal scene, then isolates the transitioning geometry in a 384 × 240 transparent buffer with the same camera. The following counts are pixels with alpha at least 100 of 255. Every blocked view also retained translucent pixels. From the clear side the solid geometry returned and no transition draw was needed for that obstacle.

| Contact | Low shoulder | Low overhead | Full shoulder | Full overhead |
|---|---:|---:|---:|---:|
| Fir | 4,742 | 1,125 | 3,351 | 882 |
| Boulder | 10,881 | 3,774 | 7,903 | 2,792 |
| House | 37,559 | 17,345 | 37,703 | 9,096 |

All 18 poses passed including the lens inside the building footprint. The separate [wall and tree test](../../tests/trees-browser.mjs) found no isolated holes in any of the eight wall views. The [viewport check](../../tests/viewport-browser.mjs) passed steering, cancellation, 2× page zoom, return from a suspended tab, rotation, reset and casting. The player independently confirmed the original iPad Pro zoom problem had disappeared. These renders used a desktop browser with touch simulation for Low and a desktop camera at full quality. Physical checks of the new obstacle fix remain open for iPad Pro and Redmi Pad SE.

## Connected local clients

The [population procedure](../design/realm-ladder.md) used a fresh disposable world at each population, direct WebSockets and 30 Hz control sampling. The server and load generator shared one Mac. Each successful interval ran at 100% world speed, rejected the extra seat, had zero unexpected disconnections, and matched every hero and saved character on restart. Times below are gaps between delivered world updates. The p95 and p99 columns give the highest individual receiver percentiles.

| Clients and route | Seconds | Updates each | p95 ms | p99 ms | Longest ms | Payload Mb/s | Peak server MiB | Restored |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 200 mixed and Alderwick | 120 | 1,200 | 106.0 | 113.1 | 124.5 | 33.0 | 289 | 200 |
| 350 two towns | 60 | 600 | 105.2 | 118.8 | 130.0 | 49.9 | 267 | 350 |
| 500 two Selka fights | 60 | 600 | 105.0 | 110.8 | 122.4 | 111.6 | 384 | 500 |
| 1,000 twelve waystones, repeat | 60 | 600 | 106.9 | 119.4 | 130.6 | 144.9 | 315 | 1,000 |

* The mixed rehearsal saw the attack on Alderwick. Its [simulation trace](../design/simulation-trace.md) peaked at 10.8 ms, with 3.0 ms in input, 3.6 in players, 0.7 in the world, 0.1 in drops, 1.0 in enemies, 1.9 in projectiles and 0.4 in encounters. Rounding affects the sum. The longest gameplay save took 13.9 ms. The [earlier 893.2 ms gap](networking-0350.md#200-connected-clients-on-loopback) did not recur. Its cause is still unknown.
* The Rookhaven and Alderwick trading pairs completed six exchanges each. All four balances matched. In Selka the two staged parties fought Vessa and Hadrun concurrently, completed both handoffs and won both fights.
* The first 1,000-client setup stopped after 500 admissions had been reported. A registration received the explicit `saving` refusal while a gameplay write was outstanding. No measured interval started. The runner now logs and bounds [pre-play retries](../design/realm-ladder.md#save-contention-before-the-timer) on that refusal only. The fresh repeat used **zero retries**. This leaves an intermittent admission risk. The server still refuses unsafe writes. No admission error was discarded from measured play.

The [recovery rehearsal](recovery-0360.md) covers an interrupted 0.35.0 upgrade, restoration from committed files, a simulated storage failure and reconciliation. The local results cannot establish public bandwidth, encrypted performance, host-loss recovery or [continuous day-long behavior](../design/day-observation.md). There was no load on the public service. The [public capacity rule](../requirements/DD-006-capacity.md) still requires a separate generator and representative encrypted path.

## Verification

The local test suite passed all 1,276 tests, including 218 behavior examples. The source guide covered 838 entries. Vaultbench checks and all local links in the changed documents passed. The release build checked 186 asset paths and digests, seven shipped packages, 43 tool packages and 23 texture maps.

All 14 selected browser suites passed. They covered obstacle contact, forest and wall transitions, viewport recovery, maximum detail, controls, landscape cameras, mobile safety, tablet menus, mobile startup, languages, reconnect, public play, responsiveness and cache updates. At 1920 × 1080 the [maximum detail test](../../tests/ultra-clarity-browser.mjs) retained 64,016 mage triangles, 2,048-pixel shadows, environment lighting and multisampling on both desktop and simulated touch. Neither view had a pinhole in the sample. In the [responsiveness check](../../tests/responsiveness-browser.mjs) all 30 casts showed their first pose before confirmation with 0, 80 and 150 ms of added round-trip delay.

## Live rollout

[Source revision 3556fa3](https://github.com/mirdadusi/velthrain/commit/3556fa3b551cc6cd8804a43cfb675142574a86e4) went live on [inspaired.tech](https://relax.inspaired.tech/velthrain/) at 09:50 UTC on 26 December 2026. A first deployment stopped before switching while an open connection remained. It closed naturally. The repeat passed both idle checks, 1,276 game tests and 31 hosting checks. The old release captured a private checkpoint after shutdown and the new one verified it. Independent readback matched the roster, market and progress identifier after restart.

All 100 public build files matched the tested build by SHA-256. The Relax menu linked to the game. A Czech touch browser opened 0.35.0 before the switch, closed the tab and reopened 0.36.0 with the same browser cache and an active service worker. A fresh profile also reached sign-in and reloaded without HTTP or page errors. The service worker cached the 397,502-byte ground texture. Both public texture resolutions matched the tested bytes.

Three successive dashboard samples were ready with 200 seats, zero save failures, no warnings or critical alerts and no automatic restarts. These were idle checks. The rollout used existing included resources. No public load, paid service, new runner or native store submission was needed.
