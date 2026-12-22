---
id: DD-047
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Combat
status: active
---

# Stamp the iron and catch each tooth

Use server time and two distinct contributors on alternating controls. A solo visitor can perform every part. The final opening belongs to all eligible mages.

## Acceptance criteria

```gherkin
Scenario: Reverse the die
  Given two mages on opposite sides of the iron press
  When the first stamps, tries to turn the die and then yields to the second
  Then only the other mage can turn the die before the final stamp opens Inara’s guard

Scenario: Three separate locks
  Given two mages before the chained axle
  When they alternate all three pairs and replay the first lock at the last tooth
  Then the replay is harmless and the final lock opens Kharon’s guard for six seconds
```

## Decisions

[A Nail for the Sky](../design/othrys.md) · [The Moving Heavens](../design/moving-heavens.md)

## Implementation

[othrys-encounters.js](../../src/expeditions/othrys/othrys-encounters.js) · [timed-ward.js](../../src/expeditions/timed-ward.js) · [othrys-network.test.js](../../tests/othrys-network.test.js)

## Verification

[Executable steps](../../tests/othrys-steps.js) · [Checks and limits](../evidence/nail-for-the-sky.md)
