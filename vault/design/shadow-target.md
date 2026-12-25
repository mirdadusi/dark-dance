---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Directional shadow storage · 0.34.2

[DD-051](../requirements/DD-051-lights.md) preserves shadow quality in the world and portraits. The moon and the portrait's key light each use a separate WebGL 2 context. The game selects percentage-closer filtering (PCF) for both.

## Which texture reaches the player

In Three.js 0.187.0, `WebGLShadowMap` normally creates an RGBA8 colour attachment and a separate depth texture. For PCF, `WebGLLights` supplies the depth texture to the lighting shader. The colour output from the depth pass is never sampled. [Create a target](../../src/render/shadow-target.js) with a single normalized red channel (R8). Use the same unsigned integer depth texture, less-than-or-equal comparison and linear filtering. Keep camera projection, bias, shadow radius, frame schedule, casters and shaders unchanged.

| Square map | RGBA8 colour | R8 colour | Reduction per target |
| ---: | ---: | ---: | ---: |
| 1,024 | 4 MiB | 1 MiB | 3 MiB |
| 1,536 | 9 MiB | 2.25 MiB | 6.75 MiB |
| 2,048 | 16 MiB | 4 MiB | 12 MiB |

These are requested colour bytes calculated from dimensions and format, excluding the unchanged depth texture. Driver padding, compression, physical GPU memory, bandwidth and frame times require separate measurements.

## Lifetime and exceptions

Changing the override alone must change the casting light count as well as enabling the pass. Three uses that count to refresh its lighting state. Without this step a cached shader can keep the disabled sampler or fail to sample a restored shadow.

Changing the [world shadow map size](../../src/render/frame-budget.js) disposes the old target with its owned depth texture. In [the world](../../src/render/view.js), leave the map empty while [depth programs](../../src/render/shadow-programs.js) compile. A pre-existing map tells the compiler to skip this work. Allocate just before the first real draw, including after re-enabling shadows. The [portrait](../../src/render/conversation.js) uses its own 1,024 × 1,024 target when its budget permits. Release it when the budget switches shadows off, even with the panel closed.

Keep Three's allocation for other light types, other filters, reversed depth, multiple viewports and sizes beyond the renderer limit. Variance shadow maps use the colour texture itself. Reversed depth requires different comparison and camera setup. When upgrading Three, recheck which attachment the shader samples, the default PCF depth settings and whether disposing the target still releases its owned textures.

## When the key light disappears · 0.34.5

At sunrise, sunset and the full phase of a Stillglass eclipse, the [sky cycle](../../src/render/sky-cycle.js) can reduce the directional light to exactly zero. Its shadow map changes only the direct contribution of this light. Rebuilding depth while that contribution is zero cannot change the image. Keep the allocated target and the same shader. Continue updating the sky, ambient light, weather, local lamps, poses and attack markers.

The [world view](../../src/render/view.js) requests one depth pass when the target is missing, a jump occurs or the display settings invalidate the old depth. Even a cancelled arrival can leave a target missing. The [shadow clock](../../src/render/frame-budget.js) skips further passes at zero intensity. As soon as any positive key returns, refresh on that frame, even if the usual interval has barely started. A dim light under a thick cloud still casts a shadow. Keep every lit Ultra frame, the existing 30 Hz cadence on lower tiers and the separate portrait schedule. A player who switched shadows off has no depth work to skip.

The [Stillglass example](../../tests/frame-steps.js) exposed both an extra draw during darkness and a stale frame on return. The [one-day comparison](../../tests/lighting-profile.mjs) sampled 720 seconds at 60 Hz with shadows enabled, no cuts after entry and the actual weather and solar clocks. The counts below are scheduled depth passes. Each location has a different eclipse schedule.

| Location | Setting | 0.34.4 | 0.34.5 |
| --- | --- | ---: | ---: |
| Vale | Balanced | 21,600 | 21,314 |
| Vale | Ultra | 43,200 | 42,626 |
| Stillglass | Balanced | 21,600 | 18,000 |
| Stillglass | Ultra | 43,200 | 35,996 |

Most of the Vale day is lit. Stillglass loses direct light for 30 seconds in each 180-second eclipse cycle. Lighting transitions and cuts can increase the update count. [Full-day tests](../../tests/lighting-work.test.js) require every lit Ultra frame to refresh. Validate the first thin shadow after totality on the target device. The scheduling comparison cannot predict actual frame times.

## Verification

The [fixed-quality browser test](../../tests/shadow-target-browser.mjs) checks both transitions and compares restored pixel hashes. The WebGLLights test also checks removal of the disabled shadow sampler and a new lighting state version after each change.

The [first example](../../tests/shadow-target.test.js) failed on Three's default RGBA colour format. All 27 checks passed after the change, including [loading](../../tests/loading.test.js), [frame budgets](../../tests/frame.test.js), [menu budgets](../../tests/menu-budget.test.js) and [portrait preparation](../../tests/school-portrait.test.js). The test runs Three's shadow allocation and light selection against a stub renderer. It compares all three depth configurations and shadow matrices against Three's defaults.

The [Chromium comparison](../../tests/asset-budget-browser.mjs) used local Vite checkouts of 0.34.1 and 0.34.2 with dependencies installed in each. Four Rookhaven views and three Sanctuary views on Ultra kept the same draw counts and geometry storage. Requested world texture storage fell from 169,545,060 to 156,962,148 bytes, a difference of 12 MiB. The new target used 4 MiB of R8 and retained `DEPTH_COMPONENT24`. The probe counts that depth format as four bytes per texel and excludes the separate portrait canvas. Actual allocation on a physical tablet remains unverified.

```sh
node --test tests/shadow-target.test.js tests/loading.test.js tests/frame.test.js tests/menu-budget.test.js tests/school-portrait.test.js
node tests/asset-budget-browser.mjs /path/to/0.34.1
```
