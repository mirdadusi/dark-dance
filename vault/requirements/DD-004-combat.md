---
id: DD-004
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Combat
status: active
---

# Strike continuity

A frozen enemy keeps its current pose. A cancelled attack blends back to guard on thaw. A lethal blow must carry the previous pose into the fall. Bow limbs flex on draw and recover at release. The simulated damage event retains its timing across frame rates.

## Acceptance criteria

```gherkin
Scenario: Freeze a knight in the middle of a sword attack
  Given a knight winding up a strike
  When the knight freezes for a quarter second
  Then the weapon tip remains fixed until thaw
```

## Decisions

[Design record](../design/ADR-002-rigs.md)

## Implementation

[src/render/motion/motion.js](../../src/render/motion/motion.js) · [src/render/actors/hunter.js](../../src/render/actors/hunter.js) · [src/render/motion/pose-transition.js](../../src/render/motion/pose-transition.js) · [src/render/actors/actors.js](../../src/render/actors/actors.js) · [src/render/view.js](../../src/render/view.js)

## Verification

[Executable example](../../tests/behaviour.test.js) · [tests/strike-motion.test.js](../../tests/strike-motion.test.js) · [tests/warbands.test.js](../../tests/warbands.test.js)

[Iron Vigil test record](../evidence/iron-vigil.md)
