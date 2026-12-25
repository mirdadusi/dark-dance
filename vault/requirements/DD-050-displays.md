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

Scenario: A power-saving tablet recovers after a fight
  Given a tablet using automatic detail at its lowest scene tier
  When an isolated pause and a sustained slowdown interrupt steady 30 Hz play
  Then only sustained pressure softens the image and the Low pixel budget returns in steps

Scenario: Measure a stutter on the device
  Given a player starts the local profiler
  When a slow frame and world updates straddle a long menu visit
  Then the local breakdown excludes the menu and separates client work from scene preparation and drawing

Scenario: Identify a slow frame without changing its detail
  Given a player starts the local profiler
  When a rare hitch interrupts a hundred intervals with the same graphics settings
  Then distinguish the longest interval from p99 and measure each scene stage without counting a draw twice

Scenario: A street performer passes behind a building
  Given a solid house between the camera and a street performer
  When the wall fades and the camera turns away under a moving light
  Then skip only the fully concealed or offscreen rig and keep its shadow when needed

Scenario: A tower casts a shadow from outside the screen
  Given the moon and the player look in different directions
  When the city checks masonry against both views
  Then include each visible or shadow casting section and keep all sections if the shadow view is missing

Scenario: A group enters the street together
  Given six distant arrivals with ready outfits and a nearby attacker
  When the renderer prepares the crowd during one frame
  Then four distant rigs and the attacker appear and the other two can follow next frame
```

In Settings → Diagnostics, offer a one-minute sample of active gameplay. Keep it in memory, stop on request and forget it when the session ends. Show frame hitches, observed world-update gaps and their variation, and separate client, scene and submission times. GPU timing is optional. Skip unavailable samples without waiting for the GPU. Never include these measurements in the copyable or sendable report. The issue selector and one-time consent continue to apply only to that report.

A single 250–2,000 ms interruption on a stable 30 Hz tablet must leave the image sharp. Recurrent long frames still count. After a real slowdown, let the mobile Automatic buffer recover before increasing scene cost. Allow a stable 30 Hz display to restore Low. When a higher setting immediately loses its frame rate, wait longer before trying that same step again. A menu or hidden page breaks consecutive samples. Keep manual settings, model detail overrides and the selected preset independent.

## Detail overrides

For 0.34.1 keep the existing near and distant costumes, face geometry, animation clock and shadow settings. Skip a rig's matrix traversal only if its whole padded body is hidden from the camera and no current shadow needs it. Never skip the local mage. Keep attacks, target selection, bearings, nameplate priority and warning circles independent of rig visibility. A cut, newly visible wall edge or fading house must restore the current pose in that frame. Keep the original material order and triangle detail in every submitted building section.

For 0.34.0 preserve the selected drawing buffer, character detail, scenery, lighting, shadow cadence, effects and controls. Compare the same camera and journey on both tablet Low and desktop Ultra. Reuse an [exact ground sample](../design/ground-sampling.md) within its frame. For flying wildlife reuse only a matching grid and realm timestamp, then evaluate visibility, wing motion and the current camera on each display frame.

Show the worst frame interval and p99 separately. Within preparation, time the world and scenery, actors, effects and labels, and scene matrices. Count average draw calls and triangles including shadow and film passes, and peak textures and geometries. Keep these numbers local and bounded. Unsupported GPU timers must not block drawing. Never report a desktop simulation as evidence of tablet hardware performance.

On a forest walk or camera turn, skip unchanged instance matrices in GPU updates. Preserve order and every visible transform at GPU precision. Changes queued while hidden must survive the next rebuild. A fade must never rescale the root position or accumulate across frames.

Full character detail applies at creation to monsters and residents as well as the mage. Keep the compact automatic budgets available when the player prefers performance. Check the [monster render audit](../evidence/monster-render.md) and [frame budget](../../src/render/frame-budget.js). [Street residents](../../src/render/world/city.js) follow the same character detail preference.

## Decisions

[Adaptive scene and pixel recovery](../design/adaptive-recovery.md)

[Rendering budget and exceptions](../design/crowd-animation.md)

[Actor visibility](../design/actor-visibility.md) · [Building sections and shadow passes](../design/scenery-visibility.md)

[How a frame reaches the screen](../guide/frame-time.md)

[Exact terrain and actor heights](../design/ground-sampling.md) · [Magic Schools portraits](../design/school-portrait.md)

## Implementation

[Crowd scheduler](../../src/render/actors/approach.js) · [Local rotation](../../src/render/motion/joint-rotation.js) · [Skin shader](../../src/render/actors/surface-detail.js)

[Actor bounds](../../src/render/actor-visibility.js) · [Masonry](../../src/render/world/masonry.js) · [Static batches](../../src/render/world/visibility.js) · [Street schedules](../../src/render/world/city.js) · [Architecture](../../src/render/world/architecture.js) · [Realm](../../src/render/realm.js)

[Runtime](../../src/client/mobile-runtime.js) · [Resolution policy](../../src/render/frame-budget.js) · [Scene](../../src/render/view.js) · [Local profiler](../../src/client/local-profile.js) · [GPU timer](../../src/render/gpu-profile.js) · [Diagnostics screen](../../src/client/diagnostic-ui.js)

## Verification

[Recovery and interruptions](../../tests/adaptive-recovery.test.js) · [Long play replay](../../tests/adaptation-profile.mjs)

[Crowd steps](../../tests/crowd-steps.js) · [Frame replay](../../tests/animation-profile.mjs)

[0.34.4 evidence](../evidence/combat-0344.md) · [Regression tests](../../tests/tablet-actors.test.js)

[0.34.1 results](../evidence/visibility-0341.md) · [Camera and walls](../../tests/actor-visibility.test.js) · [Shadow and index tests](../../tests/scenery-visibility.test.js) · [City replay](../../tests/scenery-replay.mjs) · [Pixel and timing comparison](../../tests/visibility-browser.mjs)

[0.34.0 results](../evidence/rendering-0340.md) · [Cold and warm routes](../../tests/render-profile.mjs) · [Forest replay](../../tests/forest-transfer.mjs) · [Instance updates](../../tests/scenery.test.js) · [Actor placement](../../tests/ground-sampling.test.js)

[Steps](../../tests/frame-steps.js) · [Measurement](../../tests/frame-profile.mjs) · [Results and limits](../evidence/steady-stride.md) · [Ultra comparison](../../tests/ultra-clarity-browser.mjs) · [Tablet tests](../../tests/graphics-preferences.test.js)

[Local sampling tests](../../tests/local-profile.test.js) · [English and Czech device flow](../../tests/local-profile-browser.mjs) · [Tablet procedure and browser evidence](../guide/frame-time.md#measure-one-minute-on-a-tablet)
