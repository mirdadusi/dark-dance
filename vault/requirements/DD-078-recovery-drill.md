---
id: DD-078
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Rehearse a restart without reviving old accounts or reversing trades

The operator can verify any retained generation. Only a specifically chosen, newest generation may be staged for recovery. A broken newest generation blocks staging. An earlier password, a deleted account or a settled item must never reappear because a command fell back to an older save.

Stage a complete set of public and invitation worlds in a fresh private workspace. Check the copies with the real loaders before exposing the ready directory. Keep the source backup, production worlds and unrelated files unchanged. Never route players or start a server from the staging command.

After a failed upgrade, test the matching old release with its own backup in isolation. After a successful account or market change, keep any older result isolated. Verify the latest account deletion, credential rotation and both sides of the sale before reopening. If the latest trustworthy state is missing, keep access closed until the discrepancies have been resolved. An isolated same-machine exercise cannot establish recovery after loss of a host.

## Acceptance criteria

```gherkin
Scenario: Reject an older recovery point instead of undoing a deletion
  Given two private recovery points separated by an account deletion
  When the operator stages the old generation and then the newest
  Then only the latest world is ready and the removed account stays absent
```

## Decisions

[Private recovery procedure](../design/realm-ops.md#stage-a-recovery-copy) · [Confirmed progress](DD-075-progress.md)

## Implementation

[Verified copies](../../src/server/realm-backup.js) · [World loaders](../../src/server/party-store.js)

## Verification

Run the [pinned upgrade tests](../design/release-checks.md#rehearse-switching-versions) for the previous recovery baseline, deployed release and immediately preceding candidate. A current-version restart cannot replace those results. See [0.37.2](../evidence/qualification-0372.md).

[Deletion example](../../tests/restore-steps.js) · [Safety checks](../../tests/realm-backup.test.js) · [Process recovery](../../tests/recovery-drill.test.js) · [Unavailable storage](../../tests/economy-recovery.test.js) · [Measured rehearsal](../evidence/recovery-0360.md)
