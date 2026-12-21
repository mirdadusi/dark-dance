---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Iron Vigil · 0.15 verification

**21 December 2026 · Keep public admission at 200.** The 1,000-player gameplay target is open. The [capacity procedure](../capacity.md) separates CPU work, direct sockets and encrypted hosting. This record covers 0.15.0, Git source tree `1c36630b1b66` for `src/`. The prior release was 0.14.0 at `4481bcc`.

## What passed

| Requirement | Evidence |
| --- | --- |
| [DD-001](../requirements/DD-001-clock.md) | Short delays of 160 and 515 ms recover in fixed steps. A one-minute suspension has bounded work. |
| [DD-002](../requirements/DD-002-frames.md) | Private drops, inventory, nested gear changes, cell changes, priority players and a reset after a skipped send pass the projection tests. |
| [DD-003](../requirements/DD-003-controls.md) | Stop, turn and spell commands send immediately. Eight accepted orders survive expiry of a held direction. |
| [DD-004](../requirements/DD-004-combat.md) | Frozen sword, interrupted cast, death transition, foot support and bow draw tests passed. See the [warband](../../previews/iron-warband.jpg) and [eclipse encounter](../../previews/iron-vigil.jpg). |
| [DD-005](../requirements/DD-005-gear.md) | Both mages share geometry safely between inspection modes. Inspect the [face studies](../../previews/iron-faces.jpg) and [breastplates](../../previews/iron-armor.jpg). The close-ups still show modeled hair and facial forms. |

Opening DD-005 through Vaultbench in VS Code exposed the requirement and its verification links. **Dark Dance · Run open requirement** ran just the armor scenario and passed.

The hosting checkout passed 330 Node tests, including 10 scenarios read from the six requirements. A passing test that rejects a slow server checks the reporting rule. It cannot certify [DD-006](../requirements/DD-006-capacity.md). The Relax Zone suites passed 31 other tests. Twenty browser journeys exercised solo play, shared accounts, trading, controls, rifts, bosses, weather and the mirror during development. Playwright WebKit and Chromium shared a local realm, exchanged chat, rotated, took quests and transferred the same sign-in at the waterfall. Mobile viewports were emulated. Physical devices remain unverified.

## Final active-player runs

Each test registers fresh accounts on an isolated server, rejects the first player over its configured limit, requests travel across 12 destinations, samples continuous movement and requests two casts per second at 30 Hz. The client filter sends changed controls and periodic renewals. Control readings and sent packets are per player. Outbound traffic counts application payload. The gap measures time between received updates.

### inspaired.tech · encrypted loopback

| Players | Input | Seconds | Samples/s | Sent/s | World speed | Min updates/s | p95 gap | Outbound | Benchmark |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1,000 | client | 60.09 | 14.2 | 5.3 | 97.9% | 2.58 | 568.9 ms | 87.6 Mbps | Fail |

1,000 connected, 1,000 received chat and 0 disconnected unexpectedly. The roster reloaded 1,000 accounts. Peak game memory was 216 MiB. The game used 93.9% of one CPU and the generator used 72.2%. An additional Caddy process handled TLS. The generator and proxy competed with the server on this two-vCPU, 3.7 GiB machine running Node 22.23.2. The test ran at reduced priority and did not connect synthetic players to the public game.

| Ten-second interval | Moved | Cast |
| --- | ---: | ---: |
| 0–10 s | 1,000 | 1,000 |
| 10–20 s | 1,000 | 1,000 |
| 20–30 s | 1,000 | 1,000 |
| 30–40 s | 1,000 | 1,000 |
| 40–50 s | 1,000 | 1,000 |
| 50–60 s | 1,000 | 1,000 |

**DD-006 failed.** The server delivered only 155–156 updates in a minute. World speed rose from 55.3% in the earlier staged client run to 97.9% here, while the p95 gap rose from 523.8 to 568.9 ms. Protecting combat ticks alone cannot make this workload playable. The release report rejected clock drift, update cadence and control sampling. The runs used different starting worlds and admission sequences, which limits the comparison.

### Public limit rehearsal · encrypted loopback

| Players | Input | Seconds | Samples/s | Sent/s | World speed | Min updates/s | p95 gap | Outbound | Benchmark |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 200 | client | 60.00 | 29.5 | 5.9 | 100% | 10.00 | 114.3 ms | 43.5 Mbps | Pass |

The same release used an isolated 200-seat configuration. It rejected client 201 and reloaded 200 accounts. All 200 connected players received chat. There were 0 unexpected disconnects. Every ten-second interval included at least 200 moving players and 200 successful casters. Peak game memory was 198 MiB.

### Development Mac · direct WebSockets

| Players | Input | Seconds | Samples/s | Sent/s | World speed | Min updates/s | p95 gap | Outbound | Benchmark |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1,000 | client | 60.00 | 29.6 | 6 | 100% | 9.98 | 105.2 ms | 269.1 Mbps | Pass |

On Node 26.15.1 all 1,000 mages moved and cast in every ten-second interval. Every client received chat and 599 updates. No unexpected disconnects occurred. All accounts reloaded. Peak game memory was 324 MiB. This run excludes the proxy, TLS and internet delays.

### Combat in isolation

The [simulation profiler](../../tests/combat-profile.mjs) ran 1,200 fixed steps per case on the same development Mac. The tick budget is 50 ms. Travel to the destination and warm-up precede these samples. This test excludes network delivery and rendering.

| 1,000 mages | Successful casts | Peak projectiles | Mean tick | p95 tick |
| --- | ---: | ---: | ---: | ---: |
| 12 destinations | 120,000 | 785 | 1.916 ms | 2.749 ms |
| Continuous cast | 172,000 | 1,540 | 2.225 ms | 3.518 ms |
| One village | 120,000 | 500 | 2.043 ms | 2.841 ms |

## Where server time went

The same host ran the [projection benchmark](../../tests/replica-profile.mjs) on both versions. Each sample covers two 50 ms combat steps, shared state and 1,000 recipient messages. After 20 warm-up cycles the next 60 gave these timings. Some actor data is prepared lazily during projection.

| Version | Simulation mean | Shared preparation mean | Viewer work mean | Total mean | Total p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0.14 | 37.67 ms | 15.35 ms | 70.39 ms | 123.41 ms | 164.10 ms |
| 0.15 | 20.01 ms | 4.06 ms | 45.51 ms | 69.57 ms | 98.29 ms |

Mean CPU work fell by 43.6%. At the 95th percentile, preparation alone used almost the entire 100 ms delivery budget. This excludes real socket writes, storage, encryption and the client processes.

## Earlier staged run on the host

This run preceded the final bounded clock recovery and private snapshot optimization. The last two stages used the same evolving world. The figures describe an earlier build and do not establish a safe public limit. The benchmark stopped with a failed result after reloading all 1,000 accounts.

| Players | Input | Seconds | Samples/s | Sent/s | World speed | Min updates/s | p95 gap | Outbound | Benchmark |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 200 | client | 60.01 | 29.4 | 5.9 | 100% | 10.00 | 116.4 ms | 44.1 Mbps | Pass |
| 350 | client | 60.02 | 28.4 | 5.9 | 100% | 9.98 | 126.3 ms | 73.9 Mbps | Pass |
| 500 | client | 15.02 | 24.6 | 6 | 99.2% | 7.06 | 219.3 ms | 75.8 Mbps | Fail |
| 750 | client | 15.13 | 18.7 | 5.7 | 84.3% | 4.30 | 341.6 ms | 78 Mbps | Fail |
| 1,000 | client | 60.00 | 14.8 | 5.5 | 55.3% | 2.75 | 523.8 ms | 76.6 Mbps | Fail |
| 1,000 | raw | 60.13 | 7.7 | 7.7 | 56.1% | 2.81 | 532.3 ms | 56.2 Mbps | Fail |

## Decisions and follow-up

Follow the [clock and replication decision](../design/ADR-001-realm.md). The development benchmark checks over 90% world speed. The release requirement is 99–101% with at least eight updates per second per player, a p95 gap below 200 ms, at least 27 control samples per second and sustained movement and casts.

- [ ] Repeat with an independent generator and measure server, proxy and network time separately.
- [ ] Profile socket delivery and message size under a crowded boss encounter before splitting server work. Preserve one writer for combat and inventory.
- [ ] Verify save recovery after a longer soak and compare inventory contents as well as account counts.
- [ ] Check inspection, spell interruptions and thermal performance on physical Android and iOS devices.
