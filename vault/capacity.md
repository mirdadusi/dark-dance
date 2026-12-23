---
type: note
project: '[[vault/projects/velthrain]]'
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

The default test ceiling is 1,000. Use `VELTHRAIN_REALM_SIZE=200 node tests/realm-capacity.mjs 200 60 30 --tls --play` to check the smaller admission limit and rejection of the 201st connection. Each test uses its own ephemeral ports. Never attach a load generator to the public game.

## Read the result

Capture standard output in a local log and run `npm run report:capacity -- path/to/log` on one complete encrypted run. Read the exit status of the benchmark too. The historical benchmark threshold is over 90% speed. The release report requires 99–101% and at least 27 control samples per second for the requested 30 Hz test. It checks every 1,000-player observation and the final restore. A failed stage causes a nonzero benchmark exit after the final save check.

The generator requests two spell taps per second at the target sample rate. Each activity entry counts distinct mages observed moving or casting in a complete ten-second interval. At least 950 must move and at least 950 must cast in every interval. An input sample is a control reading. Packets per second show how often a sample crosses the socket. Clock percent compares elapsed world time with monotonic time. The 95th percentile measures the gap between received world updates. Round-trip latency is a separate measure. The stage and comparison modes reuse players and evolving world state. Run client and raw workloads separately for independent fresh worlds. The roster check counts all restored records. It does not compare the contents of every inventory.

Use the [release record](evidence/drowned-horizon.md) to compare conditions. The generator and proxy share CPU with the server in loopback mode. A production decision also needs a separate generator, real network conditions, a sustained boss fight and a longer soak. Record CPU, memory, bandwidth, connected count, slow recipients and disconnects alongside playability.

## Verification

[DD-006](requirements/DD-006-capacity.md) · [Benchmark](../tests/realm-capacity.mjs) · [Encrypted proxy](../tests/loopback-proxy.mjs) · [Report](../tools/capacity-report.mjs)

## Find a measured ceiling

On an isolated Linux test machine run `node tests/realm-capacity.mjs 1000 60 30 --play --tls --survey`. Save standard output and inspect the exit code. This uses the same fixed-step simulation, sample filtering, normal accounts, travel and chat as the other encrypted test. It tries 200, 300, 350, 400, 450, 500, 600 and 750 for one minute each. At the first missed intermediate stage it stops adding intermediate populations. It always attempts the final 1,000-player measurement and a checkpoint reload. A failed gameplay objective results in a nonzero exit. The output contains aggregate measurements only.

Use `npm run report:capacity -- path/to/log` on the complete output. It scales required activity to 95% of the stage population. It checks every full ten-second interval, the slowest client's update count and the pooled p95 gap. The generator and proxy share the host. A later fast stage cannot erase a slower earlier one. The final roster must match the largest stage. The report never edits service settings.

For a matched payload comparison run `npm run profile:realm -- --plain` followed by `npm run profile:realm`. For an end-to-end comparison add `--plain` to a separate capacity run with the same options. Record the version and run order. The [wire format](design/ADR-003-delivery.md) retains support for older tabs.

## Run the generator on a separate machine

Use an authorized, preconfigured SSH alias for a Linux test host with Node, Caddy and OpenSSL. Verify the host key beforehand. A single SSH connection forwards WSS to a disposable Caddy process. This tests the real host CPU and an external path while keeping both listeners on loopback. The forwarding process assigns a different local source address per simulated player so normal connection limits stay active. SSH transport overhead and shared TCP congestion can affect delivery. Keep production traffic out of the test world and stop if the host becomes busy.

Run from the checkout after installing dependencies. This Bash example copies only the runtime and three fixtures. Run one fresh population at a time. The key can come from the SSH alias or agent. If using a dedicated key file, set `VELTHRAIN_BENCH_KEY` and use the same identity for staging and cleanup.

```bash
set -euo pipefail
export VELTHRAIN_BENCH_HOST=your-test-alias
options=(-T -o BatchMode=yes -o StrictHostKeyChecking=yes)
if [[ -n "${VELTHRAIN_BENCH_KEY:-}" ]]; then
  options+=(-i "$VELTHRAIN_BENCH_KEY" -o IdentitiesOnly=yes)
fi
fixture_host() {
  ssh "${options[@]}" "$VELTHRAIN_BENCH_HOST" "$@"
}
stage=$(fixture_host 'mktemp -d /tmp/velthrain-test.XXXXXXXX')
[[ $stage =~ ^/tmp/velthrain-test\.[A-Za-z0-9]+$ ]]
trap 'fixture_host "rm -rf -- $stage"' EXIT
export VELTHRAIN_BENCH_DIR="$stage"
COPYFILE_DISABLE=1 tar -czf - src package.json node_modules/ws \
  tests/{independent-server,loopback-proxy,realm-capacity}.mjs |
  fixture_host "cd $stage && tar xzf -"
ulimit -n 8192
export VELTHRAIN_REALM_SIZE=200
node tests/realm-capacity.mjs "$VELTHRAIN_REALM_SIZE" 60 30 --play --independent \
  > isolated.log || { cat isolated.log; exit 1; }
node tools/capacity-report.mjs --independent isolated.log
```

[Measured runs](evidence/responsiveness-032.md) include a missed stage. Each pair of JSON rows describes one run and its own restart. The independent report checks every pair and exits unsuccessfully if any stage missed the target. For a missed run, keep the log and run the report separately.
