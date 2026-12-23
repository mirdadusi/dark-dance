---
id: DD-076
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Tell a stalled realm from a healthy one

An operator can check the running server over a private terminal, even when the game cannot answer public requests. The server publishes a single aggregate snapshot outside the site. Keep names, identifiers, packet contents, chat, diagnostic reports and credentials out of it. Keep public liveness and player counts compatible.

## Acceptance criteria

```gherkin
Scenario: A failed public save stays visible until that realm recovers
  Given a monitored realm with one active mage
  When a realm checkpoint fails and a party checkpoint succeeds
  Then the dashboard reports the failed realm until its own checkpoint succeeds

Scenario: An idle map is different from a stale monitor
  Given a fresh snapshot of an empty realm
  When the operator checks it immediately and again after sixteen seconds
  Then the empty map starts ready and the stale report demands investigation
```

## Recoverability

An operator can capture the last committed public world and all party checkpoints to a separate private location and rehearse restoring a named generation. A missing public save or a failed restore must preserve the previous recovery point. Bound the number of copies. Exclude diagnostic submissions, staging files and operator snapshots.

## Decisions

[Private realm monitoring and alert thresholds](../design/realm-ops.md)

## Implementation

[Host lifecycle](../../server.js) · [Room measurements](../../src/rooms.js) · [Window and publication](../../src/server/realm-ops.js) · [Private dashboard](../../src/server/realm-dashboard.js) · [Local launcher](../../tools/realm-ops.mjs) · [Backup and rehearsal](../../src/server/realm-backup.js)

## Verification

[Operator scenarios](../../tests/ops-steps.js) · [Metrics, private files and dashboard checks](../../tests/realm-ops.test.js) · [Isolated recovery checks](../../tests/realm-backup.test.js)
