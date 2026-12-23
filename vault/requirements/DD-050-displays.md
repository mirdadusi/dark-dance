---
id: DD-050
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Fit the screen without losing control

Change the 3D cost independently from the HUD. A poor stretch should recover gradually, while opening a menu or turning the phone should leave player preferences intact.

## Acceptance criteria

```gherkin
Scenario: A loaded desktop
  Given High graphics and automatic resolution
  When rendering continues at 35 frames per second for four seconds
  Then reduce the load while keeping the selected ceiling

Scenario: A large screen
  Given a high density phone, iPad and desktop display
  When the display turns from landscape to portrait
  Then each orientation has the same bounded game pixel count

Scenario: Avoid a soft image under moderate tablet load
  Given a tablet using automatic detail at its lowest scene tier
  When it holds 23 frames per second for six seconds
  Then keep an intermediate resolution with the emergency scale reserved for heavier load
```

## Detail overrides

Full character detail applies at creation to monsters and residents as well as the mage. Keep the compact automatic budgets available when the player prefers performance. Check the [monster render audit](../evidence/monster-render.md) and [frame budget](../../src/render/frame-budget.js). [Street residents](../../src/render/world/city.js) follow the same character detail preference.

## Decisions

[How a frame reaches the screen](../guide/frame-time.md)

## Implementation

[Runtime](../../src/client/mobile-runtime.js) · [Resolution policy](../../src/render/frame-budget.js) · [Scene](../../src/render/view.js)

## Verification

[Steps](../../tests/frame-steps.js) · [Measurement](../../tests/frame-profile.mjs) · [Results and limits](../evidence/steady-stride.md) · [Ultra comparison](../../tests/ultra-clarity-browser.mjs) · [Tablet tests](../../tests/graphics-preferences.test.js)
