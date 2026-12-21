---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# An Hour Without Stars · 0.23.0

[Play Lethra](../design/lethra.md) · [Meridian exercise](../guide/lethra.md) · [Project](../projects/dark-dance.md)

## Scope and reproducible checks

| Question | Check | What to look for |
| --- | --- | --- |
| Can a mage reach all four stops? | [DD-029](../requirements/DD-029-lethra.md) and [solo simulation](../../tests/lethra.test.js) | Depart from Skallvik, walk the 1,340 m road with a level 43 mage, clear two full-health bosses and return. Check save coordinates at both ends. |
| Can a late arrival solve the instruments? | [DD-030](../requirements/DD-030-eclipse.md) and [Lethra steps](../../tests/lethra-steps.js) | Test the eclipse at 140 and 180 seconds, a wrong hour, a daylight bearing, repeated confirmation and an off-site turn. |
| Does the second operator matter? | [DD-031](../requirements/DD-031-totality.md) and [network test](../../tests/lethra-network.test.js) | Two WebSocket clients operate both rooms. Restart a temporary server while Azra waits for the west shutter. Reject the wrong operator and stale cue. Check personal credit, travel and room state after return. |
| Does practice teach both exchanges? | [Atlas test](../../tests/shore-light.test.js) and [browser rehearsal](../../tests/shores-browser.mjs) | The scripted partner answers both west cues. The player delivers the strike. Practice leaves the world unchanged. |
| Is the existing cast preserved? | [DD-032](../requirements/DD-032-lunar-cast.md) and [model tests](../../tests/lethra-cast.test.js) | Check identity, equipment, skeletal motion and 16-bit mesh limits. Inspect the [actual meshes](../../previews/lethra-combat.jpg) under studio lights. |
| Can a mage see and reach the controls? | [Scene tests](../../tests/lethra-art.test.js) and [browser journey](../../tests/lethra-browser.mjs) | Check the split stair, tactical ceiling, safe side and boss bar. Rehearse, sail, read the journal, reload, solve both instruments and reach each strike window. |

## Run from the repository root

```sh
npm run guide:check
npm run check:vault
npm run test:bdd
npm test
npm run guide:lab
df -h .
npm run build
node tests/lethra-browser.mjs
```

For WebKit set `WEBKIT_BIN` to an installed Playwright WebKit launcher and run the last command again. Use `npm run test:browser` for the whole browser regression suite. The [browser harness](../../tests/expedition-browser.mjs) uses a separate data directory and removes it when finished. Keep the CPU-intensive socket suite separate from the browser sweep when inspecting deadlines.

## Migration and inspection

The VS Code Vaultbench dashboard showed 68 project documents, including all 32 requirements. The four additions are DD-029 through DD-032. All 71 executable examples passed. The [source inventory](../guide/source-map.md) covers 465 entries with 289 runtime files. There were no unreachable source files or JavaScript import cycles.

Three temporary saves produced by 0.22.0 at commit `43baf1f` loaded and saved again under 0.23.0. Checks covered the Vale, an active Selka Mill encounter and the Skallvik departure. The migration preserved appearance, level, HP, currency, inventory, positions and quest progress. The resumed Mill accepted its next cue and the skiff arrived at X = 6200.

Two additional simulated pairs at levels 39 and 43 cleared the corresponding bosses using ordinary gear, a 650 ms response per mechanism and consecutive damage windows. The [network fixture](../../tests/lethra-network.test.js) uses level 81 mages to keep real-time socket deadlines independent of that balance test. A missed answer, a stale input, contribution by support players and a spectator without credit have separate assertions.

## Regression results

All 556 Node tests passed with no skips in a sequential run on Node 26.15.1. All 31 browser scripts listed in [package.json](../../package.json) passed in groups during this milestone. The [3D learning lab](../../tools/learning-lab.html) also passed stepping, orbit, storm impact, shelter and phone layout checks.

Lethra was also exercised on WebKit at desktop and phone sizes with a landscape rotation. The first review exposed a Crown roof ring across the boss and a health bar across the face in short viewports. The [hall test](../../tests/lethra-art.test.js) covers overhead geometry and the [browser test](../../tests/lethra-browser.mjs) measures the bar against the viewport. The [motion study](../../previews/lethra-motion.mp4) was decoded and inspected at multiple points in both shots. It runs for 11 seconds at 1280 × 720, with no audio.

## Limits of this evidence

The solo simulation walks the route. The network fixture supplies equipment and stages positions between stops so both clients can reach the same cue reproducibly. Browser checks travel from the Vale and use saved chapter checkpoints for later stations. Model close-ups use posed game rigs and controlled light. Scenery captures hide the interface. Lake reflections are a shader approximation. No new external artwork or motion pack is required.

The live admission limit remains 200. This milestone does not benchmark capacity or publish a new native store package. Browser emulation cannot measure thermal throttling or performance on a physical phone.
