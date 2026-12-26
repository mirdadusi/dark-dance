---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Reproduce the load tests

Use a development checkout with Node 22 or later. These tools listen only on loopback. They create temporary accounts and a separate world. The encrypted case requires Linux, Caddy and OpenSSL. Run one capacity test at a time, with sufficient file descriptors for 1,000 sockets on each leg. A full run can take several minutes because real registrations derive a password verifier for each account.

## Local endurance

For a monitored run use the [continuous observation procedure](design/day-observation.md). Run `npm run test:observation` for the two-minute rehearsal. The explicit `--through-day` sequence checks one candidate through the rehearsal, two hours and a continuous day. Keep these records separate from independent encrypted evidence.

The [qualifying 0.33.6 run](evidence/endurance-0336.md#third-run-passed-all-720-intervals) passed with 200 simulated mages on loopback. For comparisons keep the same [mixed casting schedule](design/realm-endurance.md#what-changes-during-the-run). Preserve failures and use the exact revision in the report.

For 0.33.6 and later, use the [server memory series](design/realm-ops.md#read-the-endurance-memory-series). A 0.33.5 two-hour report cannot supply those observations. Exercise [one slow file](evidence/public-0336.md) separately and without real players. Compare [0.33.6 results](evidence/endurance-0336.md) with the [0.33.5 two-hour run](evidence/endurance-0335.md). From 0.33.5 the [restore check](design/realm-endurance.md#what-fails-the-run) requires matching account-bound character data and matching identities. Older report pairs lack this field. Check the original revision for their historical verdict. The [isolation tests](evidence/isolation-0335.md) also measure the asynchronous progress writer separately from blocking transactions.

Run these commands from the game checkout. Use a quiet computer with its normal Node and WebSocket dependencies. The fixture starts a new loopback listener and isolated temporary save directory. It requires no live accounts or server credentials. Choose one run at a time. For a short check of both workload transitions, use a full minute.

```bash
mkdir -p test-results
VELTHRAIN_REALM_SIZE=8 node tests/realm-capacity.mjs 8 60 30 --play --soak --mixed >test-results/realm-smoke.jsonl
npm run report:capacity -- --soak test-results/realm-smoke.jsonl
```

For the two-hour run, budget extra time for registration, refusal of the surplus account, up to 62 seconds for the initial rendezvous, saving and reloading. The command keeps a 200-player limit only for its disposable child process. Observe progress on standard error once a minute. Ctrl+C cancels the exercise and the harness removes its temporary world. A cancelled run cannot qualify.

```bash
mkdir -p test-results
VELTHRAIN_REALM_SIZE=200 node tests/realm-capacity.mjs 200 7200 30 --play --soak --mixed >test-results/realm-200-soak.jsonl
npm run report:capacity -- --soak test-results/realm-200-soak.jsonl --require-endurance
```

The [manual GitHub Actions workflow](../.github/workflows/endurance.yml) runs the same two-hour exercise on a fresh [GitHub-hosted Ubuntu runner](https://docs.github.com/en/actions/concepts/runners/github-hosted-runners). Both processes use that runner. No production connection, deployment credentials or registered self-hosted runner are needed. Under **Actions → Velthrain isolated endurance**, open the run and its **mixed** job. From 0.33.4, the run page also shows the aggregate result for a completed pair of records. Read the final check even if the load generator exited unsuccessfully. Keep the job URL, revision and runner class with the result. The raw measurement exists only for that job.

The workflow runs on manual dispatch. The standard runner is free for this public repository under [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions). Under the [zero additional cost policy](workflow.md#zero-additional-cost), both workflows skip jobs when visibility is private, internal or missing. Use local tests in those cases. A skipped job supplies no evidence. A larger hosted runner can cost money even on a public project.

Use `--soak --crowd` for one cluster, or `--soak` alone for dispersed activity. Both accept whole ten-second intervals from 10 to 7,200 seconds. Mixed mode needs whole minutes. All three require `--play` and 30 Hz. Direct WebSockets are the default. On Linux, add `--tls` for a disposable local Caddy proxy. Endurance mode refuses staged surveys and protocol comparisons. The [separate generator](#run-the-generator-on-a-separate-machine) has its own time limit and report command. Start a new log for each run. A missed objective returns a nonzero exit code. Keep the measurements and run the report anyway to diagnose which checks failed.

Record the tested revision, machine, operating system, Node version, competing workload, transport, count and duration with the report. Inspect the worst receiver in each workload, the health warnings and any missed ten-second activity windows. The soak generator pauses spell requests during travel and while disengaging from combat before a move. Check the activity totals alongside any missed arrivals, deaths and revivals. Full rules, interpretation and limitations are in [the endurance decision](design/realm-endurance.md). Stable client controls and gameplay require [separate device measurements](guide/frame-time.md).

## Reproduce the Blood Moon checks

The [full run on 0.33.2](evidence/endurance-0332.md) covered ten attacks and 720 ten-second windows. Use these two short checks to exercise both towns before committing another two hours.

The first [two-hour run](evidence/realm-0332.md) missed five travel checks. Run `node --test tests/realm-siege.test.js` to see why an immediate departure during an attack can fail. The following rehearsal uses a fresh, empty evening save for each town, prepared with the normal calendar. Neither clock nor characters are edited after the host starts. Run the two towns sequentially in a quiet environment. Check both exit codes for each town. A short rehearsal cannot establish endurance.

```bash
umask 077
mkdir -p test-results
trial=$(mktemp -d test-results/siege.XXXXXXXX)
for town in rookhaven alderwick; do
  run=0
  VELTHRAIN_REALM_SIZE=200 node tests/realm-capacity.mjs 200 120 30 --play --soak --mixed --siege="$town" \
    > "$trial/$town.jsonl" || run=$?
  node tools/capacity-report.mjs --soak "$trial/$town.jsonl" || exit 1
  test "$run" -eq 0 || exit 1
done
```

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

[Individual encrypted delivery and restart](evidence/delivery-0334.md) · [Cost checks](../tests/cost-policy.test.js)

[DD-006](requirements/DD-006-capacity.md) · [Benchmark](../tests/realm-capacity.mjs) · [Encrypted proxy](../tests/loopback-proxy.mjs) · [Report](../tools/capacity-report.mjs)

## Find a measured ceiling

On an isolated Linux test machine run `node tests/realm-capacity.mjs 1000 60 30 --play --tls --survey`. Save standard output and inspect the exit code. This uses the same fixed-step simulation, sample filtering, normal accounts, travel and chat as the other encrypted test. It tries 200, 300, 350, 400, 450, 500, 600 and 750 for one minute each. At the first missed intermediate stage it stops adding intermediate populations. It always attempts the final 1,000-player measurement and a checkpoint reload. A failed gameplay objective results in a nonzero exit. The output contains aggregate measurements only.

Use `npm run report:capacity -- path/to/log` on the complete output. It scales required activity to 95% of the stage population. It checks every full ten-second interval, each receiver's update count, p95 and longest gap, and the pooled p95 gap. The generator and proxy share the host. A later fast stage cannot erase a slower earlier one. The final roster must match the largest stage. The report never edits service settings.

For a matched payload comparison run `npm run profile:realm -- --plain` followed by `npm run profile:realm`. For an end-to-end comparison add `--plain` to a separate capacity run with the same options. Record the version and run order. The [wire format](design/ADR-003-delivery.md) retains support for older tabs.

## Run the generator on a separate machine

First verify the existing plan covers the extra traffic, storage and CPU with zero additional cost. At a payload of 30 Mbit/s, a two-minute observation alone sends roughly 450 MB before setup, encryption and transport overhead. If the terms are unknown, use local tests. Only after verifying coverage for this run, set `VELTHRAIN_BENCH_NO_COST=1` in the current shell. Never persist that confirmation in a profile or CI environment.

Use an authorized, preconfigured SSH alias for a Linux test host with Node, Caddy and OpenSSL. Verify the host key beforehand. A single SSH connection forwards WSS to a disposable Caddy process. This tests the real host CPU and an external path while keeping both listeners on loopback. The forwarding process assigns a different local source address per simulated player so normal connection limits stay active. SSH transport overhead and shared TCP congestion can affect delivery. Keep production traffic out of the test world and stop if the host becomes busy.

Run from the checkout after installing dependencies. This Bash example copies the runtime and test dependencies to a temporary directory. Run one fresh population at a time. The key can come from the SSH alias or agent. If using a dedicated key file, set `VELTHRAIN_BENCH_KEY` and use the same identity for staging and cleanup.

```bash
set -euo pipefail
[[ ${VELTHRAIN_BENCH_NO_COST:-} == 1 ]] || { echo 'Unverified cost. Use local mode.'; exit 1; }
export VELTHRAIN_BENCH_NO_COST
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
COPYFILE_DISABLE=1 tar -czf - src package.json node_modules/ws tools/realm-endurance.mjs \
  tests/{independent-server,loopback-proxy,realm-capacity,realm-route}.mjs |
  fixture_host "cd $stage && tar xzf -"
ulimit -n 8192
export VELTHRAIN_REALM_SIZE=200
umask 077
mkdir -p test-results
log=$(mktemp test-results/independent.XXXXXXXX)
run=0
node tests/realm-capacity.mjs "$VELTHRAIN_REALM_SIZE" 60 30 --play --independent \
  > "$log" || run=$?
node tools/capacity-report.mjs --independent "$log"
test "$run" -eq 0
```

Choose 60–600 seconds in multiples of ten. For two full travel and crowd cycles, use `120 30 --play --independent --mixed`. The generator waits for the next rally before starting mixed measurements. Use a fresh fixture for each run. The population must equal its configured limit. The trial refuses an extra account and verifies that the final checkpoint contains all original heroes after restart.

Each pair of JSON rows describes one run and its own restart. The independent report checks every pair and exits unsuccessfully if any stage missed the target. The [old measurements](evidence/responsiveness-032.md) describe pooled delivery. Only the [per-player checks](design/realm-endurance.md#encrypted-trials) can establish current eligibility. A fast average can conceal individual stalls, especially during the crowded half of each minute.

[Two-hour Ubuntu run and blocking flush](evidence/endurance-0333.md)
