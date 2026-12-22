---
id: DD-066
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Realm
status: active
---

# Recover an account with an offline code

Let a signed-out player replace a forgotten password. An old code expires only after a successful replacement.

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
```

## Decisions

[Implementation and operational limits](../guide/safe-return.md) · [Earlier review](../guide/review-030.md)

## Implementation

[account-recovery.js](../../src/server/account-recovery.js) · [citizens.js](../../src/server/citizens.js) · [recovery-ui.js](../../src/client/recovery-ui.js)

## Verification

[Steps](../../tests/return-steps.js) · [recovery.test.js](../../tests/recovery.test.js) · [recovery-browser.mjs](../../tests/recovery-browser.mjs) · [Test record](../evidence/safe-return.md)
