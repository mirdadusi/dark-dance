---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Tablet feedback and field combat · 23 December 2026

## What we learned before this change

The tester reported that menu navigation now felt fine. They had trouble recognizing the mage, saw excessive movement in puddles and still defeated similar-level monsters with a single spell. A separate observation concerned the oval visible through a tree. The [closed test record](../../mobile/play/closed-test-feedback.md) keeps these observations separate from development checks.

The voluntary report was for **solo**, Android shell 0.31.0, game 0.32.0, web build `KqaO8wkI`. Low was adapting to 0.60, with a 658 × 395 drawing buffer, no shadows and minimal weather. The report does not verify a tablet model. The [earlier run](responsiveness-032.md) was online. Comparing the two cannot isolate the effect of this patch.

| Measurement | Observation |
| --- | --- |
| Last minute of play | 22.2 fps overall. The six windows ranged from 18.4 to 27.0 fps. |
| 124 active seconds | p95 67 ms, p99 100 ms, longest 167 ms, no intervals of 250 ms or longer |
| Menu response estimates | 36 recorded, longest 215 ms |
| Menu frames | 19 intervals reached 250 ms. The longest lasted 618 ms. |

The feedback supports keeping the current menu controls. It leaves sustained frame rate and occasional menu stalls open. Frame intervals and tap response times measure different things. Do not copy raw reports or user identifiers into this note.

## Checks for web build `DMWmx3jl`

- [Mobile mage](../design/hero-detail.md) · Chromium emulating touch with 658 × 395 world pixels. A 2.1 m reference in landscape projects to 142.7 pixels, up from 108.5. The compact starter body and head use 18,096 triangles, down from 18,276. Confirmed pinch, movement, casting and crest visibility in the Sanctuary. Other equipment has different costs.
- [Camera](../design/tree-sightlines.md) · `node tests/trees-browser.mjs` measured 0, 12,244 and 24,391 covered pixels at hidden, half and full visibility in two existing draws. The automated checks also cover the ash crown, granite and trees beyond the mage. The profiler now reads the equivalent architectural focus coordinates.
- [Water](../design/puddles.md) · In a controlled Chromium WebGL check, hold lighting fixed, sample a flat 128 × 128 crop every 0.25 seconds for 12 samples, and average absolute channel differences on a scale of 0–255. At the 3.5 cm roadside puddle it fell from 10.719 to 0.020. The river stayed at 16.57 and the waterfall pool at 0.487. Footstep wakes still register. This measures movement under fixed conditions.
- [Patrols](../design/field-combat.md) · A same-level Nightfall Potency Tempest killed 67 of 98 initial elite patrol enemies in one spell before the change, zero after it. [The combat tests](../../tests/elite-combat.test.js) also check ordinary gear. In [Frostvein](../../tests/highlands.test.js) a pair of mages formerly cleared the patrol within four seconds. The pair now takes a hit and clears the encounter in about six seconds, with gold and kill credit for both.
- [Progression](../design/level-100.md) · Test the 85 source thresholds, the 15-step extension, quest preview and hand-in, the end of level 99, the last mastery and a legacy mage left on the bench through a restart. [The vault check](../../tests/vault.test.js) compares the design table with live rules on every test run. [Quest checks](../../tests/quest-experience.test.js) use early, on-level, almost capped and capped mages.

## Reproduce

Run `npm run guide:check`, `npm run check:vault`, `npm run test:bdd`, `npm test` and `npm run build`. Run `node tests/trees-browser.mjs`, `node tests/ascent-browser.mjs`, `node tests/tablet-menus-browser.mjs`, `node tests/landscape-browser.mjs` and `node tests/eirn-browser.mjs`. The latter journeys use temporary saves. Validate the built index against the hosted index after publication.

On the same physical tablet, use the same Low settings. Check the crest while walking and casting, turn under a tree, stand beside still and moving water, then fight a veteran and an elite. Record the level, weapon, spells and time to defeat them. Collect separate solo and online runs. Remaining questions include legibility in motion, late-game pacing and sustained performance on device.

## Local results

The production build passed 965 Node tests, including 154 executable examples in 74 requirements. All four vault checks and the 720-entry source map passed. A separate comparison matched every cumulative reference value through 85 and every new step through 100. In the Czech touch simulation the eight measured tab taps took 10–18 ms to the next frame, with no long tasks in that sample. The rank screens at 99 and 100, the final mastery, Crown entry, phone rotation, desktop and touch landscape journeys and isolated fir passed in Chromium. The [closed test record](../../mobile/play/closed-test-feedback.md) tracks the physical retest.

## Hosted verification · 23 December 2026

[Game commit 5b88288](https://github.com/mirdadusi/velthrain/commit/5b88288de8ef624ca554ead117fead8e73d271e1) is live at [Velthrain](https://relax.inspaired.tech/velthrain/) as web revision `DMWmx3jl`. The host rebuilt the same index and passed 965 game tests and 31 hosting checks. After startup, 22 public files matched the local build byte for byte. The realm reported availability, diagnostics enabled and the existing 200-player limit.

A fresh Czech Chromium touch context used the Android 0.31.0 user agent at 1097 × 659. After service worker reload, the diagnostics preview showed the new revision. Consent started unchecked. Opening and closing the preview sent no report. A temporary legacy solo mage at level 10 entered with 208 of 417 XP. The first entry showed 11,458 of 22,973 and saved the marker. A second entry showed exactly the same figures. No player account or tester save was used.

The hosted update changes the web client and server. An installed Android client fetches the update after closing and reopening online. There was no mobile binary or store submission in this change.
