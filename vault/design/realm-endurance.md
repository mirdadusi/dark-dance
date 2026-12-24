---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Measuring sustained realm delivery

[DD-006](../requirements/DD-006-capacity.md) asks how long players can move, cast and receive updates. The [earlier external trial](../evidence/responsiveness-032.md#independent-host-trial) only measured a minute at 200 players after the reward ordering fix. Even when the world clock keeps pace, a pooled percentile can hide one player receiving a late update every few packets.

The [0.33.5 run](../evidence/endurance-0335.md) checked two hours of delivery and restored character data. The [controlled replay](../evidence/isolation-0335.md#controlled-replay) checked a different risk by holding one room’s flush while a second party played and saved.

For 0.33.6 keep [same-room delayed file experiments](../evidence/public-0336.md) independent of ordinary endurance. Inject faults only in disposable processes. Check [contested settlement](../evidence/economy-0336.md) and [restart and reconnect](../evidence/recovery-0336.md) separately.

## What changes during the run

The [independent encrypted test](../capacity.md#run-the-generator-on-a-separate-machine) creates a disposable certificate on another machine. The two clocks can differ slightly. Before opening the first socket, check the certificate start time on the generator and wait only for a positive difference of at most five seconds. A larger difference stops the trial before registration. Leave normal certificate verification enabled. This has no effect on the published service or on the timed interval.

[The fixture](../../tests/realm-capacity.mjs) creates a disposable public realm and opens one normal account per socket. Both processes run on the same machine and every listener binds to loopback. The server sees the configured admission ceiling and rejects one additional registration when that ceiling is reached. Only the disposable realm is saved and reloaded.

In mixed mode, all mages move and aim with the normal filtered client controls. Every thirty seconds they alternate between twelve travel destinations and a single crowd. They track a moving point 1.8 metres from each destination, schedule 60 casts per settled half-minute, retry unsuccessful travel and try to revive if killed.

A mage with a new destination ahead has 60 slots spaced 14 frames apart in 28 seconds at 30 Hz. Reserve the final two seconds for bolts in flight. A mage staying put or in the final phase keeps 60 slots at 15-frame spacing across all 30 seconds. Stagger by receiver. Arc Bolt can fly for 15/26 seconds and Fireball for 14/19 seconds. A hit can start the five-second lock after the mage has asked to travel. The margin covers the last simulation step, flight, observation and first travel request. Incoming hits can still interrupt the journey. Continue to count every player, including the late arrivals. Compare the measured total spell requests across runs since travel and combat suppress actual casts.

Registration time varies across machines. The mixed fixture waits for a consistent phase of the observed world clock before starting the timer. World time reaches 21:00 at 427.5 seconds and every 720 seconds after that. Start near second 30 of a minute so a siege begins about 7.5 seconds into a crowded half-minute. Pick the threatened town at the scheduled start of that half-minute and hold the destination fixed. The first town is Rookhaven and the second is Alderwick. Keep the normal combat lock, damage, death and revival rules. Never remove a window when a fight goes badly.

At 80 minutes and 30 seconds in the [first 0.33.6 trial](../evidence/endurance-0336.md), eleven travellers were still fighting at Sanctuary. A replay showed that repeated strikes could keep them there after they stopped casting. While in combat and within five seconds of an expected nearby hit, a departing client tries a wider path, 4.25 metres from the stone instead of 1.8. Once clear, it returns to the ordinary path. React to a visible area warning within 0.9 metres of the mage’s position or inside the marked area. Request Jump about 0.42 seconds before the expected impact. Use the same server trajectory, cooldown and damage checks as a human player. Missing a dodge still delays travel. The generator learns the warning solely through received frames. Keep the 5 m arrival radius, 30 Hz input cadence, target population and 95% activity checks unchanged.

The [game rules](../../src/core/sim.js) block travel for five seconds after dealing or taking damage. During the last 6.5 seconds before a scheduled move, any mage in combat holds fire to let projectiles land and the timer expire. Mages still travelling approach the nearest waystone and resume fire on arrival. The generator never edits the simulation. Report the number of spell requests, attempts to travel after the initial setup, and mages who disengaged in each window. Death and revival counts use observed transitions across zero HP. A fall and revival between two received states could go unobserved.

An Alderwick rehearsal found 11 mages waiting to travel five seconds after departure. Previously each client retried on its assigned frame once a second, even when it had just observed combat clear. The revised generator records when the current trip was held by combat at a stone. On the first eligible sample it can submit its first request immediately, then wait at least one second before a retry. Preserve the staggered requests for mages who were already free. Require the exact same five-second arrival sample and activity counts. This controls the load generator only. It cannot change the game’s five-second lock or assign a position.

When the server reports combat or an active attack on their destination, [defenders](../../tests/realm-route.mjs) can substitute Fireball for an Arc Bolt request. One in four gives Frost Nova priority in combat. A wounded mage below 60% health can also use an available potion. The normal cast cadence, travel rules, server cooldowns and available resources apply. The test records the resulting Fireball, Nova and healing events separately from requests. Out of combat and outside an attack, the regular rotation resumes.

From 0.33.3 the mixed fixture uses the same defensive rotation on the road. The twelve destination groups receive every twelfth mage. Assigning frost by index modulo four alone would give three groups every frost caster. Rotate the assignment with each block of twelve, so each group receives one frost caster per four travellers. Do not restart a cast that the approach controller cancelled. Record the closest waystone for each missed arrival classified as combat. Counters are local to the ten-second window and cannot identify a mage. The [first rehearsal](../evidence/checkpoints-0333.md) shows why the time within the window matters.

The test samples each mage's received position once in the second half of every ten-second interval. At least 95% must be alive within five metres of the assigned waystone. Independently, at least 95% must have moved and 95% must have cast successfully during each interval. For each missing arrival, check whether the mage was dead, too far from any waystone, still in combat or waiting for travel. The five categories must add up to the exact population. A missing, fractional or impossible count invalidates the interval. Report elapsed time and population separately from a gameplay failure so a full recording that fails activity still shows its actual duration.

Record world time at the beginning and end. One receiver observes the replicated global attack state. A successful two-hour result must include a live attack during each of the ten scheduled crowd phases in the matching town. A victory marker alone is insufficient. Report the outcome separately. Preserve the [late departure test](../../tests/realm-siege.test.js) so an earlier rally cannot obscure how an unexpected attack prevents fast travel. Read the [measured failures](../evidence/realm-0332.md) before comparing different routes.

One continuous run retains accounts, open connections, ongoing combat and the advancing world clock. Travel, approach and crowded frames count toward the measurements. The crowd stresses interest filtering and visual effects. A crowded waystone does not simulate a coordinated castle siege, complex quest state or real mobile networks.

## Encrypted trials

Use the [local procedure](../capacity.md#local-endurance) by default. The separate generator checks the operator's explicit confirmation of zero incremental cost before starting an SSH connection. This check cannot inspect an invoice. Confirm the hosting allowance for compute, temporary storage and transfer for each planned workload. If the terms are unknown, leave the setting absent. Existing logs remain readable offline.

Apply the same [delivery meter](../../tools/realm-endurance.mjs) to encrypted loopback, survey and independent trials. Check the original receiver rows as well as the pooled timing. Each ordinal must occur exactly once in order. Verify the number of frames, p95, p99 and longest gap, including the first response and the silent tail. Cross-check reported maxima and frame ranges. Missing rows, a gap of at least one second or a p95 of 200 ms or higher fail delivery. Old pooled reports do not establish this.

Use the [independent fixture](../../tests/independent-server.mjs) for one 60–600 second test with standard 30 Hz inputs. The temporary server starts its own five-second health monitor after registration. The timer includes some travel time for the start and sample commands over the private connection. Keep the same one-second coverage tolerance as local runs. Check each ten-second activity window, including arrival. Mixed trials alternate travel and crowd phases and check each separately.

On shutdown the isolated host verifies the final barrier, exits and reopens its private world. Compare the restored synthetic hero IDs with the original clients across the private control connection. Include only counts in the result. Pair both records by run ID and require the expected seat limit. The [report](../../tools/capacity-report.mjs) rejects unpaired records and checks each trial separately. A short encrypted run cannot earn the local endurance label.

## Delivery and bounded memory

[The meter](../../tools/realm-endurance.mjs) measures gaps between received state messages. It includes the delay to the first message and checks the silent tail at shutdown for a stall. A gap at a workload switch belongs to the arriving frame. Each player and the pooled stream have a histogram for the entire run. Mixed runs also separate distributed and crowd samples. Each histogram has 2,576 32-bit counters, or 10,304 bytes. The three groups for 200 players occupy approximately 5.93 MiB of counter storage. Memory per player is independent of the number of frames. The activity table adds one compact row per ten seconds, capped at 720 rows.

The percentile uses the sample at zero-based index `floor(sample count × percentile)`. Gap bins record the lower edge at 0.1 ms resolution below 250 ms and at 10 ms resolution up to one second. A percentile in the overflow bucket uses the largest observed wait. The failure test compares unrounded peaks with 1,000 ms. Report p95, p99 and the longest wait for every receiver with an ordinal local to this run. Keep account names, addresses, tokens and chat text out of reports.

## What fails the run

From 0.33.5 the disposable host compares the active roster immediately before shutdown with the reopened file. Match each account's complete persisted hero in its JSON representation, including level, XP, gold, inventory, talents, equipment and quest fields. Use the same arena rule as the save format. A matching roster size or hero ID cannot detect an earlier balance. Keep the comparison in memory on the fixture. The extra capture runs after measurement. Old reports without this count remain historical observations and cannot certify the stronger restore check.

* From 0.33.6 a two-hour trial also requires [a complete memory series](realm-ops.md#read-the-endurance-memory-series). The report checks twelve ten-minute intervals and computes second-hour growth estimates. A complete series can still show concerning growth. Inspect the trend before making a stability claim. Use each earlier version’s checker for its own historical evidence.
* Every receiver must average at least eight updates per second with p95 below 200 ms, both overall and in each workload. An interruption lasting a second or longer fails the run. A single slow receiver cannot pass on the pooled value.
* Simulation speed must stay between 99% and 101% over the full run. Every account must receive world chat. All intended sockets must remain connected. At least 27 control samples and four transmitted input packets per player per second on average keep a slow generator from qualifying.
* [Realm operations](../../src/server/realm-ops.js) supplies the five-second health samples. Preserve the union of critical alerts and warnings, active simulation steps, checkpoint attempts, skipped deliveries, queue peaks and the worst sampled latencies. A critical alert, failed checkpoint, skipped delivery or missing activity from the server fails the run. Report warnings separately so an operator can inspect headroom.
* Server observations must cover the measured run to within one second. A sampling interval of six seconds or longer fails coverage. Cross-check the server's 20 Hz step count against the 99–101% clock range and delivery attempts against the eight-update minimum. Allow for a tick or a delivery at the sample boundary. The generator cancels if wall time and monotonic time diverge by at least one second, including after a long system suspension.
* The server must complete the shutdown checkpoint successfully. An older background save could still contain every account after a failed final write. Check the shutdown write separately and require the expected number of accounts and every original hero ID exactly once on reload. A successful reload alone cannot prove every balance, inventory or reward survived. Test crash recovery and economy invariants separately.

The [report tool](../../tools/capacity-report.mjs) reads the run and its own restore record together. Only the full mixed two-hour run with a 200-player admission ceiling and 200 active mages qualifies for this local endurance label. A passing local trial cannot authorize a larger live population. See [the operating procedure](../capacity.md#local-endurance) and [the deterministic checks](../../tests/realm-endurance.test.js).

The [manual workflow](../../.github/workflows/endurance.yml) requests an aggregate [job summary](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands#adding-a-job-summary). The strict checker controls the verdict. Show the observed clock, attacks, activity, receiver timings and recovery on the run page. Keep raw logs, identifiers and free text out of the summary. An incomplete pair cannot produce a passing summary. No persistent artifact is needed.

## Running a private trial on macOS

Use a quiet machine on power with the lid open. Avoid builds, browser profiling and other load generators until the trial finishes. Run one fresh world at a time. Allow additional time for 200 registrations and the shutdown checkpoint. A 180- or 300-second rehearsal covers three or five complete cycles, including repeated departures and returns. For a rehearsal use the short report command. The full command below also enforces the intended population, duration, workload and admission cap.

```bash
set -eu
umask 077
mkdir -p test-results
trial=$(mktemp -d test-results/endurance.XXXXXXXX)
echo "$trial"
VELTHRAIN_REALM_SIZE=200 caffeinate -i node tests/realm-capacity.mjs 200 7200 30 --play --soak --mixed \
  > "$trial/measurement.jsonl" 2> "$trial/progress.log"
node tools/capacity-report.mjs --soak "$trial/measurement.jsonl" --require-endurance
```

For a rehearsal, change `7200` to `180` or `300` and omit `--require-endurance`. The [manual workflow](../../.github/workflows/endurance.yml) uses the strict flag. Always check both exit codes. A failed trial with two intact rows can still be inspected using the report command. The parser accepts exactly two JSON lines with the same random run identifier, one measurement and one restore. The identifier prevents accidental pairing across trials. It provides no protection against deliberate editing.

The sleep assertion lasts for the command. Keep the session open. Ctrl+C, termination and hangup cancel the trial. A normal cancellation removes the temporary world. Forced termination or power loss can bypass cleanup. Never resume by appending to an earlier file. The logs contain aggregate measurements, receiver ordinals and minute progress. Keep them private and outside Git. Retain the current comparison and remove only your own superseded trial directories.

The generator clears server stall history after admission. The report retains the longest observed server stall even when it ages out of the dashboard. Compare its end time with the largest receiver gap in each workload. Both times are milliseconds from the start of measurement. A peak in a save barrier, a slow update and a pause between callbacks point to different investigations. The peaks may occur at different times, and matching timestamps alone cannot establish cause.

## Harness verification

The historical observations below predate run identifiers, health coverage validation and the separate shutdown checkpoint check. Archived reports lack these fields and cannot pass the current gate. The [report tests](../../tests/realm-endurance.test.js) exercise both a synthetic full-duration pair and short, incomplete or mismatched evidence without opening any sockets.

On 23 December 2026 the local development checkout ran eight clients for ten seconds in crowd mode. Direct loopback, an eight-seat cap and fresh accounts exercised normal registration. All eight mages reached the assigned location, moved, cast and received chat. The ninth account was refused. The server measured 200 simulation steps, three completed saves and 1,600 attempted deliveries with zero skips, critical alerts or write failures. World speed was 100%. The worst client p95 was 53.8 ms, the worst p99 was 58.4 ms and the longest gap was 61.5 ms. All eight original hero IDs matched the restored roster. This was a smoke check. The local configuration used neither a proxy nor external users.

The [200-receiver example](../../tests/horizon-steps.js) inserts one delayed update every tenth packet for a single client. The pooled p95 remains 100 ms. That receiver's 200 ms p95 fails the exact boundary check. A separate interrupted two-client process exited unsuccessfully and removed its temporary save directory.

## Two-minute mixed trials on 23 December 2026

These trials ran on a development checkout based on `5889354`, with local changes, Node 26.15.1 and macOS 26.7.3 on a 10-core M2 Pro with 16 GiB RAM. Both used 200 fresh accounts, a 200-seat limit and direct loopback WebSockets. The server and generator shared the workstation. To reproduce the duration, use the [local endurance command](../capacity.md#local-endurance) with `120` in place of `7200`.

The first trial failed the activity check. All 200 moved and cast in every window, but only 183 reached the crowd at the samples around 95 and 105 seconds. The requirement was 190. The world advanced 2,400 steps, all players received 1,199 updates, and every hero ID survived reload. Worst receiver p95 was 106.7 ms and p99 was 116 ms. The longest gap reached 344.1 ms. The server reported a tick budget warning, a maximum deadline overrun of 209.1 ms and a peak event-loop delay of 278.7 ms.

The first fixture kept attacking during travel. A [deterministic simulation](../../tests/realm-endurance.test.js) reproduced six successive combat denials against one stationary enemy and a successful journey after disengaging. The original trial did not log combat or deaths, so the exact cause for those 17 mages is unknown. The revised fixture records both, handles disengagement and keeps the same arrival, movement, casting and delivery thresholds.

The second trial passed the short workload. All 200 mages moved and cast in all 12 windows. One was waiting for travel at the 35-second sample. All other samples recorded 200 arrivals. The clients sent 45,418 spell requests and 549 travel requests after setup. Seventeen mages disengaged before the first move. There were no observed deaths, revivals or disconnects. All 200 received chat, registration 201 was refused and all original hero IDs matched on reload.

| Second trial | Worst receiver p95 | Worst receiver p99 | Longest gap |
| --- | ---: | ---: | ---: |
| Overall | 106.2 ms | 110.7 ms | 269.8 ms |
| Distributed | 106.6 ms | 111.5 ms | 117.8 ms |
| Crowd | 106.0 ms | 110.0 ms | 269.8 ms |

The world advanced at 100% speed for 2,400 steps. The server recorded 52 saves, 239,800 delivery attempts, zero skips and no alerts. Each client received 1,198 or 1,199 updates. Server CPU averaged 22.9% of one core. Peak resident memory was 241 MiB and the state payload averaged 26.7 Mbit/s. The longest synchronous save took 11.9 ms. The 204.7 ms event-loop peak and crowd gap over a quarter of a second merit profiling during a longer run.

The fixture and checkout changed between these short trials. The [first two-hour run](../evidence/realm-0332.md) missed five travel checks. The [repeat on 0.33.2](../evidence/endurance-0332.md) passed every ten-second window and exposed a 535.6 ms peak receiver gap. Judge mobile frame time and independent encrypted delivery separately.

Starting in 0.33.3, the report also retains the [slowest synchronous save](realm-ops.md#find-the-cost-of-a-synchronous-save). The server records when it ended, how large it was and which phase occupied the time. Compare it with the worst server interval. Either can happen outside the other. The receiver uses its own monotonic clock, so close timestamps alone cannot establish cause.

[Two-hour Ubuntu run and blocking flush](../evidence/endurance-0333.md)
