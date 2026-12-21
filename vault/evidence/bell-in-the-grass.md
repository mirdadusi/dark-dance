---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# A Bell in the Grass · 0.25.0

[World and quest guide](../design/avara.md) · [Trace the flight](../guide/avara.md) · [Vaultbench project](../projects/dark-dance.md)

## Results

Vaultbench 0.5.1 opened **Dark Dance · Project** in a clean VS Code extension test window. Its rendered project page included all 40 requirement paths, the Avara decision, the flight walkthrough and this evidence note. The behaviour runner passed all 86 examples. The generated source guide checked 505 entries. The dependency audit reached all 317 runtime files without an import cycle.

All 620 Node tests passed with one worker. The Chrome and WebKit Avara runs passed on desktop and emulated touch screens. The learning lab passed single stepping, orbit, storm impact, safe path and phone layout. The sky comparison sampled 412 rays after the distant shading correction. Maximum CPU to GPU cloud error was 0.0026.

## Repeatable checks

The [eight new examples](../../tests/avara-steps.js) belong to DD-037 through DD-040. They began as unmatched steps in the behaviour runner. They now exercise the route, wind boundary, puzzle state, duet rule, solo sequence, returning cast and central road. Some examples begin at a named checkpoint. The tests below cover travel and combat between checkpoints.

| Question | Test | Scope |
| --- | --- | --- |
| Can a visitor arrive without an earlier quest? | [Simulation](../../tests/avara.test.js) | A level-one mage walks from Skallvik to Tarnholt using both ferries and the route guide. Combat levels are recommendations. |
| Can one mage finish the story? | [Solo](../../tests/avara.test.js) | A level 49 mage walks the road, fights guards and both full-health bosses, saves and reloads, registers the tracing and takes the sail car home. Additional tests use two mages at encounter level. |
| Can friends play across a restart? | [Two local sockets](../../tests/avara-network.test.js) | Two level 81 mages use temporary accounts, travel together and share both encounters. Between chapters the harness repositions them through saved accounts. The test restarts the server during the last handoff, rejects a stale answer and verifies both registrations. |
| Does the art match the rules? | [Terrain](../../tests/avara-terrain.test.js) and [actors](../../tests/avara-cast.test.js) | Compare movement, tile boundaries, camera footprints, boarding, gear fit, strike timing and warning regions against the shared functions. |
| Can a player operate the controls? | [Browser journey](../../tests/avara-browser.mjs) | Starts with the Atlas and uses saved positions for long transfers. Walks to the ferry and city puzzles, enters both dungeons, rides the gust and opens both strike windows. Desktop, portrait and landscape touch layouts. |

```sh
npm run guide:check
npm run check:vault
npm run test:bdd
node --test --test-concurrency=1 tests/avara*.test.js
npm test
df -h .
npm run build
node tests/avara-browser.mjs
```

Set `WEBKIT_BIN` to a local Playwright WebKit launcher to repeat the journey in WebKit. Run `npm run test:browser` for the whole browser regression suite. Run the node tests separately from multiple browser workers to avoid competing for the same CPU.

## Compatibility and scope

Six 0.24.0 saves created from revision `517ab00` were loaded and saved again. They covered both appearances for humans, dark elves and dwarfs in the Vale, Lethra and its two dungeons. After checking that the new Avara fields started empty, the remaining world and profile values compared equal to the old loader’s results.

[The 15-second crossing](../../previews/avara-journey.mp4) uses staged game cameras and the world renderer. [The 12-second combat study](../../previews/avara-motion.mp4) uses the existing models, animation code and studio lighting. Hair and faces still have a sculpted appearance up close. Erosion is a fixed height field. Mobile layouts are browser emulations. This release adds no character, external art, native build or change to the 200-player limit. The multiplayer tests exercise local rooms and do not establish production capacity.
