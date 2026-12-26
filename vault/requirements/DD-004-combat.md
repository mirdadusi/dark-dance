---
id: DD-004
type: requirement
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Strike continuity

A frozen enemy keeps its current pose. A cancelled attack blends back to guard on thaw. A lethal blow must carry the previous pose into the fall. Bow limbs flex on draw and recover at release. The simulated damage event retains its timing across frame rates.

Keep the supporting boot still during a steady sidestep while casting. Nearby four-legged creatures should brace on the slope beneath each paw. Keep the existing distance limit on terrain probes and the authored dive in Hadrun’s encounter.

## Acceptance criteria

```gherkin
Scenario: Freeze a knight in the middle of a sword attack
  Given a knight winding up a strike
  When the knight freezes for a quarter second
  Then the weapon tip remains fixed until thaw

Scenario: A frozen bite is cancelled
  Given a Mirror Hound winding up a bite
  When the hound freezes and thaws with no remaining warning
  Then the muzzle eases back to guard without a phantom lunge

Scenario: Four paws on uneven ground
  Given a Mirror Hound and Hadrun standing across a slope
  When the nearby creatures settle before an attack
  Then all four paws of each creature meet the slope

Scenario: Side casting
  Given a mage moving sideways while aiming Tempest
  When the caster strides at steady speed with the staff raised
  Then the lead boot stays planted during support without crossing the other leg
```

## Decisions

[Design record](../design/ADR-002-rigs.md) · [Paw contact and sidesteps](../design/ADR-002-rigs.md#paw-contact-and-sidesteps)

## Implementation

[src/render/motion/motion.js](../../src/render/motion/motion.js) · [src/render/actors/hunter.js](../../src/render/actors/hunter.js) · [src/render/motion/pose-transition.js](../../src/render/motion/pose-transition.js) · [src/render/actors/actors.js](../../src/render/actors/actors.js) · [src/render/view.js](../../src/render/view.js)

[Four-legged rig](../../src/render/actors/quadruped.js) · [Paw placement](../../src/render/motion/paw-stance.js)

## Verification

[Knight example](../../tests/behaviour.test.js) · [Strike examples](../../tests/strike-steps.js) · [tests/strike-motion.test.js](../../tests/strike-motion.test.js) · [tests/warbands.test.js](../../tests/warbands.test.js)

[Iron Vigil test record](../evidence/iron-vigil.md)
