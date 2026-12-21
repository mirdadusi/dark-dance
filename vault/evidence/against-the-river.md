---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Against the River · 0.21.0

Open the [project](../projects/dark-dance.md) in Vaultbench. The four Selka stories add nine executable examples for a total of 54 examples across 24 requirements. The [design](../design/selka.md) records the route, opening times, shared water clock and reward conditions.

| Check | How to reproduce and what to inspect |
| --- | --- |
| Specification | Run `npm run check:vault` and `npm run test:bdd`. The [steps](../../tests/selka-steps.js) exercise actual travel, movement speeds, water, both wards, controls and poses. |
| Full solo route | Run `node --test tests/selka.test.js`. An equipped level-29 mage follows the road, fights two full-health bosses, restores the lift and returns. Check both late clicks and the one-attempt relief after an unanswered east cue. |
| Shared realm | Run `node --test tests/selka-network.test.js`. Two independent WebSocket clients on a temporary local server share the actual cues, reconnect at the drain, defeat both bosses and retain their quest stages. Check [room visibility](../../src/server/region-stream.js) in the packed and legacy frame tests. |
| Terrain and recovery | Run `node --test tests/selka-art.test.js tests/selka-resume.test.js`. Exercise both flanks of the Highweir tower and the empty-room sentry timer. Verify that returning to a pack does not spawn it directly on the player. |
| Performance and camera | Run `node --test tests/expression.test.js tests/river-motion.test.js tests/sky.test.js tests/camera.test.js`. Inspect the speech pauses and gaze, swing foot, Hadrun’s dive, eye height, aim and compass. |
| Browser | Run `npm run build` then `node tests/sky-browser.mjs` and `node tests/selka-browser.mjs`. Start an ordinary solo save, sail to Eirn, walk to the cutter, open the journal, reload and return with the key. Start with a Vessa rehearsal to reuse the preview canvas in the journal. In landscape the face must fit the portrait and the quest button must be visible without scrolling. Restored checkpoints isolate the lift, charts, dungeon doors and both timed openings. The sky tour emulates touch and a controller in Chromium. The Selka tour accepts `WEBKIT_BIN` for Playwright WebKit. |

**Verification record.** The 490 game tests, including 54 behavior scenarios, passed with no skips. All 29 Chromium browser journeys and the 31 Relax Zone and integration checks passed. The cross-platform test used separate WebKit and Chromium clients on a temporary realm, exchanged chat and restored one account on the other engine. During an earlier run with three concurrent browser suites, 12 wall-clock checks timed out. Running the hosting suite on its own passed under the same deadlines. Run the server suite separately from rendering workloads when reproducing these checks.

Inspect [Reedcross](../../previews/selka-reedcross.jpg), [the eclipse](../../previews/selka-sky.jpg), [the flood](../../previews/selka-water.jpg), [the mill](../../previews/selka-mill.jpg), [Highweir](../../previews/selka-highweir.jpg) and [the vault](../../previews/selka-vault.jpg) at full size. The captures use staged cameras and in-engine geometry. No new character designs or external assets were added. Speech animation follows a procedural rhythm.

Browser emulation cannot measure heat, battery drain or touch feel on physical phones. The two-client fight checks establish correctness at party size. Public admission stays at **200** pending a new [host trial](../capacity.md).
