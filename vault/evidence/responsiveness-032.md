---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Performance and responsiveness · 0.32.0

**23 December 2026. Keep admission at 200.** The earlier 0.32.0 capacity build passed a one-minute external trial at that population. An earlier build passed 350 and missed the delivery target at 400. Physical Redmi Pad SE playability remains open. See the [closed-test record](../../mobile/play/closed-test-feedback.md) for the initial tablet report, deployment and Android rollout.

[Original review](../guide/review-031.md) · [DD-070](../requirements/DD-070-responsiveness.md) · [Frame timing](../guide/frame-time.md) · [Host reproduction](../capacity.md)

## What the player sees

The device predicts walking, begins a casting gesture and prepares terrain and routes. The host checks collisions and decides hits, mana, items and rewards. The new input sequence confirms which motion the host actually stepped. A rejected cast cancels the gesture. A touch Ultimate does not interrupt movement or keep a stale stick alive. Jump and projectile height follow the displayed path. The [unit tests](../../tests/responsiveness.test.js) include stale and delayed acknowledgements, explicit stops, a 300 ms movement bound and a landing across sparse updates.

The [browser test](../../tests/responsiveness-browser.mjs) used a 1280 × 800 touch viewport at 1.5× density on a Mac. Each cell below shows the median in milliseconds from pointer down to the local preparing cue, then to receipt of the server cast. Each condition used ten taps. Delayed runs varied inbound delivery by up to 6 ms. All 60 taps produced the cue before confirmation, exactly one matching confirmation and no stuck cue.

| Extra round trip | Chromium cue / confirmation | WebKit cue / confirmation |
| --- | ---: | ---: |
| 0 ms | 17 / 38.3 | 11 / 52 |
| 80 ms | 16.3 / 141.1 | 9 / 133 |
| 150 ms | 16 / 206.1 | 12 / 205 |

The test observes a DOM attribute set during the update that drives the animation. Physical touch scanning, GPU presentation and display response remain unmeasured. [Reconnection tests](../../tests/reconnect-browser.mjs) cut real local public and private sockets, waited for a new baseline and cast again. [Ticket and retry tests](../../tests/reconnect.test.js) cover expiry and cancellation. The [platform guide](../guide/platforms.md) explains the 36-second retry window.

## Device work and stalls

On an Apple M2 Pro in Chromium 159, the eight-second move, turn and cast sequence averaged 60 fps at fixed Low and Balanced. At Low the draw buffer was 960 × 600 with 95 calls and 310,143 submitted triangles per frame on average. Balanced used 1280 × 800 with 121 calls and 693,740 triangles. The longest interval during either movement sample was 16.8 ms. Low had two intervals above 50 ms during loading through arrival, with a peak of 83.3 ms. Two forced ten-stop Low routes through both cities, interiors and dungeons reached 33 ms at worst. Forced travel skips map previews. These short probes preceded the last Settings text and timing readout update.

The [device worker comparison](../../tests/world-worker-browser.mjs) returned identical route steps. In 20 measured routes, p95 main-thread work fell from 8.7 ms to 0.1 ms for dispatch. Elapsed p95 increased from 8.7 ms to 11.6 ms. The trade buys time for controls and rendering. The small terrain cache had 29 of 32 tiles prepared at inspection. Worker failure falls back to local preparation.

[Adaptive graphics](../../src/client/mobile-runtime.js) now reacts to intermittent stalls even at Low. An 800 ms gap every fifteenth frame drives Low to the emergency tier and prevents premature recovery. Hardware tests still need the original route followed by twenty minutes of city, dungeon, crowd and spell activity. Compare fresh Low, Low switched mid-session and adaptive on the Redmi, an iPad and a Mac. Log active seconds, frame p95, p99, worst gap, count at or above 250 ms, touch feel, temperature and memory if available. Keep menu and loading observations separate.

## Server checkpoints and private parties

The [writer](../../src/server/checkpoint-writer.js) stages one background checkpoint at a time. It combines queued requests per room, captures live data, yields during dormant serialization, flushes a private file and replaces the previous save. A synchronous save supersedes outdated work. Progression and reward events retain a blocking checkpoint before notification. A rift victory test caught a regression in that order during development. Failed saves still use the host's retry and warning path.

[Repeated storage test](../../tests/roster-scale.mjs) with 2,048 accounts, 8,192 characters, 200 online, 221,184 drops and 24 samples per run checked restored balances, escrow, profiles and drops. Across three pairs, the median run's p95 initial save work fell from 46.6 to 7.1 ms. The final budget check measured 6.9 ms p95 capture, 51.9 ms p95 full publication and 2.8 ms worst sampled tick overrun. The 50 ms gate applies to initial work alone. Cold saves, trade and reward barriers, complete publication and crash recovery still deserve separate monitoring. This fixture does not establish a bound for a live siege.

[Private party measurements](../../tests/party-profile.mjs) alternated the two encoders for 40 warm-up and 200 measured ticks in a four-mage party. Each reconstructed first receiver's world matched the full state every tick. The compression estimate uses level-2 raw deflate with server context takeover. Counts exclude WebSocket headers, TLS and TCP. Three local runs gave these median means.

| Format | UTF-8 bytes | Compressed bytes | Encode for four | Decode for one |
| --- | ---: | ---: | ---: | ---: |
| Whole world | 51,982 | 9,084 | 0.136 ms | 0.172 ms |
| Private delta v3 | 3,756 | 682 | 0.152 ms | 0.024 ms |

Encoding uses slightly more CPU. Estimated compressed payload fell 92.5%. The public realm retains its own interest-filtered v2 protocol. Legacy party clients receive full snapshots. [Mixed-version checks](../../tests/party-stream.test.js) exercise roster changes, dropped sends, enemy order and private duel clocks.

## Independent host trial

A Mac generated real WSS sessions over one multiplexed SSH connection to an isolated loopback Caddy and Node process on the two-vCPU inspaired.tech host. Each fresh world ran for about 60 seconds with filtered 30 Hz control samples. All participants moved and cast in every full ten-second interval. Each trial rejected one extra client, recorded no unexpected disconnects and restored its full test roster. The host's public game and saved accounts were excluded. The test directory was removed and the public limit checked afterwards.

| Run | Players | World speed | Fewest updates | p95 gap | Game CPU¹ | Payload Mb/s | Restored |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| First | 200 | 100% | 599 | 164.8 ms | 50.2% | 29.4 | 200 |
| Stress | 350 | 99.9% | 576 | 181.7 ms | 70.2% | 51.4 | 350 |
| Missed | 400 | 99.9% | 509 | **212.3 ms** | 77.8% | 52.8 | 400 |
| After reward ordering fix | 200 | 99.9% | 599 | 165.9 ms | 46.2% | 28.7 | 200 |

¹ Game process CPU relative to one core. Proxy, SSH, generator and unrelated host activity are excluded. Payload measures received state message bytes. The target requires 99–101% speed, at least eight updates per second on average for the slowest client and a pooled p95 gap under 200 ms. The [report](../../tools/capacity-report.mjs) also checks input rate, gameplay, connections and recovery.

Only the final 200 trial includes the restored save barrier. A single tunnel can delay many connections together. No exact hosting ceiling follows from these runs. Before any increase, repeat on the final build with longer scattered and siege workloads, slow receivers and per-client tail measurements. There is no 1,000-player qualification.

## Candidate verification

The full Node suite passed 886 tests, including 143 executable Vaultbench examples across 70 requirements. Both browser engines passed delayed startup and failed download recovery. Each checked 20 touch and four desktop viewport sizes. The shared-session browser check covered chat, rotation, an elder quest and transferring the same mage between engines. Browser tests also covered the English and Czech interfaces and cache replacement.

Android and iOS wrapper sources target 0.32.0 build 3200. An unsigned Android build passed archive verification with an existing deprecated API warning. Swift compiled for arm64 and passed simulator type checks. These local checks preceded Android distribution. Physical testing is still pending. The web-only candidate package excludes older mobile binaries. The new GitHub workflow is configured for pull requests and manual runs. Its remote runner has not been exercised.

## Deployment verification

On 23 December 2026 the [hosted game](https://relax.inspaired.tech/velthrain/) was updated from 0.31.0 to 0.32.0, runtime commit `94ac937`. The deployment ran the full game suite and 31 hosting checks. The public health endpoint reported 0.32.0 and the realm still admitted up to 200 simultaneous players. The index, launcher, manifest, service worker and nine generated assets matched the tested files byte for byte. The index and launcher returned `no-cache` to revalidate on the next visit.

In two clean 1280 × 800 Chromium sessions, one identifying as Android 0.31.0 and one as 0.32.0, load the hosted page, wait for the service worker and reload. Enter solo, open Settings and check the reported client version, game 0.32.0, web build `D2On--69`, frame percentiles and touch editor. Both checks passed. These browser sessions did not exercise the native APK installer or physical WebView.

## Repeat locally

Use an idle machine with Chromium installed, Node 24 or 26 and an installed project checkout. The WebKit command takes the path to a Playwright WebKit launcher. [Raw host measurements](responsiveness-032.jsonl) intentionally include the missed 400-player run. The complete report returns exit code 1. Its final pair alone passes.

```sh
df -h .
npm run guide:check
npm test
npm run build
npm run test:responsiveness
WEBKIT_BIN=/path/to/pw_run.sh node tests/responsiveness-browser.mjs
FIXED_QUALITY=0.75 node tests/frame-profile.mjs landscape
FIXED_QUALITY=1 node tests/frame-profile.mjs landscape
FIXED_QUALITY=0.75 node tests/travel-profile.mjs landscape
node tests/roster-scale.mjs
node tests/roster-scale.mjs --background
node tools/capacity-report.mjs --independent vault/evidence/responsiveness-032.jsonl
tail -n 2 vault/evidence/responsiveness-032.jsonl | node tools/capacity-report.mjs --independent
```

## Tablet menus and school activation · 23 December 2026

[The closed-test record](../../mobile/play/closed-test-feedback.md#tablet-menus-and-combat--23-december-2026) separates tester observations from developer checks. The first trace from the hosted diagnostics excluded menu time. Version `KqaO8wkI` keeps aggregate response times and menu frame gaps in [optional reports](../guide/diagnostic-reports.md). A long update gap alone cannot distinguish a slow connection from a busy WebView.

Run `node tests/tablet-menus-browser.mjs` after building. [The test](../../tests/tablet-menus-browser.mjs) starts a temporary online realm, logs in a level 10 mage with zero gold, checks button positions at three viewport sizes and verifies the saved school after disconnecting. It also checks that the same navigation buttons remain connected during rapid taps. A clean local Chromium run measured 14–20 ms between click dispatch and the next animation-frame callback over eight interactions. This excludes the time between the physical touch and event dispatch, the final GPU presentation and the acknowledgement from the realm.

The [menu clock](../../src/render/frame-budget.js) reduces the covered world to at most ten draws per second on mobile Low. The online server continues simulating normally. The [portrait](../../src/render/conversation.js) can draw 342 × 384 pixels in place of 684 × 768 in this profile. A separate GPU submission probe counted 54,096 triangles per school preview frame after the change, down from 307,620 including shadows. The full-detail option preserves the detailed model. Face and armor inspection use the higher-detail geometry even on Low. Verify a real tablet under sustained play before closing the original report.
