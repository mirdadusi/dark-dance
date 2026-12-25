---
id: DD-070
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Responsive controls with authoritative results

A player should see an immediate response to movement and casting. The host still decides which actions succeed. The device must respond to sustained or recurring frame stalls.

A mage changing schools during a cold preview should see the latest selection without restarting the same model. Keep the existing visual tier and all three facial atlases. Give the browser a chance to paint the controls between uploads. Discard obsolete builds on a different surface, detail tier or outfit, and leave the controls usable if WebGL becomes unavailable.

## Acceptance criteria

```gherkin
Scenario: Moving through a touch command
  Given a mage holding the stick east
  When the touch Ultimate arrives without movement axes
  Then walking continues until the original lease expires

Scenario: An unavailable spell
  Given a local spell gesture awaiting approval
  When the server acknowledges the input without a cast
  Then the gesture stops and the client awards no hit

Scenario: Intermittent freezes
  Given a tablet using the Low preset
  When an 800 ms stall interrupts every fifteenth frame
  Then detail drops to the emergency scale and stays there

Scenario: A confirmed ice crown on a slope
  Given a confirmed ice signature crossing uneven terrain
  When its 24 spikes rise together
  Then one instanced draw keeps all 24 original ground heights and the same expiry

Scenario: Two ice spikes overlap the mage near Veilfall
  Given a confirmed ice signature crossing uneven terrain
  When its 24 spikes rise together
  Then overlapping ice blends with the scene and the time dial still adds light
```

## Decisions

[Rendering budget and exceptions](../design/spell-work.md) keep all 24 Winter Crown spikes, their timing and the cyan school tint. Blend translucent facets over the scene at a maximum of 38% opacity per face. Keep the time dial and common cast cues luminous.

[Schedule the school portrait](../design/school-portrait.md) independently from gameplay and admissions.

[Separate visual feedback from committed changes](../guide/review-031.md#3-where-each-job-belongs) and retain compatibility with older installations. [Save and resume](../design/progress-commit.md) defines when input pauses and how a lost connection recovers.

## Implementation

[Signature batching](../../src/render/spells/ritual-fx.js) · [Storm](../../src/render/spells/sorcery.js) · [Particle motion](../../src/render/spells/spray.js)

[Controls](../../src/client/controls.js) · [Local prediction](../../src/client/prediction.js) · [Server input](../../src/server/realm-input.js) · [Frame controller](../../src/client/mobile-runtime.js)

## Verification

[0.34.5 device and rendering checks](../evidence/viewport-0345.md)

[Ice crown steps](../../tests/spell-work-steps.js) · [Effect replay](../../tests/spell-profile.mjs)

[0.34.4 evidence](../evidence/combat-0344.md) · [Regression tests](../../tests/spell-work.test.js)

[Portrait scheduling and cancellation](../../tests/school-portrait.test.js)

[Executable steps](../../tests/response-steps.js) · [Timing and ordering](../../tests/responsiveness.test.js) · [Browser taps](../../tests/responsiveness-browser.mjs)
