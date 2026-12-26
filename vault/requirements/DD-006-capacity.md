---
id: DD-006
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Sustained active population

For continuous local observation follow [DD-080](DD-080-observation.md) and its [day procedure](../design/day-observation.md). Keep the two-hour and day reports distinct. Require all 120 scheduled sieges for the day, a single host, one population and a verified shutdown. Retain the independent encrypted requirement for admission decisions.

A thousand registered accounts do not demonstrate a playable realm. Require 60 seconds with 1,000 active clients using the target encrypted path, at least 99% simulation speed, at least eight updates per player per second, a 95th percentile update gap below 200 ms, the requested sampling rate, chat, movement, casts, clean disconnect accounting and a complete save reload. Repeat the test from a separate generator before increasing public admission. During every complete ten-second interval at least 950 clients must move and at least 950 must cast successfully.

For the current 200-player admission limit, first exercise the release candidate on a disposable loopback realm. Use a two-hour mixed run for local endurance evidence. Each receiver in each workload must average at least eight updates per second with p95 delivery below 200 ms. Record p99 and the longest gap. Fail any interruption of a second or longer. Check actual arrivals, movement and casts in every complete ten-second interval. A shorter replay exercises the harness. Only a separate, representative encrypted trial can justify changing public capacity.

The endurance gate must reject shorter captures, partial server observations and mismatched restore records. Require a successful shutdown checkpoint and the same run identifier on the measurement and restore. Every original hero must be present after the reload.

The mixed run must send the crowd to defend the threatened town on both odd and even days. Use received world time to prepare a rally before the Blood Moon. Keep the same travel, casting, movement and delivery thresholds. A forced departure during a fight must remain blocked. Keep that failure reproducible. Every ten-second window must account for each player exactly once in the position categories. Report a missed activity target separately from a missing or too short recording.

The full two-hour result must show all ten attacks during the corresponding crowd phases. Preserve the observed town, day, attack and defense state. A short evening rehearsal cannot qualify. Simulated defenders may use starter spells and potions only through the usual client commands, with the same inventory, mana and cooldown restrictions as players.

The mixed exercise should represent ordinary fights on the journey as well as a coordinated defense. Keep all twelve destinations, the input rate and the same check five seconds after each move. Distribute defensive spell roles across every group. Never cast while holding fire for a departure. For a missed arrival during combat, keep an aggregate count by nearby waystone.

The two-machine trial may wait up to five seconds before registration for its newly issued temporary certificate to become valid on the generator clock. Reject larger offsets, keep normal TLS validation and exclude setup from measured gameplay.

Apply the individual delivery target to encrypted trials and population surveys too. Every receiver must have at least eight updates per second, a p95 below 200 ms and no one-second silence. A passing pooled result cannot excuse a slow player. An older pooled log can describe a historical run but cannot pass this release check.

The independent encrypted test must verify one fresh population, one run ID, a successful final save and a match for every original hero. Confirm active play and continuous server monitoring during the timed window. In a mixed test, require delivery in both travel and crowded phases. Keep the two-hour local result and the independent result distinct. Emit only anonymous receiver ordinals and aggregate totals.

The [zero additional cost policy](../workflow.md#zero-additional-cost) applies to all trials. Use the existing machine by default. Hosted CI must skip jobs before runner allocation unless visibility is explicitly public. A two-machine benchmark requires verified coverage for its resource use. If coverage is unknown, record the missing evidence and continue locally.

The final reload must also match each active character's persisted fields against the authoritative character just before shutdown, under the same account. Losing even a single balance or upgrade fails the run. Keep character data local to the disposable host and publish only the number of matches.

A simulated traveller already at a waystone can observe combat ending between scheduled retries. On the first eligible sample after waiting for combat, request the pending journey. Respect the ordinary server refusal while in combat and suppress an immediate duplicate. Use the same movement, casting, arrival, time and coverage thresholds. Keep the result from the original client cadence.

A departing simulated group must try to evade repeated attacks using ordinary directional and jump inputs while holding fire. Base the dodge on the last received attack warning, keep the same waystone targets and five-second observation, and never shorten combat or ignore a failed interval.

Allow a departing mage's last projectile to finish its flight before the journey, even when the last frame showed no combat. Preserve 60 scheduled spells per settled mage per 30-second phase at 30 Hz. A mage remaining at the same stone continues to defend it until the boundary. Keep the existing combat hold, actual cast and arrival checks, and the original late-strike failure.

## Progression through local loads

A local capacity investigation starts with a measured mixed 200-player run including a scheduled attack on a city. Test 350 clients trading in two towns, then 500 clients in two simultaneous cooperative fights, then 1,000 across twelve destinations. Each later workload needs a fresh world and at least sixty seconds. Require the existing admission, activity, per-receiver delivery, clock, monitoring and restore checks at every stage. Stop at the first missed objective. Successful connections alone cannot qualify a workload.

Count completed trades acknowledged by both players, changed balances and progress after reload. Require both boss rooms to show a cooperative handoff and a damage window during overlapping fights, then verify operator participation and victory. Report the actual workload and local transport. A complete local result leaves the public limit unchanged.

## Acceptance criteria

```gherkin
Scenario: A rollback can keep every character ID
  Given an independent encrypted run with 200 players and a matching restart
  When one restored hero loses an upgrade but keeps the same ID
  Then the independent trial fails recovery even if every player received all updates

Scenario: Refuse a false positive based on socket count
  Given a one-minute 1000-player result
  When the world advances only 55 seconds
  Then the capacity check fails even though every connection survived

Scenario: Detect idle accounts after an initial burst
  Given a one-minute 1000-player result
  When most mages stop attacking in the last ten seconds
  Then the capacity check fails its sustained activity rule

Scenario: Detect one slow receiver in a busy crowd
  Given a crowd of 200 test mages receiving ten updates per second
  When one mage receives a late update every tenth packet
  Then the crowd fails the receiver check despite a fast pooled percentile

Scenario: Reject a restore from a different run
  Given a measurement and a restored roster of 200 mages
  When the checkpoint belongs to a different measurement
  Then the restore check fails even though both rosters have 200 heroes

Scenario: Rally before the attack on both towns
  Given the same mixed journey on two consecutive days
  When the Blood Moon rises during the crowd phase
  Then the crowd is assigned to the threatened town before and after each attack

Scenario: Defend travellers on the way to a rally
  Given twelve groups of travelling mages fighting on the road
  When each mage has a spell request before leaving and then holds fire
  Then every group has frost and fire support and no departing mage restarts combat

Scenario: A fast group hides a slow player on the encrypted path
  Given an independent encrypted run with 200 players and a matching restart
  When one receiver repeatedly waits 200 milliseconds while the others receive updates every 100 milliseconds
  Then the independent trial fails delivery despite its passing pooled timing

Scenario: An older checkpoint has enough accounts but the wrong heroes
  Given an independent encrypted run with 200 players and a matching restart
  When the saved account count matches but one original hero is missing
  Then the independent trial fails recovery even if every player received all updates
```

## Decisions

[Staged local trials](../design/realm-ladder.md) · [Design record](../design/ADR-001-realm.md) · [Endurance checks](../design/realm-endurance.md)

## Implementation

[Trial runner](../../tests/realm-ladder.mjs) · [Workloads](../../tests/realm-scenarios.mjs) · [src/rooms.js](../../src/rooms.js) · [src/server/realm-clock.js](../../src/server/realm-clock.js) · [tools/capacity-report.mjs](../../tools/capacity-report.mjs) · [Delivery measurements](../../tools/realm-endurance.mjs)

## Verification

[Load progression checks](../../tests/realm-ladder.test.js) · [Two-hour trials and memory measurements](../evidence/endurance-0336.md) · [Controlled public delay at 200 players](../evidence/public-0336.md) · [Return after simultaneous cuts](../evidence/recovery-0336.md)

[Independent delivery and recovery](../evidence/delivery-0334.md) · [Encrypted trial checks](../../tests/survey.test.js) · [Cost safeguards](../../tests/cost-policy.test.js)

[Executable example](../../tests/behaviour.test.js) · [tests/realm-capacity.mjs](../../tests/realm-capacity.mjs) · [tests/combat-profile.mjs](../../tests/combat-profile.mjs) · [tests/replica-profile.mjs](../../tests/replica-profile.mjs)

[Per-player checks](../../tests/realm-endurance.test.js) · [Receiver example](../../tests/horizon-steps.js) · [Iron Vigil test record](../evidence/iron-vigil.md)

[Rally schedule](../../tests/realm-route.mjs) · [Combat regression](../../tests/realm-siege.test.js) · [Failed journey and siege rehearsals](../evidence/realm-0332.md) · [Completed two-hour run](../evidence/endurance-0332.md)

[Earlier blocking flush](../evidence/endurance-0333.md) · [Two-hour pass and full character recovery](../evidence/endurance-0335.md) · [Controlled four-second delay](../evidence/isolation-0335.md#controlled-replay)
