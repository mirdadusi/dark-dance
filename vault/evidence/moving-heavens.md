---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# The Moving Heavens · 0.24.0

[World proposal](../design/moving-heavens.md) · [Light and motion](../design/moving-sky.md) · [Vaultbench project](../projects/dark-dance.md)

## Playable boundary

Avara, Mireth and Othrys are interactive charts in the Vale Atlas. Each planned dungeon has a local rehearsal. Solo covers all inputs, Duo simulates the other operator and leaves the strike to the player. There is no new live party room, ferry, loot, XP, account field, hero or monster type. The open crossings still end at Lethra. The public capacity setting remains 200 players.

## Acceptance checks

| Question | Repeatable check | Evidence |
| --- | --- | --- |
| What follows Halion? | [DD-033](../requirements/DD-033-new-horizons.md) and [plan tests](../../tests/new-horizons.test.js) | Three charts, six cities, six dungeons and twelve quest stops. Pins and prose agree. No travel action. |
| Can both sides practise a handoff? | [DD-034](../requirements/DD-034-sky-trials.md) and [browser test](../../tests/heavens-browser.mjs) | All six scores in desktop solo and touch duo. Check deadlines, restart, the return bookmark and the unchanged saved mage. |
| Does direct light follow what the player sees? | [DD-035](../requirements/DD-035-moving-sky.md), [lighting](../../tests/heavens-light.test.js) and [GPU comparison](../../tests/sky-light-browser.mjs) | Clouds and totality shade the source. The direct light follows the same arc across region boundaries. |
| Can we reuse the same enemies? | [DD-036](../requirements/DD-036-returning-guard.md), [motion tests](../../tests/heavens-cast.test.js) and [score tests](../../tests/new-horizons.test.js) | Six existing rigs, 16-bit indices, bounded vertex counts, support foot and paw contact through impact. Inara keeps her separate Crucible routine. |

## Development record

The first run with the new specifications found seven missing step definitions. The [step implementations](../../tests/heavens-steps.js) use real chart markup, cue clocks, the sky sampler and skinned geometry. Rebuild the [source inventory](../guide/source-map.md) after changing any source or test. The browser suite uses disposable data folders.

The [chart capture](../../previews/heavens-avara.jpg) shows the first dungeon. The [sky film](../../previews/heavens-sky.mp4) accelerates the game clock at chosen camera positions. The [motion study](../../previews/heavens-motion.mp4) isolates the game rigs under studio lights. Both clips are 1280 × 720 at 30 frames per second. The sky is procedural with layered cloud density and an approximate water reflection. The cast still has visible sculpted hair and eyelids.

## Inspection and compatibility

Vaultbench in VS Code listed 75 project documents and all 36 requirements. The new design opened from the project dashboard. All 78 behavior examples passed. The import review found 297 runtime files, no cycles and no unreachable entries. The source inventory covers 479 entries.

Six temporary version 0.23.0 saves created from commit `12865fe` covered both appearances in the human, dark elf and dwarf lineages, in the Vale, Stillglass, the Vault of Parallax, Halion and the Crown of Night. Loading them under both versions produced identical serialized worlds and profiles. The 0.24.0 simulation also advanced, saved and reloaded each world.

A longer clock test reproduced a precision problem. After 30 days of simulated uptime, 18 out of 128 samples exceeded 0.03 coverage error. After wrapping each individual texture translation, the WebGL test passed in Chrome and WebKit across 412 rays through one year with a maximum absolute error of 0.0026. In a fixed view the sampled disc brightness fell from 1.000 to 0.213 under cloud and returned to 1.000.

## Recheck locally

Run `npm run guide:check`, `npm run check:vault`, `npm run test:bdd` and `npm test`. Run `npm run test:browser` with local Chrome available. To inspect the two new suites on their own, build once with `npm run build` and run `node tests/heavens-browser.mjs` and `node tests/sky-light-browser.mjs`. Set `WEBKIT_BIN` to an installed Playwright WebKit launcher to repeat the chart tour in that engine.

Browser touch emulation is separate from physical iOS and Android validation. No new native binary is needed to exercise the web rendering changes. This milestone does not add a production load test.
