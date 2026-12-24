---
id: DD-006
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Sustained active population

A thousand registered accounts do not demonstrate a playable realm. Require 60 seconds with 1,000 active clients using the target encrypted path, at least 99% simulation speed, at least eight updates per player per second, a 95th percentile update gap below 200 ms, the requested sampling rate, chat, movement, casts, clean disconnect accounting and a complete save reload. Repeat the test from a separate generator before increasing public admission. During every complete ten-second interval at least 950 clients must move and at least 950 must cast successfully.

For the current 200-player admission limit, first exercise the release candidate on a disposable loopback realm. Use a two-hour mixed run for local endurance evidence. Each receiver in each workload must average at least eight updates per second with p95 delivery below 200 ms. Record p99 and the longest gap. Fail any interruption of a second or longer. Check actual arrivals, movement and casts in every complete ten-second interval. A shorter replay exercises the harness. Only a separate, representative encrypted trial can justify changing public capacity.

The endurance gate must reject shorter captures, partial server observations and mismatched restore records. Require a successful shutdown checkpoint and the same run identifier on the measurement and restore. Every original hero must be present after the reload.

The mixed run must send the crowd to defend the threatened town on both odd and even days. Use received world time to prepare a rally before the Blood Moon. Keep the same travel, casting, movement and delivery thresholds. A forced departure during a fight must remain blocked. Keep that failure reproducible. Every ten-second window must account for each player exactly once in the position categories. Report a missed activity target separately from a missing or too short recording.

The full two-hour result must show all ten attacks during the corresponding crowd phases. Preserve the observed town, day, attack and defense state. A short evening rehearsal cannot qualify. Simulated defenders may use starter spells and potions only through the usual client commands, with the same inventory, mana and cooldown restrictions as players.

The mixed exercise should represent ordinary fights on the journey as well as a coordinated defense. Keep all twelve destinations, the input rate and the same check five seconds after each move. Distribute defensive spell roles across every group. Never cast while holding fire for a departure. For a missed arrival during combat, keep an aggregate count by nearby waystone.

The two-machine trial may wait up to five seconds before registration for its newly issued temporary certificate to become valid on the generator clock. Reject larger offsets, keep normal TLS validation and exclude setup from measured gameplay.

## Acceptance criteria

```gherkin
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
```

## Decisions

[Design record](../design/ADR-001-realm.md) · [Endurance checks](../design/realm-endurance.md)

## Implementation

[src/rooms.js](../../src/rooms.js) · [src/server/realm-clock.js](../../src/server/realm-clock.js) · [tools/capacity-report.mjs](../../tools/capacity-report.mjs) · [Delivery measurements](../../tools/realm-endurance.mjs)

## Verification

[Executable example](../../tests/behaviour.test.js) · [tests/realm-capacity.mjs](../../tests/realm-capacity.mjs) · [tests/combat-profile.mjs](../../tests/combat-profile.mjs) · [tests/replica-profile.mjs](../../tests/replica-profile.mjs)

[Per-player checks](../../tests/realm-endurance.test.js) · [Receiver example](../../tests/horizon-steps.js) · [Iron Vigil test record](../evidence/iron-vigil.md)

[Rally schedule](../../tests/realm-route.mjs) · [Combat regression](../../tests/realm-siege.test.js) · [Failed journey and siege rehearsals](../evidence/realm-0332.md) · [Completed two-hour run](../evidence/endurance-0332.md)
