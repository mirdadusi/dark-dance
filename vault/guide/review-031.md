---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Velthrain architecture and performance review · 23 December 2026

**Keep the shared simulation, combat grids and compact replication. Fix the adaptive graphics controller and the cost of saving before expanding the realm.** The current design fits a browser RPG with an authoritative server. Its largest gaps are consistency on real mobile hardware and evidence for sustained multiplayer capacity. There is no measured reason here to replace the engine.

| Decision | Strongest evidence | Recommendation |
| --- | --- | --- |
| Combat targeting | 4.88× faster spread out and 5.45× faster in a crowd, with matching final worlds in the measured replays | Keep the grids and test mixed combat |
| Server delivery | Compact packets saved 34.2% estimated payload. Local direct sockets passed at 1,000. The earlier hosted encrypted run missed at 500 and 1,000 | Keep public admission at 200 |
| Saving | One deliberately heavy roster took 51.9 ms at p95 and 100.5 ms at worst to save against a 50 ms tick | Move expensive work off the game thread while preserving durable transactions |
| Tablet play | Adaptive quality can rise during repeated 800 ms freezes. Low applied during play leaves some higher costs in place | Fix the controller and verify both ways of entering Low on a Redmi Pad SE |
| Change safety | 853 tests passed. No static import cycles were found across 413 source files. Boss categories still appear in several systems | Keep the module boundaries and centralize the repeated decisions |

## What was measured

This review covers the local 0.31.0 working tree based on `2530c78` with the Android startup and tablet changes, including files outside that commit. The entry script for [the hosted game](https://relax.inspaired.tech/velthrain/) matched the local `index-DnSovcCx.js` byte for byte. The [status endpoint](https://relax.inspaired.tech/velthrain/realm-status) reported capacity 200. Neither check identifies the running server code. All new load tests ran on loopback with isolated data. No player saves or live test traffic were involved.

The [measurement file](../evidence/architecture-031.json) contains run-level results, versions, source and bundle fingerprints, and replay checksums. The test machine was an Apple M2 Pro with 16 GB, macOS 26.7.3 and Node 26.15.1. Browser runs used Chrome 159 on Apple Metal. Here p95 means the 95th percentile of observed durations. Roughly one observation in twenty can be slower. Where there were three runs, each column reports the median of those three statistics. A single worst sample remains useful for finding freezes.

## 1. Combat and simulation

Solo play and the server call the [same simulation](../../src/core/sim.js#L1919). The [host clock](../../src/server/realm-clock.js#L4) schedules 50 ms steps, catches up at most four at a time and limits backlog. Each normal server step divides into two 25 ms intervals. [Solo](../../src/main.js#L2086) uses frame time clamped to 100 ms and divides it into intervals of at most 33.3 ms. This keeps collision distances short while bounding catch-up work, a trade-off described in [Unity’s fixed timestep guidance](https://docs.unity3d.com/6000.0/Documentation/Manual/physics-optimization-cpu-frequency.html). Solo and online share rules but can advance differently through a pause.

### What the spatial grids buy us

I ran [the combat replay](../../tests/combat-profile.mjs) with **1,000 players** for 400 measured ticks after 25 initial ticks. I then forced the existing full-scan paths in memory. All other rules and inputs stayed the same. Across three pairs per scene, the final serialized world hashes agreed within each scene. The event counts also matched. These tests do not compare every event payload or prove equivalence for every encounter.

| Workload | Indexed mean tick | Full scan mean tick | Speedup on mean | Indexed p95 | Full scan p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 12 travel destinations | 2.828 ms | 13.794 ms | 4.88× | 3.942 ms | 15.617 ms |
| One village | 2.378 ms | 12.953 ms | 5.45× | 3.386 ms | 14.429 ms |

The [grids](../../src/core/battle-grid.js) group candidates near each target and preserve ordering for ties. [Ordered-scan tests](../../tests/combat-index.test.js#L92) check 1,000 actors at six ranges. [Swept collision tests](../../tests/leap.test.js#L62) cover a projectile that crosses an actor between samples. These are good reasons to keep the algorithm. We measured the combined benefit of the grids at high load. We did not establish the best cell size or the best population threshold.

**Where the result stops.** The replay uses the first spell. In a separate held-cast run, 1,000 players reached 1,507 simultaneous bolts and 4.782 ms p95. One mass arrival in that run took 41.82 ms. [Steering](../../src/core/sim.js#L1781) checks every enemy for each pursuing enemy, even for a 1.4-unit interaction. This can grow quadratically. [Area attacks](../../src/core/sim.js#L1163) can also visit whole lists. Measure mixed area spells, moving swarms and sieges, including 64 and 65 actors. If separation dominates, compare a grid updated as enemies move against the current ordered pass. A stale grid can change collisions.

## 2. Multiplayer and network cost

[Public replication](../../src/server/realm-stream.js#L220) shares a view across players in a cell, reuses unchanged rows and adds private data individually. Above 64 players a normal nearby list contains at most 12 mages. Self, friends, duel and trade participants, a lantern carrier and war participants can add more. At 1,000 connections a client will rarely draw anything close to 1,000 characters. [Epic’s Replication Graph](https://dev.epicgames.com/documentation/en-us/unreal-engine/replication-graph-in-unreal-engine) describes the same principle of sharing lists of relevant actors across connections.

[The server](../../src/rooms.js#L123) normally sends 10 updates/s above 128 players, keeps simulating at 20 Hz and skips backlogged sockets. [Interpolation](../../src/render/presentation.js) smooths displayed coordinates between authoritative states. Packet spacing does not measure touch-to-action latency. Measure that separately over real mobile networks.

| Local direct WebSocket test | Active | Slowest updates/s | Pooled p95 gap | Clock | Server CPU¹ | Payload | Restored |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 60 seconds | 200 | 9.98 | 106.5 ms | 100% | 17.9% | 28.9 Mbps | 200 |
| 60 seconds | 1,000 | 10.00 | 104.5 ms | 100% | 46.6% | 167.4 Mbps | 1,000 |

¹ Relative to one CPU core for the server process. Both runs rejected the extra connection, recorded movement and casting for every client in every ten-second interval, counted all chat participants and had zero unexpected disconnections. Reload checked the account count. The tests used filtered controls, a fresh world and two processes on the same Mac. They omit encryption, public network conditions, client rendering and mature inventories. The small gap difference does not show that serving more players improves delivery.

**Why keep 200?** The [earlier 0.16 host survey](../evidence/drowned-horizon.md#L14) tested a different build under encrypted loopback through Caddy on the VPS. At 200, p95 was 115.9 ms. At 450 the server used 95.7% of one core. At 500, delivery missed the target. At 1,000 the slowest client received 2.51 updates/s, p95 was 569 ms and the clock ran at 96.3%. The generator shared the host and missed its own input target. I reran the [release checker](../../tools/capacity-report.mjs) on the historical records. It rejected the 1,000-player result. Neither experiment establishes today's maximum on inspaired.tech.

### Separating projection from transport

The [projection benchmark](../../tests/replica-profile.mjs) runs two simulation ticks, shared preparation and production of all 1,000 recipient packets per cycle. It excludes sockets, storage and proxy work. Each trial discards 20 warm-up cycles for CPU timing and measures 60. The estimated payload uses the length of serialized strings over all 80 cycles at a nominal 10 Hz. It excludes transport overhead.

| Mode | Mean cycle | p95 cycle | Mean recipient stage | Estimated payload |
| --- | ---: | ---: | ---: | ---: |
| Plain, 12 destinations | 18.34 ms | 21.07 ms | 10.95 ms | 289.23 Mbps |
| Compact, 12 destinations | 18.18 ms | 22.19 ms | 10.75 ms | 190.20 Mbps |
| Compact, all sent to destination 0 | 13.28 ms | 16.42 ms | 7.48 ms | 214.78 Mbps |

Compact encoding reduced estimated payload by **34.2%**. The CPU difference is small and the p95 moved in the opposite direction from the mean. About 59% of the spread compact cycle was spent in the recipient stage, which includes lazy view construction. A concentrated scene cost less CPU here but emitted more data. Changing the destination also changes the encounters, so this is a workload comparison.

**Next measurement.** [Each new view](../../src/server/realm-stream.js#L264) still filters all foes, dangerous projectiles and effects. Count occupied cells, candidates and recipients per broadcast. Test scenes with friends, clan wars and active bosses before adding more spatial indexes. Preserve all cross-cell warnings and private loot rules.

## 3. Where each job belongs

| Job | Device today | Server today | Recommendation |
| --- | --- | --- | --- |
| Input and movement | [Reads controls](../../src/client/controls.js#L151), sends direction and intent, interpolates the local hero and other players | [Holds controls](../../src/server/realm-input.js#L5), validates motion, simulates collision and owns the final position | Separate actions from motion. Locally predict only the controlled hero, reconcile with server acknowledgements |
| Casting, jumps and hits | Selects aim. [Plays cast animation](../../src/render/view.js#L510), sound and feedback after the update arrives | [Resolves](../../src/core/sim.js#L1190) costs, cooldowns, range, trajectories, jumps and damage. [Moves each hero](../../src/core/sim.js#L1598) | Show reversible anticipation immediately. Keep impact, health, immunity, mana and cooldown confirmation authoritative |
| Monsters, bosses and time | Shows streamed states, animation, lighting and weather | Advances [encounters and the world clock](../../src/core/sim.js#L1930) | Keep AI and shared timing here. Compute local visual detail from shared time |
| Items, gold, trade and progress | Requests an action and displays the result | Resolves drops and validates [market](../../src/server/market.js#L126), [trades](../../src/server/trade.js#L95), clans and saves | Preserve the server as the sole writer for shared value. Retry only with deduplication |
| Graphics, navigation and sound | Generates terrain meshes, rigs, materials, particles, draws the scene and plans guide paths | Supplies map state and verifies movement. No rendered mesh stream | Keep drawing on-device. Move measured CPU-heavy geometry or route preparation to a device worker |
| Public realm | Reconstructs local views. Stores preferences locally | Persists characters, inventory and the world | Bound decode work. Add resume from a fresh authoritative snapshot |
| Private online party | Receives a full world, stores local rejoin metadata | Runs the simulation and produces [whole-world packets](../../src/net/hero-snapshot.js#L89) | Trial a versioned party delta format while preserving party-wide information |
| Solo | Runs all game rules and [saves locally](../../src/main.js#L1133) | No simulation for that session | Retain offline independence. Keep solo progress separate from online authority |

The [Android WebView](../../mobile/android/GameActivity.java#L30) and [iOS WKWebView](../../mobile/ios/Velthrain.swift#L64) host the browser game. The same code being shipped on a device and on the server does not mean every phone simulates the realm. [Online frames](../../src/main.js#L2113) skip the local world step. The general boundary agrees with [Epic’s networking overview](https://dev.epicgames.com/documentation/en-us/unreal-engine/networking-overview-for-unreal-engine).

### A held stick stops when Ultimate is tapped

**Reproduced at the protocol boundary.** I fed a constant direction at 30 Hz through [the real control filter](../../src/net/control-channel.js#L4) and [server input handler](../../src/server/realm-input.js#L5). The [Ultimate button](../../src/main.js#L1698) sends an [action without axes](../../src/main.js#L1579). The server turns missing axes into zero. The sender suppresses unchanged direction until its 160 ms refresh. Keyboard X and gamepad include direction with the action.

| Holding right with the action before tick one | 50 ms | 100 ms | 150 ms | 200 ms |
| --- | ---: | ---: | ---: | ---: |
| No action or keyboard Ultimate | 1 | 1 | 1 | 1 |
| Touch or mouse Ultimate at 35 ms | 0 | 0 | 0 | 1 |

These are simulated input values before game rules. The 150 ms duration depends on timing. Give continuous motion its own sequence and expiry. Action-only packets should neither clear motion nor extend its 300 ms lease. Send an explicit stop on release, loss of focus and opening a blocking panel. Test a held stick, tap, release, disconnect and rejoin on every input path.

### How long does a cast wait?

[Client sampling](../../src/main.js#L1751) runs at 30 Hz, with repeated direction filtered. The host consumes the tap on its next simulation step. The caster sees the confirmed event on the next broadcast. I instrumented the real loopback benchmark for one 20-second run on each side of the delivery threshold. Each observation starts immediately before a simulated client sends an Arc Bolt and ends on receipt and decoding of its own cast event.

| Players | Updates/s per client | Matched / sent | Median response | p95 response | p99 response | Aggregate payload |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 128 | 20 | 5,049 / 5,057 | 31.99 ms | 54.04 ms | 56.76 ms | 31.2 Mbps |
| 129 | 10 | 5,040 / 5,064 | 61.55 ms | 105.81 ms | 111.89 ms | 17.1 Mbps |

The lower rate conserved bandwidth and almost doubled the p95 wait. There were no overlapping requests for a player or orphan responses. Taps still pending at the cutoff were excluded. These observations omit physical input, the wait for sampling, WAN delay, rendering and display. They are separate from the 60-second capacity tests.

**Browser touch probe.** In a separate one-player public session, I tapped the actual Arc Bolt control 32 times per condition in touch-emulated Chrome. With no added delay the median time from pointer-down to the first animation callback after receiving the confirmed cast was **50.8 ms**, p95 **67.7 ms**. Adding 40 ms on each WebSocket leg gave a median of **133.5 ms** and p95 **167.9 ms**. All 64 taps received confirmations. This measures a browser scheduling point. Display scanout was outside the measurement. The controlled delay omits mobile radio behaviour, congestion and packet loss.

### Make a local action feel immediate without giving up authority

1. Show an initial hand pose, spell-button response or targeting indicator on the next device frame. Give each command an ID. Match it to the authoritative result, cancel on rejection and avoid replaying the opening animation or sound.
2. Keep a short history of the local player's unacknowledged movement. Predict from the last confirmed state using shared movement and collision code. On acknowledgement, drop old inputs, apply the server result and replay the remainder. Snap on teleports and reset on death or zone changes. Remote actors continue to interpolate. This follows the separation in [Epic’s movement documentation](https://dev.epicgames.com/documentation/en-us/unreal-engine/understanding-networked-movement-in-the-character-movement-component-for-unreal-engine).
3. [Jump and bolt height](../../src/render/view.js#L1245) advance at most 50 ms beyond a snapshot. At 10 Hz the height clock can plateau for half the 100 ms interval while horizontal position continues to blend. Use one presentation time for horizontal and vertical motion. Exercise 20, 10 and 5 Hz, delayed packets, landing, jumps through shots and PvP corrections.
4. Keep regular world updates batched. Compare a small, immediate acknowledgement for accepted or rejected combat inputs against the existing stream. Measure p95 tap-to-first-pose, correction distance, duplicate effects and added bytes under latency and jitter before changing the wire format.

### Private parties do more work on devices

I passed the same four-player world through both serializers for 200 measured ticks after 40 warm-ups. Results are medians of three trials. The private serializer averaged **52,143 bytes** per frame for the first receiver. The public delta averaged **1,057 bytes**. On this Mac the median run's mean decode cost was 0.162 ms versus 0.031 ms. Preparing four private packets took 0.130 ms versus 0.286 ms for public packets. Whole snapshots are simpler on the sender and heavier on the receiver.

The **49×** difference applies to decoded JSON size. It does not predict traffic over the wire. Invitations can negotiate WebSocket compression and the public view omits information. This experiment used the same public simulation for both encoders to hold activity constant. Preserve intended party visibility, owner-only data and rejoin behaviour. Measure actual compressed bytes and handset CPU before migrating.

## 4. Saving and loading

The server [checks every three seconds](../../src/rooms.js#L217) and after [progression events](../../src/rooms.js#L572). It [serializes the roster](../../src/server/party-store.js#L57) including offline characters, then [writes, flushes and replaces the file](../../src/server/party-store.js#L218) on the same thread that advances every room. This protects the preceding snapshot and simplifies rollback. [Node’s event loop guidance](https://nodejs.org/learn/asynchronous-work/dont-block-the-event-loop) explains why both serialization and blocking file operations matter here.

The [roster stress test](../../tests/roster-scale.mjs) represented 2,048 accounts, 8,192 heroes, 221,184 unclaimed scrolls and 200 active characters. The 14,753,553-byte snapshot fit within 32 MiB. Profiles, character names, gold, drops and market comparisons passed on reload. Cold save took 278.2 ms and reload 297.6 ms.

| 24 repeated checkpoints | Median | p95 | Maximum |
| --- | ---: | ---: | ---: |
| Save duration | 35.1 ms | 51.9 ms | 100.5 ms |
| Simulated tick overrun | 1.9 ms | 3.1 ms | 53.9 ms |

This is a deliberately full synthetic inventory, with a save every measured cycle. It demonstrates the cost of a single blocking write. It does not estimate normal save frequency or production player count. With 24 observations the fixture’s p99 is its maximum.

**Priority.** Use one ordered writer and isolate serialization as well as file I/O. Measure the cost of producing immutable changes on the simulation thread. Coalesce ordinary movement saves. Give trades, purchases and rewards durable transaction identifiers and acknowledge success only after commit. Verify crash recovery, idempotent retry, account deletion, escrow and [existing clan rollback](../../src/server/party-store.js#L287). Include offline characters in every size test. A worker that still receives a full deep copy on every trade may keep much of the original cost.

**Solo needs separate profiling.** Every 2.5 seconds the [frame loop](../../src/main.js#L2099) can [clone](../../src/core/sim.js#L1966), encode and [write to localStorage](../../src/main.js#L200) synchronously. The public realm skips that path. Measure it with a mature solo save on the tablet. If expensive, persist changes asynchronously with a recoverable last good snapshot. Keep the existing save migration and offline path.

## 5. Device rendering, memory and freezes

The renderer already uses [instancing](../../src/render/world/breakable-art.js#L130), [smaller rendering buffers](../../src/client/mobile-runtime.js#L138), [shader preparation](../../src/render/view.js#L1604), [cancellable loading slices](../../src/render/slices.js#L12) and a [16 MiB idle geometry cache](../../src/render/actors/pattern-cache.js#L4). That cache limit excludes active meshes, textures, framebuffers and other GPU resources. [MDN’s WebGL guidance](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) recommends budgeting video memory and reducing draw calls and buffer size.

### What three runs per preset showed

[Chrome profiling](../../tests/frame-profile.mjs) used a fresh touch viewport of 1280 × 800 at 1.5× density, fixed quality at launch, adaptive quality off, one player, and eight seconds of keyboard-driven movement, turning and casting per run. Values below refer to that phase only.

| Preset | Game buffer | Mean calls/frame | Mean triangles/frame | Median run p95 interval | Longest interval across runs |
| --- | --- | ---: | ---: | ---: | ---: |
| Low | 960 × 600 | 95 | 311,115 | 16.7 ms | 16.8 ms |
| Balanced | 1280 × 800 | 124 | 699,070 | 16.7 ms | 266.7 ms |

Low submitted about 55.5% fewer triangles than Balanced on the same revision. One Balanced run still averaged 58.1 FPS while recording the 266.7 ms interval. The other two did not reproduce it. This isolated observation identifies a symptom. It cannot attribute the delay to GPU, browser, server or caching. [Android’s frame stability guidance](https://developer.android.com/games/optimize/framerate) explains why averages can hide hitches. The [Redmi Pad SE feedback](../../mobile/play/closed-test-feedback.md) remains open pending physical verification.

### A repeatable controller error

The [adaptive quality controller](../../src/client/mobile-runtime.js#L88) counts consecutive slow frames but returns early for the first two intervals longer than 250 ms and at most two seconds. A normal frame resets the streak. Frequent separated stalls vanish from its smoothness calculation. The [game](../../src/main.js#L2096) passes the raw interval when adaptive quality is active.

| Repeating pattern over 1,800 frames | Effective FPS | End quality starting at Balanced | End quality starting at Low |
| --- | ---: | --- | --- |
| 14 smooth intervals at 60 Hz, then 250 ms | 31.03 | Emergency 0.60 | Emergency 0.60 |
| Same, then 251 ms | 30.97 | Balanced 1.00 | Low 0.75 |
| Same, then 800 ms | 14.52 | Balanced 1.00 | Low 0.75 |

Three initial 300 ms frames first lowered Balanced to Low. With the 800 ms pattern after that, quality **rose to Balanced at 48.68 s**, despite an effective 14.63 FPS by that point. With an explicit Low ceiling it stayed at Low and missed the emergency step. This is a deterministic logic defect. It does not explain what initiated the tablet freeze.

**Fix first.** Preserve the explicit background reset. Record recurring foreground stalls in a rolling window and inhibit promotion until it is genuinely smooth. Retain the single-interruption and stable 30 Hz cases in [the controller tests](../../tests/mobile-runtime.test.js). Track whether reducing resolution actually helps each class of stall.

### Other risks worth testing

- **Two different Low settings.** [Changing quality](../../src/main.js#L269) resizes a live view. A Balanced start allocates seven fire and missile lights versus three on a mobile Low start. This is intentional to avoid shader rebuilds during battle. [Light budgets](../../src/render/frame-budget.js#L17), [fires](../../src/render/realm.js#L615), [missiles](../../src/render/view.js#L173) and [initial texture downsizing](../../src/render/loading.js#L36) are chosen during setup. Test fresh Low and switched Low separately. Explain or reapply startup-only settings during a safe transition.
- **Unbounded urgent work.** During live play, [nearby combatants](../../src/render/view.js#L1444) can [finish entire rigs synchronously](../../src/render/actors/approach.js#L15). [Terrain](../../src/render/terrain-cache.js#L70) can also finish several nearby tiles after travel. Measure both. Provide cheap combat silhouettes and clear danger markers first, then budget cosmetic detail across frames. Trial transferable vertex arrays from a device worker for [terrain preparation](../../src/render/realm.js#L267). Keep graphics objects and uploads on the render thread.
- **Route planning.** A [local flood](../../src/world/paths.js#L134) allocates two arrays totalling 1.59 MiB for a normal city search or 2.64 MiB for a long non-abyss search. The castle escape route took 8.59 ms median and 9.48 ms p95 on this Mac, over half a 60 Hz frame. Four other approaches took at most 1.59 ms p95. [Retry logic](../../src/world/paths.js#L223) computes a path it discards when a previous retry already failed. Check the guard first, reuse scratch buffers, then test direct paths against existing collision rules.
- **Startup and recovery.** [iOS](../../mobile/ios/Velthrain.swift#L270) can accept the [initial Reload button](../../index.html#L122) as readiness. Align it with [Android’s startup state](../../mobile/android/GameActivity.java#L35) and [the page signal](../../src/main.js#L2138). On failed [view preparation](../../src/main.js#L1203), ensure disposal also removes the [resize listener](../../src/render/view.js#L277). Verify repeated retries with heap snapshots. On network loss the [client](../../src/main.js#L1487) returns home. Consider bounded reconnect with a fresh baseline and no automatic replay of purchases.

## 6. Architecture and change safety

The [source graph](../../tools/code-atlas.mjs#L72) counted 413 files under `src/`, including CSS and localization data. 393 were reachable from the browser, 112 from the server and 93 from both. The simulation reached 89. The separate moderation entry accounted for the remaining file. There were no detected static cycles or unreachable files. Reachability includes lazy imports and does not measure bundle size or simultaneous memory use.

[The browser entry](../../src/main.js) has 85 direct local dependencies, [the renderer](../../src/render/view.js) 65 and [the simulation](../../src/core/sim.js) 33. More useful than the counts is the change required to add a regional boss. [Quest feedback](../../src/main.js#L1800), [boss selection](../../src/main.js#L1954), [rendering](../../src/render/view.js#L949) and [proximity](../../src/render/view.js#L1279) each restate different lists. Extend the existing [region catalog](../../src/expeditions/regions.js) with named per-feature policies. Preserve exceptions explicitly. Keep the simulation independent of the renderer. Separate network session handling, panel updates and event presentation gradually as these features change.

### Recommended release criteria

These are proposed changes to verification, except for the existing [capacity requirement](../requirements/DD-006-capacity.md). All 853 automated tests passed on this working tree, including the existing control and combat tests. Their scope leaves room for the reproduced defects. I found no checked-in workflow in this checkout enforcing device or multiplayer performance on release.

| Order | Change | Evidence required to close it |
| --- | --- | --- |
| 1 | Correct the movement protocol and adaptive controller | Automate the two replays. Preserve explicit stop, lease expiry, background reset and stable frame caps. Verify repeated stalls prevent quality increases |
| 2 | Establish tablet responsiveness | Repeat the original route on the physical Redmi, then a 20-minute city, dungeon, crowd and spell run in each of fresh Low, switched Low and adaptive. Record p95, p99, worst gap, frames ≥250 ms, touch latency, memory and thermal state. Separate loading, gameplay and menus. Compare on iPad and Mac |
| 3 | Improve local feel | Measure first pose and authoritative response separately at 0, 80 and 150 ms added round trip with jitter. Test simultaneous movement and casting, including a rejected spell. Require one effect per accepted command, correct rollback and unchanged server outcomes |
| 4 | Isolate persistence | Run a mature mixed roster through repeated rewards and trades while measuring event-loop delay and all-room tick p99. Require exact recovery of balances and no duplicate transfers after forced failure or restart |
| 5 | Verify the hosting limit | Use a separate generator against an isolated, production-equivalent build with encryption. Start at 200, then try 350 and higher only with headroom. Include a sustained siege, scattered combat, long sessions and slow receivers. Require 99–101% clock, at least 8 updates/s per player, pooled p95 gap under 200 ms, input and gameplay checks, plus successful restore. Inspect worst-client tails too |

[Replay instructions and probes](../evidence/architecture-031-replay.md) · [Measurements](../evidence/architecture-031.json) · [Earlier review](review-030.md) · [Capacity procedure](../capacity.md)
