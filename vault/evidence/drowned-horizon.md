---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Drowned Horizon · 0.16 verification

The public ceiling stays at 200. The [survey](../requirements/DD-010-survey.md) follows the [test procedure](../capacity.md). See the [previous release](iron-vigil.md) for the earlier network results.

## Admission decision · 21 December 2026

**450 players passed for one minute. 500 was the first miss.** The exact threshold between them remains unknown. At 450 the server alone needed 95.7% of one core. Keep the approved live cap of **200 simultaneous players**. Use **350** as the next validation target on a separate load generator. It left more CPU headroom and the slowest client received 9.92 updates per second. Saved accounts do not count against this cap.

The [1,000-player objective](../requirements/DD-006-capacity.md) remains open. All 1,000 moved, cast, exchanged chat and stayed connected. The game rejected the 1,001st connection. All 1,000 account records reloaded after a restart. The world still lost 3.7% of real time and the client update gap reached 569 ms at the 95th percentile. A count of restored accounts does not verify each inventory.

## Measurements on the inspaired.tech host

An isolated low-priority test used Node 22.23.2, a disposable world and a temporary Caddy WebSocket proxy with TLS on loopback. The server, generator and proxy shared the two-vCPU, 3.7 GiB Linux VPS. Public clients never connected to the test world. The workload used filtered controls, a target of 30 samples per second, travel across destinations and repeated spell taps. Each measured stage lasted about 60 seconds. The same world evolved through the stages. After the first miss the survey continued directly to the 1,000-player measurement.

| Active | Samples/s | Clock | Slowest updates/s | p95 gap | Server CPU¹ | Peak RSS | Payload | Result |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 200 | 29.7 | 100.0% | 9.98 | 115.9 ms | 50.1% | 197 MiB | 28.8 Mbps | Pass |
| 300 | 29.3 | 100.0% | 9.98 | 120.7 ms | 65.1% | 208 MiB | 40.5 Mbps | Pass |
| 350 | 29.1 | 99.9% | 9.92 | 128.5 ms | 76.4% | 213 MiB | 45.8 Mbps | Pass |
| 400 | 28.7 | 100.0% | 9.95 | 130.9 ms | 81.8% | 219 MiB | 53.3 Mbps | Pass |
| 450 | 28.2 | 100.1% | 9.03 | 167.7 ms | 95.7% | 223 MiB | 56.5 Mbps | Pass |
| 500 | 27.9 | 100.0% | 7.63 | 205.9 ms | 98.8% | 226 MiB | 51.6 Mbps | Delivery missed |
| 1,000 | 17.7 | 96.3% | 2.51 | 569.0 ms | 94.3% | 238 MiB | 46.4 Mbps | Clock, controls and delivery missed |

¹ Relative to one core, excluding generator and proxy. Peak RSS is the running high-water mark of server memory. Payload measures data received at the application layer. At high load fewer frames went out, so the lower observed throughput at 1,000 reflects missed updates. The pooled p95 gap measures spacing between updates, independent of round-trip time.

The release check requires 99–101% clock speed, at least 8 updates/s for each client, pooled p95 below 200 ms, at least 27 control samples/s, chat, movement and casts, no unexpected disconnects and a successful reload. Each complete ten-second interval also needs at least 95% of the population moving and 95% casting. At 1,000 the generator managed only 17.7 samples/s even with all 1,000 active in every interval. Loopback omits internet congestion, packet loss and handset rendering. The shared CPU also constrains the generator. One run cannot establish sustained public capacity.

Recheck the [aggregate observations](drowned-horizon.jsonl) from the repository root. Expect a nonzero exit because the full target failed.

```sh
npm run report:capacity -- vault/evidence/drowned-horizon.jsonl
```

## Delivery change

In the [projection benchmark](../../tests/replica-profile.mjs), 1,000 simulated mages travel to twelve destinations. Each cycle prepares two physics steps and one set of client messages. The test compares the legacy representation first and then [compact records](../design/ADR-003-delivery.md). It excludes sockets, storage and encryption. Payload estimates assume ten deliveries per second. Timing uses 60 rounds after 20 warm-up rounds.

| Encoding | Payload estimate | Mean cycle | p95 cycle |
| --- | ---: | ---: | ---: |
| Standard v2 | 286.73 Mbps | 69.28 ms | 109.27 ms |
| Compact v2 | 187.16 Mbps | 72.63 ms | 96.57 ms |

**34.7% less estimated payload** in this workload. Mean preparation time increased about 4.8%. These results show a bandwidth saving. They give no evidence of improved 1,000-player delivery rate over Iron Vigil. The host still needs more processing headroom. Older clients can continue using standard updates.

## Game and specification checks

- 349 automated tests passed, including 16 executable examples for 10 requirements. Both [atlas scenarios](../requirements/DD-007-atlas.md) also passed through the focused VS Code task after opening the requirement from Vaultbench.
- The deployment checks passed two additional suites with 21 and 10 tests. All 22 browser runs passed, including the [Combat Codex](../../previews/vale-codex.jpg), the [atlas](../../previews/sea-chart.jpg), trading, account recovery, quests, dungeon progression, rotation and touch.
- WebKit and Chromium shared a local world, exchanged chat and accepted an elder quest. The WebKit mage resumed in Chromium at the waterfall. Both mobile profiles were emulated.
- The [combat](../../previews/drowned-horizon.jpg), [armor](../../previews/warden-armor.jpg) and [monster](../../previews/ashen-guard.jpg) views are staged in-engine. The generated portraits are separate still illustrations. The live figures retain a sculpted appearance.

## Next checks

- [ ] Repeat 350 with remote clients and a longer run including a crowded boss, concurrent logins and reconnects. Compare the same seed across encodings and profile per-viewer work and proxy CPU separately before changing admission.
- [ ] Test the codex on physical iOS and Android devices under thermal load. Check hands, shield contact, foot placement and recovery at half speed.
- [ ] Build the first [Eirn pilot](../design/continents.md) with one beach, one inland refuge, a return boat and persistent quest progress before opening another crossing.
