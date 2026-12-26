---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Escalating local populations

[DD-006](../requirements/DD-006-capacity.md) requires active clients, delivery to every receiver and a matching restart. The [local runner](../../tests/realm-ladder.mjs) adds a prerequisite before every population increase. If one gate misses, investigate that load first. Neither this runner nor its fixtures can change the production seat limit.

## Run one stage at a time

Use the existing installation. Keep the workstation awake and avoid other loads. Create fresh paths under the ignored test directory. Prepare an [ordinary mixed rehearsal](../capacity.md#local-endurance) first. Pass the successful measurement and its restore row to the runner.

```sh
set -eu
mkdir -p test-results
trial=$(mktemp -d test-results/ladder.XXXXXXXX)
VELTHRAIN_REALM_SIZE=200 node tests/realm-capacity.mjs 200 120 30 --play --soak --mixed --siege=alderwick >"$trial/start.jsonl"
node tests/realm-ladder.mjs "$trial/start.jsonl" "$trial/next"
```

A Rookhaven rehearsal works too. Each new stage uses fresh disposable accounts, an isolated simulation process, the ordinary WebSocket client protocol, a refused extra registration and an atomic checkpoint. Keep the exit status and the JSON lines in the new directory, including failed attempts. A nonzero process exit stops progression even if the log appears complete.

| Population | Measured time | Activity and evidence |
|---:|---:|---|
| 200 | 120 seconds | Start with mixed travel and a concentrated Blood Moon defense. The runner checks the actual scheduled town in the crowd phase. This is a monster attack on a settlement. |
| 350 | 60 seconds | Send alternating mages to Rookhaven and Alderwick. One pair in each town exchanges a gold piece every ten seconds. Require six completed trades per town, confirmations from both peers and matching balances for all four mages. |
| 500 | 60 seconds | Split equally between the Drowned Mill and Root Vault. Awaken Vessa and Hadrun through ordinary client commands. Observe both encounters together, cooperative handoffs, vulnerable phases and completion. |
| 1,000 | 60 seconds | Use the standard distributed route across twelve waystones. |

Setup and registration add wall time. The [scenario fixtures](../../tests/realm-scenarios.mjs) stage only the two dungeon groups' location, level, gear and existing quest step before starting the timer. Each group has a summoner and two separate station operators. During play the operators read the room's current nonce and send the same commands as the game. Most mages cover the entrance while the leaders attack. For the final eighteen seconds all mages focus the boss with Arc Bolts and Fireballs. The first ten-second smoke run with 30 mages used only Arc Bolts for a 7.5-second combined attack. Both rooms opened a vulnerable phase but neither boss fell, which correctly failed the gate. The revised pattern uses combat controls available to any player. Both station operators in each room must then receive their quest progression. Health, mana, movement, damage, expiry, rewards and saving use ordinary simulation rules. The two encounters share one world, with individual quest progress. This workload does not model 500 distinct boss instances.

## Fixture verification

On 26 December 2026 UTC, eight local sockets completed one trade in each town in ten seconds. Both pairs received the expected balances. A twenty-second repeat with 30 local dungeon clients completed both handoffs and both fights. Every mage moved, cast and remained close to the assigned station in both windows. The extra seat was refused and all 30 heroes matched after restart. These small checks verify the client scripts and do not count as capacity evidence.

## Save contention before the timer

As of 0.37.0 [ordinary short waits](admission.md) stay on one socket. While a gameplay checkpoint is paused or the waiting limit is reached, registration can still be refused with the explicit reason `saving` before account creation. For direct loopback setup only, the fixture logs the refusal and retries the same registration after 250 ms, then 500 ms. The summary records the count in `registrationRetries`. Any further refusal, different error, ambiguous disconnect or failure of the extra-seat check fails setup. No retries occur during measured play. Keep failed attempts alongside repeats and report them separately. This fixture retry policy applies only to the loopback runner.

## What qualifies

Each ten-second interval requires 95% of the population moving, casting and reaching the assigned position, including the actual dungeon stations. Preserve the existing per-receiver delivery, 99–101% clock, control sampling, monitoring and restore thresholds. Re-evaluate the [ordinary soak report](../../tools/realm-endurance.mjs) and require the expected stage type and exact seat limit. The [regression checks](../../tests/realm-ladder.test.js) include false positives from a generic load, incomplete trades, a missing second fight, one lost character and one stalled receiver.

These short direct loopback tests establish headroom only on the machine that ran them. Public promotion still requires independent encrypted evidence. Keep the longer [endurance procedure](realm-endurance.md) and recovery rehearsal separate. Do not copy fixture credentials or save contents into the vault.
