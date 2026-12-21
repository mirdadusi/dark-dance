---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Reproduce the load tests

Use a development checkout with Node 22 or later. These tools listen only on loopback. They create temporary accounts and a separate world. The encrypted case requires Linux, Caddy and OpenSSL. Run one capacity test at a time, with sufficient file descriptors for 1,000 sockets on each leg. A full run can take several minutes because real registrations derive a password verifier for each account.

## Isolate the bottleneck

| Command | What it measures |
| --- | --- |
| `node tests/combat-profile.mjs 1000 60 travel` | Authoritative tick time across 12 destinations. Use `held` for repeated spell casts or `crowd` for one village. |
| `npm run profile:realm` | Two physics ticks and all 1,000 projected frames per cycle. No socket writes, storage or proxy. |
| `node tests/realm-capacity.mjs 1000 60 30 --play --compare` | Real accounts on direct WebSockets, movement commands with client filtering, followed by every sample sent raw. |
| `node tests/realm-capacity.mjs 1000 60 30 --tls --play --stages --compare` | Private Caddy TLS path with a ramp, a minute at 1,000 using client filtering, then a minute with raw inputs. |

The default test ceiling is 1,000. Use `DARK_DANCE_REALM_SIZE=200 node tests/realm-capacity.mjs 200 60 30 --tls --play` to check the smaller admission limit and rejection of the 201st connection. Each test uses its own ephemeral ports. Never attach a load generator to the public game.

## Read the result

Capture standard output in a local log and run `npm run report:capacity -- path/to/log` on one complete encrypted run. Read the exit status of the benchmark too. The historical benchmark threshold is over 90% speed. The release report requires 99–101% and at least 27 control samples per second for the requested 30 Hz test. It checks every 1,000-player observation and the final restore. A failed stage causes a nonzero benchmark exit after the final save check.

The generator requests two spell taps per second at the target sample rate. Each activity entry counts distinct mages observed moving or casting in a complete ten-second interval. At least 950 must move and at least 950 must cast in every interval. An input sample is a control reading. Packets per second show how often a sample crosses the socket. Clock percent compares elapsed world time with monotonic time. The 95th percentile measures the gap between received world updates. Round-trip latency is a separate measure. The stage and comparison modes reuse players and evolving world state. Run client and raw workloads separately for independent fresh worlds. The roster check counts all restored records. It does not compare the contents of every inventory.

Use the [release record](evidence/iron-vigil.md) to compare conditions. The generator and proxy share CPU with the server in loopback mode. A production decision also needs a separate generator, real network conditions, a sustained boss fight and a longer soak. Record CPU, memory, bandwidth, connected count, slow recipients and disconnects alongside playability.

## Verification

[DD-006](requirements/DD-006-capacity.md) · [Benchmark](../tests/realm-capacity.mjs) · [Encrypted proxy](../tests/loopback-proxy.mjs) · [Report](../tools/capacity-report.mjs)
