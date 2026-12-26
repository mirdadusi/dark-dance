---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Multiplayer and world travel · 0.35.0

26 December 2026 UTC. [0.34.6](https://github.com/mirdadusi/velthrain/commit/446c35e) and the 0.35.0 delivery code ran on the same Apple M2 Pro with Node 26.15.1. All generated traffic stayed on the development machine. No paid runners, new subscriptions, external load or additional hosting capacity.

## Paired application traffic

The [replay](../design/network-profile.md) advances the real simulation twice per broadcast. Each workload used 20 warm-up and 60 measured broadcasts on each build. Both builds finished every pair with the same authoritative world digest and delivery counts. Each received packet was decoded outside the timed interval. The rates below assume ten broadcasts per second. They exclude transport, proxy, TLS, logins, input traffic and saves.

| Simulated mages | Workload | 0.34.6 Mb/s | 0.35.0 Mb/s | Reduction | 0.34.6 delivery p95 ms | 0.35.0 delivery p95 ms | 0.35.0 cycle p95 ms |
|---:|---|---:|---:|---:|---:|---:|---:|
| 200 | Rookhaven | 34.07 | 32.92 | 3.4% | 3.13 | 2.68 | 5.91 |
| 200 | Across regions | 18.64 | 14.86 | 20.3% | 5.38 | 5.52 | 8.50 |
| 200 | Selka boss | 40.66 | 39.52 | 2.8% | 2.48 | 2.97 | 5.37 |
| 200 | Castle Veyr | 46.25 | 45.04 | 2.6% | 3.22 | 2.65 | 6.35 |
| 200 | Slow receiver | 18.72 | 14.96 | 20.1% | 5.48 | 5.21 | 7.66 |
| 1,000 | Rookhaven | 230.35 | 224.60 | 2.5% | 10.27 | 9.93 | 18.99 |
| 1,000 | Across regions | 160.61 | 141.70 | 11.8% | 17.76 | 18.73 | 31.42 |
| 1,000 | Selka boss | 221.01 | 215.30 | 2.6% | 10.17 | 11.13 | 21.70 |
| 1,000 | Castle Veyr | 230.26 | 224.45 | 2.5% | 9.62 | 9.81 | 25.03 |
| 1,000 | Slow receiver | 160.62 | 141.71 | 11.8% | 18.35 | 18.69 | 44.94 |

At 200 mages the Rookhaven replay shared about 17 public row sets per broadcast. The distributed case needed about 181. Skipping unchanged room clocks helped most in distributed play. The first implementation saved 14.1% there and nothing in the concentrated fight. Omitting repeated owner status fields on compact connections then reduced bytes in every workload. The slow receiver missed twelve measured sends and needed six complete resets in each pair.

CPU results were mixed. At 200, city and siege encoding improved while Selka delivery p95 increased about half a millisecond. The boss workload uses two mages operating the mechanism with the remaining mages in the same room. The siege has 32 actual participants and the remaining players on the approach. At 1,000 the highest estimated traffic still exceeded 224 Mb/s and the slow-receiver cycle p95 reached 44.94 ms per pair of steps. Short profiles are sensitive to allocation, scheduling and garbage collection. They do not prove the host can sustain these populations.

## Recovery and compatibility

The initial [DD-077](../requirements/DD-077-zones.md) crossing test showed a witness on the road in the crypt. The missed crossing failed to reset the receiver after a pickup. The [invitation test](../../tests/realm-ownership.test.js) also failed to restore a complete party after an omitted projection. After the fix, two arrivals share three crypt guardians, a spell stays at the gate and the potion is present once. Invitation worlds remain independent.

[Gateway checks](../design/delivery-gateway.md) used a real local WebSocket and a controlled clock. The queue stopped growing at 262,183 bytes and both ends observed an abnormal closure at the simulated five-second deadline. Fast readers continued. [Clock and private field tests](../design/ADR-003-delivery.md) verify the prior receiver can reconstruct repeated timers, cleared effects and mutable equipment. The public state reader and compact tuple decoder are unchanged from 0.34.6. A [mixed WebSocket test](../../tests/commons.test.js) follows a compact mage from the road to the crypt and back with a connected version-one reader and a third client joining during the fight. It checks actor privacy, the complete returning view and the return to map patches.

## 200 connected clients on loopback

Direct WebSockets and an independent local server process used disposable worlds. Each test sent real inputs, rejected the 201st connection and restarted from a checkpoint. The mixed routes alternate travel and concentrated combat. Each included one scheduled Blood Moon attack. These are distinct from the clan siege replay above. The first mixed runs preceded the final fixes to roster retries and crossing notices. The one-minute crowd and second Alderwick run include those fixes.

| Route | Seconds | Updates per player | Worst player p95 / p99 | Longest gap | Clock | Payload Mb/s | Saves |
|---|---:|---:|---:|---:|---:|---:|---:|
| Rookhaven | 120 | 1,200 | 106.8 / 112.5 ms | 161.3 ms | 100% | 30.1 | 234 |
| Alderwick | 120 | 1,193 | 107.6 / 121.0 ms | 893.2 ms | 99.7% | 33.4 | 192 |
| One cluster | 60 | 600 | 105.0 / 113.1 ms | 132.0 ms | 100% | 25.0 | 21 |
| Alderwick repeat | 120 | 1,199 | 107.9 / 116.9 ms | 271.8 ms | 100% | 32.9 | 199 |

All four short workloads passed. No failed saves, unexpected disconnections, skipped server deliveries or missed activity windows. Each restored all 200 heroes with matching character progress.

**An 893.2 ms gap remains unresolved.** In the first Alderwick run it ended 14.1 seconds into the distributed phase. The server measured a 524.5 ms stall, including 475.8 ms in simulation and zero in broadcast. The slowest progress save completed about 304 ms after that stall, with 289.7 ms in flush. One extra write occurred. Timing alone cannot establish why the operation stalled or how much the host scheduler contributed. The same starting route on the final code had a 121.6 ms maximum in distributed play and 271.8 ms in the crowd. Its longest progress save was 47.5 ms, with no extra write. Keep both observations.

Reproduce with the [local workload](../capacity.md#local-endurance). Record the exit code and pass the JSON lines to the report tool. Use a fresh output file on each repetition.

```sh
VELTHRAIN_REALM_SIZE=200 node tests/realm-capacity.mjs 200 120 30 --play --soak --mixed --siege=alderwick >test-results/alderwick.jsonl
node tools/capacity-report.mjs --soak test-results/alderwick.jsonl
```

Use `--siege=rookhaven` for the other attack. For the concentrated run use `200 60 30 --play --soak --crowd`. These trials do not replace the two-hour [endurance check](../requirements/DD-006-capacity.md) or an independent encrypted trial. Keep public admission at **200**. In the [next milestone](../roadmap.md#036--high-load-and-disaster-recovery), collect a simulation trace around late steps and compare checkpoint phase times before testing a larger population.

## Build and verification

All 1,262 Node tests passed, including 215 executable Vaultbench examples. The source map, four vault checks, production build and third-party notice checks passed. The browser test for two public accounts confirmed that a friend beyond the crypt door appeared online with no visible neighbour, then joined the same fight. It also checked chat, clan membership, a restart and a fresh login.

The first marketplace browser test attempted the desktop shortcut after sign-in but during scene loading. Gameplay shortcuts are disabled until arrival. The [test](../../tests/market-browser.mjs) now waits for loading to finish and for the expected character to appear. Both reruns passed on desktop and touch, including a listing, cancellation, purchase and saved balances. The test change left the production bundle unchanged.

All 17 selected browser suites ultimately passed, including the two corrected marketplace runs. They covered two public accounts, reconnect, trade, roster, marketplace, recovery, duels, buildings, caves, Selka, Othrys, mobile startup, controls, tablet menus, languages, responsiveness and cache behavior. Desktop and emulated touch checks included both timed encounters in each of Selka and Othrys. These checks do not establish physical Redmi Pad SE or iPad Pro frame rates. Native launchers stay at 0.32.0.

## Live rollout

[0.35.0 source](https://github.com/mirdadusi/velthrain/commit/041e053a645074335da0b73bd1c0ab33cbe2eb2e) went live on [inspaired.tech](https://relax.inspaired.tech/velthrain/) on 26 December 2026 at 09:11 UTC. Players were online during the earlier checks. The rollout waited for an idle service. The deployment copy passed 1,262 game tests and 31 hosting checks. The private snapshot verified before the switch and again afterward. The saved world set, roster, marketplace and progress records matched after restart.

All 100 public build files matched the local build by SHA-256. The Relax menu pointed to the game. A fresh Czech touch browser opened the live account screen, reloaded 0.35.0 under the service worker and reused a cached 397,502-byte ground texture. The browser reported zero exceptions or failed HTTP responses. The public check created no accounts. The [local responsiveness check](../../tests/responsiveness-browser.mjs) showed all 30 casts starting before confirmation, with a 20.2 ms maximum pose delay in the ten trials with 150 ms added round-trip latency.

Three consecutive idle dashboard samples were ready with 200 seats, zero save failures, no warnings and no critical alerts. The service had no automatic restarts. These are deployment health checks only. The existing hosting allowance covered the ordinary rollout and retention check. No paid jobs, public load tests, native store uploads or limit changes occurred.
