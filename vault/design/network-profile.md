---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Replaying public realm delivery

Use the [local profile](../../tests/network-profile.mjs) when changing [public delivery](../requirements/DD-008-delivery.md), [geographic scope](../requirements/DD-077-zones.md) or the [packed stream](ADR-003-delivery.md). This is a fixed workload for comparing two implementations. The script runs both on one machine without opening sockets, writing saves, starting hosted services or installing dependencies.

## Run a pair

From the candidate checkout, point the first argument to a trusted local reference checkout containing its original `package.json` and `src/`. A comparison with the same checkout is a useful smoke test. Both runs should then produce identical byte counts.

```sh
node tests/network-profile.mjs . 65 6
node tests/network-profile.mjs /path/to/previous-velthrain 200 60
```

The optional numbers are player count (2–1000) and measured broadcasts (4–120). Defaults are 200 and 60. Use 65 or more to exercise crowd selection. Record both revisions, Node version and hardware. Keep other work idle and repeat the pair before drawing conclusions about small timing changes. Use the same command with 1000 only for a local capacity experiment. The live admission limit is a separate decision.

Each build runs in a fresh Node process with the same input sequence and loot seed. Each workload starts in a fresh public world. Level 29 mages move in staggered directions with a spell request every ten ticks. Two 50 ms simulation ticks feed one packed stream 2 broadcast. The first 20 broadcasts warm caches and the JavaScript engine. The default sample then covers six simulated seconds.

| Workload | What the profile exercises |
| --- | --- |
| `city` | Mages cluster around the Rookhaven waystone. Nearby viewers can reuse a public selection. |
| `distributed` | Mages start across outdoor waypoints and all expedition entry points, including separate floors. This reduces sharing and exercises encounter scope. |
| `boss` | Two mages awaken Vessa in the Drowned Mill, operate different wheels and attack her. Other mages aim down the approach so the boss survives long enough to compare broadcasts. |
| `siege` | Two clans challenge and accept at Castle Veyr. Up to 32 mages rally inside. Extra viewers gather outside. The roster must remain visible to fighters. |
| `slow-reset` | One distributed viewer misses two consecutive broadcasts in each ten-frame cycle that has time to recover. The fixture invalidates that viewer’s baseline, moves the mage between regions and changes private gold during the gap. A full reset must recover the latest state. |

## Read the results

The first ten JSON lines contain one record per workload and build. The last five give candidate minus reference deltas. A negative byte delta means less application traffic. Verify scope, outcomes and counts before attributing a reduction to a faster encoder.

- `packets`, `skipped`, `resets` and `bytes` cover only the measured interval. `Mbps` estimates aggregate UTF-8 state payload at 10 Hz, including input acknowledgements and recovery frames. It excludes transport headers, TLS, compression, login and inbound traffic.
- `meanBases` counts distinct shared public row sets per broadcast. `viewersPerBase` divides delivered packets by their total. These measure opportunities for reuse. Individual deltas may still need different prior rows or private state.
- `visible` reports mean decoded players (including self), enemies and projectiles per delivered packet.
- Times in milliseconds show mean, nearest-rank p95 and maximum. `simulationMs` includes input processing. `sharedMs` prepares the broadcast. `recipientsMs` includes lazy scene construction, encoding and acknowledgements for all recipients. `deliveryMs` covers both delivery stages and `cycleMs` also includes both simulation ticks. The script measures each interval directly. Percentiles do not add.

The script decodes every delivered packet after timing it, including warmup frames. It checks acknowledgements, resets, world time and population, active continent, owner position and resources, inventory and reward privacy, boss health and phase, and siege roster visibility. Both builds must deliver the same number of packets and finish with the same digest of the authoritative world. Different public views are possible when the scope rules change.

Receiver allocations and garbage collection can affect later samples. The slow viewer fixture models a skipped write at the replication boundary. Exercise actual gateway thresholds, non-reading sockets, reconnection, persistence and host capacity separately. This profile alone cannot establish a supported online population or a device frame rate.
