---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
---

# Author a change

Use Vaultbench **New requirement**. Keep the ID, project, category and status created by the extension. Paste the outline below into the body and replace every example. Write one action per scenario and include the important failure path. The words in the example are illustrative.

````markdown
# Recover a dropped grant

Describe the previous and new experience, where it applies, and who owns the decision.

## Acceptance criteria

```gherkin
Scenario: Reconnect after a reward
  Given a mage with one unclaimed grant
  When the mage reconnects twice
  Then the grant appears once
```

## Decisions

Update the relevant design section with the rule, tuning, exceptions and any effect on existing saves. Link it here.

## Implementation

Use Link to Code on the domain rule and on each adapter it changes.

## Verification

Link the focused test and evidence, including reproduction steps, result, device and limitations. Update affected guides, project links and player instructions.
````

A decision should record the context, chosen rule, rejected options and cost. An evidence note should record the revision, command, machine or browser, result, limitations and the next open question. Never copy player records or credentials into the workspace.
