---
id: DD-010
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Measure the active player ceiling

Apply the 1,000-player service objectives at each measured population. Count a stage only when all accounts in the full run reload. Report the highest passing stage before the first failure. An isolated result cannot change the live cap. A pass at a smaller population never satisfies DD-006.

## Acceptance criteria

```gherkin
Scenario: Retain the last passing stage on an overloaded host
  Given a passing 300 player stage followed by an overloaded 400 player stage
  When all 400 players reload successfully
  Then the survey reports 300 as the tested ceiling and 400 as the first miss
```

## Decisions

[Capacity target](DD-006-capacity.md) · [Reproduction](../capacity.md)

## Implementation

[Stage runner](../../tests/realm-capacity.mjs) · [Release checks](../../tools/capacity-report.mjs)

## Verification

[Survey combinations](../../tests/survey.test.js) · [Measured limits](../evidence/drowned-horizon.md)
