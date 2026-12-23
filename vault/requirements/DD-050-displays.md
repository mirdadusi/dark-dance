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

Scenario: Measure a stutter on the device
  Given a player starts the local profiler
  When a slow frame and world updates straddle a long menu visit
  Then the local breakdown excludes the menu and separates client work from scene preparation and drawing
```

In Settings → Diagnostics, offer a one-minute sample of active gameplay. Keep it in memory, stop on request and forget it when the session ends. Show frame hitches, observed world-update gaps and their variation, and separate client, scene and submission times. GPU timing is optional. Skip unavailable samples without waiting for the GPU. Never include these measurements in the copyable or sendable report. The issue selector and one-time consent continue to apply only to that report.

## Detail overrides

Full character detail applies at creation to monsters and residents as well as the mage. Keep the compact automatic budgets available when the player prefers performance. Check the [monster render audit](../evidence/monster-render.md) and [frame budget](../../src/render/frame-budget.js). [Street residents](../../src/render/world/city.js) follow the same character detail preference.

## Decisions

[How a frame reaches the screen](../guide/frame-time.md)

## Implementation

[Runtime](../../src/client/mobile-runtime.js) · [Resolution policy](../../src/render/frame-budget.js) · [Scene](../../src/render/view.js) · [Local profiler](../../src/client/local-profile.js) · [GPU timer](../../src/render/gpu-profile.js) · [Diagnostics screen](../../src/client/diagnostic-ui.js)

## Verification

[Steps](../../tests/frame-steps.js) · [Measurement](../../tests/frame-profile.mjs) · [Results and limits](../evidence/steady-stride.md) · [Ultra comparison](../../tests/ultra-clarity-browser.mjs) · [Tablet tests](../../tests/graphics-preferences.test.js)

[Local sampling tests](../../tests/local-profile.test.js) · [English and Czech device flow](../../tests/local-profile-browser.mjs) · [Tablet procedure and browser evidence](../guide/frame-time.md#measure-one-minute-on-a-tablet)
