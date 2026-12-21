---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# The Orchard Below · verification and limits

Read [the design](../design/mireth.md) and [implementation walkthrough](../guide/mireth.md). The acceptance examples live under [DD-041](../requirements/DD-041-mireth.md), [DD-042](../requirements/DD-042-orchard.md), [DD-043](../requirements/DD-043-reflections.md) and [DD-044](../requirements/DD-044-silver.md).

## Reproduce the checks

Use the repository root and the existing dependencies. Keep generated worlds in temporary directories.

```sh
df -h .
npm run clean:preview
npm run guide:check
npm run check:vault
npm run test:bdd
node --test --test-concurrency=1 tests/mireth*.test.js tests/housekeeping.test.js
npm run build
node tests/mireth-browser.mjs
```

For the WebKit pass, set `WEBKIT_BIN` to the installed Playwright WebKit launcher and run the final command again. Run `npm test` and `npm run test:browser` separately to keep the timed browser runs and network tests from competing for CPU. Run `npm run guide:lab` with local development servers stopped.

## What was checked

| Question | Evidence and limits |
| --- | --- |
| Can one mage finish? | [Simulation](../../tests/mireth.test.js) walks the 1,300 m route with a level 55 mage, defeats both bosses from full health and uses the ferry. A new visitor can reach the stops. Paired simulation at levels 51 and 55 exercises the timing windows. |
| Can two accounts finish together? | [Two WebSockets](../../tests/mireth-network.test.js) use separate accounts on a temporary server. Two level 92 mages fight both bosses. The fixture moves the pair between locations. It checks stale answers and recovery after a restart during the Nursery. This measures encounter correctness for a pair. It does not measure realm capacity. |
| Do previous saves work? | Six temporary saves from revision `81acd75` covered both appearances in all three lineages at level 49 and six Avara locations. Load, save and reload preserved appearance, location, level, currency, runes, equipment, talents and Avara progress. The two lamps and Mireth chapters started at zero. |
| Can players reach the controls? | [Browser journey](../../tests/mireth-browser.mjs) uses desktop and touch contexts with staged checkpoints. Checks include the crossing, two lamps, a reload, both dungeons, the railway, the return and timed inputs. The browser checks complement the uninterrupted simulation. No physical phone or store build was tested here. |
| Do water and land agree? | [Routes](../../tests/mireth-routes.test.js) and [terrain](../../tests/mireth-terrain.test.js) check both banks, tower clearance, panel areas, shelter shapes, underwater streets, finite mesh bounds and the recorded trail. |
| Do the characters read clearly? | [Rig checks](../../tests/mireth-cast.test.js) exercise both elf materials, armor moisture, combat cues and recovery. The [journey](../../previews/mireth-journey.mp4) and [motion study](../../previews/mireth-motion.mp4) use staged cameras and existing art. Perceived realism and facial appeal need visual review. |
| What can a build remove? | [Storage checks](../../tests/housekeeping.test.js) stage recent and expired jobs, links and mixed directories. Keep the active Vite cache. [Account safety](../../tests/mobile-safety-browser.mjs) checks the deletion page without loading graphics scripts. |

The reward table, escape routes and solo timing are in [the player guide](../design/mireth.md). Othrys remains a rehearsal and chart. No new access to a paid service, character slot or account type is required.
