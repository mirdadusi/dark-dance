---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Sustained exploration and tablet recovery · 0.34.6

On 25 December 2026 UTC we compared [0.34.5](https://github.com/mirdadusi/velthrain/commit/aea101b) with 0.34.6 on an Apple M2 Pro using Chrome 159.0.8154.113 and ANGLE Metal. Gameplay measurements used local worlds. Xcode listed the iPad as unavailable and no Redmi tablet was connected. The [physical checks](../guide/frame-time.md#extend-the-test-to-twenty-minutes) remain open.

## A pause after switching to Low

The [sustained route](../design/sustained-play.md) uses the real production browser client, one synthetic multiplayer connection and six nearby mages. It exercises Rookhaven, the Crypt, Veilfall and Sanctuary. Each transition sets the destination directly. Movement, casts and simulation updates continue at each stop. The browser sends the spell commands. The fixture supplies mana and temporary protection so the route can repeat.

In the first ten-second 0.34.5 pass, an in-game change from Balanced to Low preceded two gaps of 883.4 and 500 ms. A one-minute repeat recorded 1,216.7 ms at Rookhaven and 516.6 ms at Veilfall. The first long tasks began 20.9 and 2.4 ms into their respective stops, before the first spell press. The largest measured simulation and message preparation times at those stops were 4.4 and 4.3 ms. Starting directly on Low produced a 50 ms maximum over one minute. Starting from Balanced retains different textures, light counts and camera distance, even with the same 822 × 494 drawing buffer.

The pauses varied between runs. In a separate instrumented 30-second pass on the old build, the worst interval fell to 133.3 ms. Browser processes can share driver caches. A faster repeat alone cannot establish a fix. We also counted program links before and after each crossing and measured the cost in Settings.

### Changing lighting before travel

The following 15-second runs used the same route, in the order shown. The transition includes menu interaction and 500 ms after closing the panel. Each site shows links after receiving the state and the maximum animation callback gap, in milliseconds.

| Run | Settings links / max gap | Rookhaven links / max gap | Veilfall links / max gap |
| --- | ---: | ---: | ---: |
| 0.34.6 first | 77 / 133.3 | 3 / 16.8 | 10 / 49.9 |
| 0.34.5 | 20 / 166.7 | 25 / 116.7 | 29 / 100.0 |
| 0.34.6 repeat | 77 / 50.0 | 3 / 16.8 | 10 / 50.0 |

[Lighting preparation](../design/travel-preparation.md#switching-graphics-in-settings) submits more work during the change. The trade-off includes variants for hidden city geometry and waterfalls even if the player stays in Sanctuary. A settings change can still feel slow. On both new passes, shader linking on the road fell and the previous long pauses did not recur. These observations cannot rule out a cold driver stall on another device.

## First visits from the map

The [map profiler](../../tests/travel-profile.mjs) included 350 ms of focus before the command. The first pair used 0.34.5 then 0.34.6. A second pair reversed the order. The table shows milliseconds from receipt of the destination state to the first WebGL submission. Actual presentation can take longer. A separate functional browser check overlapped part of the second pair.

| Profile and arrival | First pair, previous → new | Reversed pair, previous → new |
| --- | ---: | ---: |
| Touch Low, Veilfall | 51.4 → 49.1 | 50.8 → 47.7 |
| Touch Low, Wyrmwater | 33.5 → 20.0 | 33.1 → 24.0 |
| Mac Ultra, Veilfall | 39.5 → 18.8 | 39.4 → 20.7 |
| Mac Ultra, Wyrmwater | 41.6 → 21.5 | 42.9 → 23.5 |

A separate instrumented old build spent 14.3 and 11.0 ms constructing Neris and Thane on the arrival path at Low and 16.1 and 16.5 ms at Ultra. [Staging the existing elders](../design/travel-preparation.md#preparing-river-elders) and [using spare terrain worker capacity](../design/terrain-streaming.md) leave no new travel authority on the client. A surprise cut can still outrun both jobs.

The [previous 118.6 ms draw gap](viewport-0345.md#travel-still-has-slow-frames) included a map visit. The profiler now separates intervals between two covered draws, two active draws and a boundary crossing. In the first two-circuit Low comparison, the longest covered interval was 117.0 → 118.6 ms. The longest interval between active draws was 59.4 → 61.0 ms. The maximum callback interval was 33.4 → 33.3 ms. Covered online Low intentionally draws at 10 fps. The active draw gap still warrants investigation. The matching Ultra active draw gap was 43.2 → 22.9 ms. Both builds ended the map route with 473 live buffers on Low and 679 on Ultra.

## Preserving the picture

[City and combat comparisons](../../tests/visibility-browser.mjs) passed on both presets, covering the ordinary views, attack cues and the ice and time spells beside the waterfall. The [allocation comparison](../../tests/asset-budget-browser.mjs) recorded equal geometry, texture and network bytes at each fixed preset. These checks cover selected scenes. Driver shader caches are outside those counters.

## Returning to a zoomed game

The [input regression](../../tests/controls-input.test.js) covers a held stick and spell when the browser hides the page without a matching release. The [viewport replay](../../tests/viewport-steps.js) also moved a 2× page by 300 × 196 CSS pixels with only a visibility notification on return. On 0.34.5 the aim rectangle and game frame could still refer to the old position.

The [browser test](../../tests/viewport-browser.mjs) caught a second failure. After restoring a page from history, releasing the original steering finger could generate a click on the pause overlay and resume the solo game. The [controls](../../src/client/controls.js) now suppress that synthetic click when a touch started on the play surface and ends with a panel open. A new menu touch still works.

* Chromium exercised a real change of focused tab and a separate back and forward history restoration. We observed hidden, freeze, resume and visible on the same document. Under 2× zoom, the stick returned to neutral, lifting the previous contact left the menu open and a new touch resumed the game. A new drag moved the same mage. The game then rotated at 1.6×, returned to landscape and cast a spell.
* Playwright WebKit replayed a silent viewport pan while hidden and a change of visibility on return. The pause menu, fresh touch, rotation and spell checks passed. This is a desktop WebKit replay. We still need Safari on a physical iPad Pro to cover browser controls, split-screen and interruptions by other apps.
* The map and shader comparisons above used the first 0.34.6 production candidate, `index-CIY4Eo--.js`. The control fix produced `index-Ewt3zF3a.js`. The render module stayed `view-Bg5wb8vU.js`. Both tab tests ran against the updated controls.

## One minute of touch input

The [local performance test](../../tests/local-profile-browser.mjs) ran for 60 active seconds in solo play on the final production client. The first attempt walked into Thornwood where a panel interrupted casting. For a repeatable rehearsal the mage used short alternating strides near Sanctuary. We used the touch layout at fixed Low, rotated the camera, held and reversed the stick, then tapped six spells while turning. The route measured 3,599 frame intervals, p95 and p99 of 16.8 ms, a maximum of 33.4 ms and no intervals of 50 ms or more. The 149 available GPU samples had a 4.2 ms p95. No diagnostics were sent. This healthy Mac result leaves the original Redmi Pad SE report open.

## Four twenty-minute sessions

We ran the [sustained profiler](../../tests/sustained-profile.mjs) serially from 20:11 to 21:32 UTC on the final production client. The Mac was on AC power. Each mode kept a single browser context, renderer and socket through 40 circuits of four locations. Across the four sessions we recorded 288,043 active callback intervals, 48,033 state packets, 640 stops and 1,920 casts. Every stop recorded three casts. No callback interval or draw gap reached 250 ms. Each session had callback p95 of 16.7 ms and p99 of 16.8 ms.

| Mode | Buffer sampled at every stop | Max callback | Draw p95 / p99 / max | Press to send p95 / max |
| --- | --- | ---: | ---: | ---: |
| Balanced to fixed Low | 822 × 494 | 50.0 ms | 18.5 / 19.9 / 74.8 ms | 28.7 / 33.5 ms |
| Fresh fixed Low | 822 × 494 | 50.0 ms | 18.5 / 20.0 / 74.6 ms | 28.9 / 33.6 ms |
| Low with automatic quality | 822 × 494 | 50.1 ms | 18.5 / 20.1 / 76.1 ms | 28.7 / 32.7 ms |
| Mac Ultra | 2880 × 1800 | 50.1 ms | 18.9 / 20.5 / 63.6 ms | 31.0 / 33.2 ms |

The switched session had a separate 100 ms maximum callback interval during the settings transition. It registered 77 shader links then three more in Rookhaven. The automatic run stayed within the Low ceiling. In a separate [imposed slowdown](../../tests/adaptive-browser.mjs), both releases stepped through buffer widths 822 → 658 → 731 → 822 without losing the WebGL context.

Press to send measures browser pointer dispatch to the outgoing spell command. This time excludes OS input, the trip to the host and display presentation. Playwright's slowest complete interaction, including waiting for the button and dispatch, was 195.5 ms. The longest local simulation and encoding step was 9.8 ms. A separate [responsiveness check](../../tests/responsiveness-browser.mjs) with 150 ms of simulated round-trip delay saw all ten local poses start before confirmation, with a 17.8 ms maximum to pose and a 212.9 ms maximum to confirmation.

| Mode | Used JS heap at entry / sampled peak / end in MiB | Live buffers at last 16 Sanctuary visits | Peak buffers |
| --- | --- | ---: | ---: |
| Balanced to fixed Low | 47.1 / 73.7 / 61.0 | 828 | 880 |
| Fresh fixed Low | 39.3 / 69.5 / 51.6 | 726 | 770 |
| Low with automatic quality | 46.1 / 73.0 / 47.6 | 726 | 770 |
| Mac Ultra | 29.5 / 82.2 / 47.5 | 806–822 | 878 |

Switching to Low kept 102 more live WebGL buffers at the last Sanctuary visit than starting at Low. The count measures object handles and does not specify their byte size. Heap samples can miss peaks between stops. Neither observation establishes a long-term memory bound. Investigate retained resources on the physical tablet before changing the quality of already visible models. Repeat on-device after rotation, backgrounding and sustained heat.

## Regression coverage

All 1,241 automated tests passed, including 211 behaviour scenarios. All four Vaultbench checks and the 815-entry source map passed. The browser suite also passed 21 checks spanning controls, sky, shadows, weather, Ultra clarity, tablet menus, diagnostics, local measurement, mobile startup and safety, cache, languages, the Cinder Ring, river quests, landscape, reconnect, worker loading, city interiors, responsiveness, recovery and exploration. The first 13 browser checks passed again after the touch fix. Both targeted tab recovery tests and all four sustained checks used the final bundle.

## Live rollout

[Revision 7c84a07](https://github.com/mirdadusi/velthrain/commit/7c84a07b07ef5731f1515400cfbb65c16f055546) went live at [Relax → Velthrain](https://relax.inspaired.tech/velthrain/) on 25 December 2026 at 21:34 UTC. The hosting checkout rebuilt the bundle and passed 1,241 game tests and 31 hosting and integration tests. All 100 files matched the tested build by SHA-256. The private snapshot verified before the switch and after startup. The saved roster, market and progress records matched. The existing release and backup retention policy remains in effect.

A disposable solo session on the public site passed three-finger steering and camera zoom, 2× browser zoom, a fresh drag, menu recovery, switching tabs, real history suspension and restoration, lifting the old contact while paused, deliberate resume, rotation and a spell cast. This session opened no multiplayer connection. The Czech mobile sign-in screen showed 0.34.6 on first load and reload. The service worker cached the 397,502-byte mobile texture. Both texture sizes matched the build, and the smoke check recorded no page exceptions or HTTP errors.

Three consecutive idle dashboard samples were ready, with no failures, alerts or warnings. The realm limit remains 200 simultaneous players. No public load test ran and no extra capacity, paid runners or services were used. The existing hosting allowance covered the rollout. Reopen online for 0.34.6. The [native wrappers](../../mobile/README.md) remain at 0.32.0.
