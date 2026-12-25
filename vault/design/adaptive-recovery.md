---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Restoring detail after a slow fight · 0.34.5

[DD-050](../requirements/DD-050-displays.md) protects the player's selected detail. During a difficult fight, a tablet might lower the cost of the scene and then reduce the number of pixels drawn. When combat ends, a tablet in a power-saving mode can remain at a very steady 30 Hz. The old controller waited for 36 fps to restore the full Low image and 54 fps to restore the scene. The result could be a visibly softer game for the remainder of the session.

This applies to the 3D drawing buffer and scene complexity. CSS layout, browser magnification, the touch areas, camera zoom and the shared simulation have independent owners. See [touch controls](../requirements/DD-003-controls.md) for a missing movement area. These decisions never change an account, a save or a player's preferred preset.

## Following one frame

1. The [game loop](../../src/main.js) passes the time between animation callbacks in seconds to the [scene controller](../../src/client/mobile-runtime.js). A menu stops sampling. On the first frame back the loop discards the incomplete windows for both controllers. Hiding the page also resets the windows. The live quality survives these interruptions. With adaptation disabled the loop skips both controllers.
2. On mobile Automatic, the lowest scene tier first keeps the Low pixel budget. The [buffer controller](../../src/render/frame-budget.js) can step down to two thirds or 0.60 if the next two seconds are still slow. Only this extra step changes in response to a held low frame rate once the scene reaches its floor.
3. An isolated gap from 250 to 2,000 ms discards the current buffer window. It previously counted toward the window's total time and a single 800 ms interruption could send the picture straight to the smallest size. Additional gaps within four seconds still count as pressure. A gap longer than two seconds or an invalid interval clears the partial samples.
4. Restore the image first. From 0.60, two consecutive windows at 24 fps or higher allow a return to two thirds. Two windows at 36 fps or higher allow the next step to 0.75. A paced display gets another route to 0.75, detailed below. While the Automatic mobile scale is still below 0.75, the scene controller cannot raise the cost of the scene.
5. Sharp image continues to use the preset for the drawing buffer. Frame rate continues to follow the live scene tier. Neither override waits for the extra buffer test. Manual resolution, shadow, weather, terrain and character overrides retain their existing rules. The controller never writes temporary quality to preferences.

## Deciding when to try the next tier

A [steady 30 Hz window](../../src/render/adaptation.js) averages 29.5 to 30.5 fps with at least 94% of its frames between 31 and 36 ms. That is a timing heuristic. The game cannot tell whether an operating system is saving power. A merely similar average across irregular frames is insufficient.

Four consecutive steady windows allow the intermediate image to try 0.75. Once the image has returned, five steady windows allow the fallback scene to try Low. This route cannot increase scene detail above Low. The ordinary return path still needs four smooth windows at 54 fps or higher for each step. Each window lasts about two seconds of active samples. After each scene change the controller allows three seconds to settle before ordinary sampling resumes.

When a higher setting fails during either of its first two measured windows, the [retry rule](../../src/render/adaptation.js) doubles the number of good windows required before trying that same setting again. A repeated failure doubles it once more, up to four times the original wait. The controllers have separate counters. Each remembers one failed tier. Two accepted windows on that tier clear its penalty. A manual reset also clears the history. Lowering detail remains available without this wait. The trade-off is a longer return to the highest preset when the scene really has become easier after several failed probes.

## Reproducing the changes

The five new [controller tests](../../tests/adaptive-recovery.test.js) and the [tablet scenario](../../tests/frame-steps.js) failed on 0.34.4. The scenario starts a tablet at the lowest scene cost, inserts one 800 ms pause, simulates a fight at 15 fps, and then resumes a steady 30 Hz. A failure before the fight meant an unnecessary resolution change. A failure after the fight meant the image stayed below the selected Low budget.

Run `node tests/adaptation-profile.mjs /path/to/0.34.4` from the current checkout. The [replay](../../tests/adaptation-profile.mjs) supplies three minutes of synthetic intervals per row. On 25 December 2026, Node 26.15.1 compared the [0.34.4 revision](https://github.com/mirdadusi/velthrain/commit/0822a89) and 0.34.5 locally.

| Frame schedule | 0.34.4 | 0.34.5 |
| --- | --- | --- |
| Low tablet at 15 fps for 30 s, then steady 30 Hz | Still at scene 0.60 and scale 2/3 after 180 s | Both back to Low at 51.33 s |
| High desktop at 35 fps when High and 60 fps otherwise | 22 scene changes | 11 scene changes |
| Low tablet at 15 fps when Low, then 23 fps at full Low scale or 40 fps at the smaller scale | 57 buffer changes | 21 buffer changes |
| Ultra desktop at 15 fps for 30 s, then 60 fps | Back to Ultra at 71.38 s | Back to Ultra at 71.38 s |

These are controller decisions under an imposed workload. The two alternating workloads deliberately make the next setting unsustainable. Fewer switches should reduce unnecessary resizing, but these counts cannot establish a frame rate or estimate GPU cost on a real device. Repeat the [tablet test](../guide/frame-time.md#measure-one-minute-on-a-tablet) with the same route, camera and preset after sustained load. Verify that entering a menu does not change the resolution and that closing it does not count a menu pause as a slow fight.
