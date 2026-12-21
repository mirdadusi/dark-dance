---
id: DD-038
type: requirement
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Read the contrary line and repair the loom

Trace Yrsa’s chart and give Linnet the recovered clapper. Puzzle mistakes keep earned stages. Record the forest tracing at the loom.

## Acceptance criteria

```gherkin
Scenario: Tie the west winch
  Given a mage reading Yrsa’s chart at Kestrel Rise
  When the mage ties a wrong line then the line pulling west
  Then the winch grants its chapter once and the Gaol opens

Scenario: Weave a crossing
  Given a mage who recovered the bell clapper
  When the mage repairs the sail car, misses a note and plucks the knots in order
  Then the Basilica unlock survives a reload and the tracing can be registered once
```

## Decisions

[A Bell in the Grass](../design/avara.md) · [The Moving Heavens](../design/moving-heavens.md)

## Implementation

[avara-ui.js](../../src/expeditions/avara/avara-ui.js) · [avara.js](../../src/expeditions/avara/avara.js) · [avara.test.js](../../tests/avara.test.js)

## Verification

[Executable steps](../../tests/avara-steps.js) · [Checks and limits](../evidence/bell-in-the-grass.md)
