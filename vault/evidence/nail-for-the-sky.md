---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# A Nail for the Sky · checks and limits

Use [the player guide](../design/othrys.md), [engineering notes](../guide/othrys.md) and [the acceptance steps](../../tests/othrys-steps.js) together. The runnable specifications cover [the route](../requirements/DD-045-othrys.md), [puzzles](../requirements/DD-046-scale.md), [cooperation](../requirements/DD-047-axle.md) and [returning cast](../requirements/DD-048-gaze.md).

## Reproduce

```sh
df -h .
npm run clean:preview
npm run guide:check
npm run check:vault
npm run test:bdd
node --test --test-concurrency=1 tests/othrys*.test.js
npm run build
node tests/othrys-browser.mjs
```

For WebKit set `WEBKIT_BIN` to an installed Playwright WebKit launcher and run the last command again. Use separate runs for `npm test` and `npm run test:browser` on a machine with limited memory. During a development run the local servers use isolated temporary save directories.

## Coverage

| Check | Evidence |
| --- | --- |
| Journey | [Simulation](../../tests/othrys.test.js) walks a level 61 mage through the full 1,440 m route and defeats both wardens from full health. It returns through Mireth and Avara to Halion without earlier chapter credit. A new visitor reaches the crater via the gallery during starfall. |
| Co-op | The [network test](../../tests/othrys-network.test.js) uses two real WebSocket connections with separate level 92 accounts. They take the train, share both fights, resume at Kharon’s third lock after a restart and reject stale input. The fixture moves the players between stops. The simulation also tests a pair at the recommended levels. |
| Durability | Six temporary saves from revision `7838edc` cover human, elf and dwarf men and women at level 55 across six Mireth locations. Load, save and reload retain gear, currency, appearance, talents, runes, location, chapter and lamps. The Othrys stage and weighing tray begin empty. |
| Starfall | [Terrain](../../tests/othrys-terrain.test.js) and simulation checks cover gallery collision, elevation seams, warning geometry and one impact per marked location, including a reload. |
| Controls | The [browser journey](../../tests/othrys-browser.mjs) uses staged checkpoints, desktop and touch. It exercises both puzzles, both dungeons, the scale across a reload, the return chart and the timed solo controls. The tracing test measures the diagram size as well as the panel width. |
| Faces | [Eyes](../../tests/othrys-cast.test.js) and [gaze](../../tests/othrys-gaze.test.js) exercise the lid margin, rig binding, movement limit and release at profile. Review the [cast](../../previews/othrys-cast.jpg), [equipment](../../previews/othrys-armor.jpg) and [wardens](../../previews/othrys-combat.jpg) at conversation distance. |
| Motion | [The motion study](../../previews/othrys-motion.mp4) uses staged lighting and poses. Joint tests sample blade contact and heel planting at 30, 60 and 120 Hz, including a late arrival. [The landscape film](../../previews/othrys-journey.mp4) uses staged positions and world time. |

Tests measure geometry, timing and state transitions. Facial appeal and perceived realism still require a human review. Device emulation cannot certify physical Android or iOS hardware. These checks cover gameplay with a pair and do not establish greater server capacity.
