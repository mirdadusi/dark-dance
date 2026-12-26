---
id: DD-066
type: requirement
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Recover an account with an offline code

Let a signed-out player replace a forgotten password. An old code expires only after a successful replacement.

Keep the account's contact settings and any active restrictions through recovery and restart. A suspended player can change the password and delete the account with the new password. They cannot enter the realm until the restriction ends. A report expires 30 days after filing. At that deadline it loses the ability to trigger a restriction or block a new report, even between cleanup passes.

## Acceptance criteria

```gherkin
Scenario: Replace the code
  Given a signed-out account holding a saved code
  When a replacement password and code are committed
  Then only the replacement code works and the same hero remains

Scenario: Interrupted reset
  Given a signed-out account holding a saved code
  When storage rejects credential rotation
  Then the old verifier and recovery code still work

Scenario: A delayed decision on a recovered account
  Given a recovered account with a report that just reached thirty days
  When the running realm receives a queued suspension before cleanup
  Then the decision is stale and the account remains unrestricted
```

## Decisions

[Implementation and operational limits](../guide/safe-return.md) · [Earlier review](../guide/review-030.md)

## Implementation

[account-recovery.js](../../src/server/account-recovery.js) · [citizens.js](../../src/server/citizens.js) · [recovery-ui.js](../../src/client/recovery-ui.js) · [moderation.js](../../src/server/moderation.js) · [account-deletion.js](../../src/server/account-deletion.js)

## Verification

[Steps](../../tests/return-steps.js) · [recovery.test.js](../../tests/recovery.test.js) · [recovery-browser.mjs](../../tests/recovery-browser.mjs) · [Staged account restore](../../tests/commons.test.js) · [Review deadlines](../../tests/moderation.test.js) · [Test record](../evidence/safe-return.md)
