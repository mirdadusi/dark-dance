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

## Verification

The [fixed-quality browser test](../../tests/shadow-target-browser.mjs) checks both transitions and compares restored pixel hashes. The WebGLLights test also checks removal of the disabled shadow sampler and a new lighting state version after each change.

The [first example](../../tests/shadow-target.test.js) failed on Three's default RGBA colour format. All 27 checks passed after the change, including [loading](../../tests/loading.test.js), [frame budgets](../../tests/frame.test.js), [menu budgets](../../tests/menu-budget.test.js) and [portrait preparation](../../tests/school-portrait.test.js). The test runs Three's shadow allocation and light selection against a stub renderer. It compares all three depth configurations and shadow matrices against Three's defaults.

The [Chromium comparison](../../tests/asset-budget-browser.mjs) used local Vite checkouts of 0.34.1 and 0.34.2 with dependencies installed in each. Four Rookhaven views and three Sanctuary views on Ultra kept the same draw counts and geometry storage. Requested world texture storage fell from 169,545,060 to 156,962,148 bytes, a difference of 12 MiB. The new target used 4 MiB of R8 and retained `DEPTH_COMPONENT24`. The probe counts that depth format as four bytes per texel and excludes the separate portrait canvas. Actual allocation on a physical tablet remains unverified.

```sh
node --test tests/shadow-target.test.js tests/loading.test.js tests/frame.test.js tests/menu-budget.test.js tests/school-portrait.test.js
node tests/asset-budget-browser.mjs /path/to/0.34.1
```
