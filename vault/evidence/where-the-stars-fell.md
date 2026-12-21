---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Where the Stars Fell · 0.19.0

## What the checks exercise

| Question | Reproduction and observation |
| --- | --- |
| Can a solo player finish the journey? | The [route test](../../tests/norrveil.test.js) starts with a level 25 mage, walks the routes, fights the guards and both lords, then verifies a single mantle reward and a way home. |
| Can two accounts finish together? | The [socket test](../../tests/norrveil-network.test.js) runs an isolated public realm with compact and ordinary clients. Movement between checkpoints is staged. Both players cast at full-health bosses. A carrier disconnects. The process restarts during a dive and the clients keep the lane, remaining time and participation. |
| What did the architecture review uncover? | The [five projection regressions](../../tests/expedition-stream.test.js) exercise lantern priority in a crowd, travel during a cast, stale actors on the older protocol, world hunt news and spatial sound. The [review](../design/ADR-004-expeditions.md) records ownership, design patterns and remaining risks. |
| Does the rig follow combat? | The [actor checks](../../tests/norrveil-actors.test.js) exercise grip and release timing, dwarf proportions, equipment, creature gaits and reconstructing a dive from a snapshot. |
| Can the UI guide a player? | The [browser tour](../../tests/norrveil-browser.mjs) creates a dwarf, changes appearance, sails, walks to Yrsa, reloads and returns. Restored fixtures test Torven, both doors, all notes, the first relay handoff, summons and reward controls on desktop and phone layouts. |
| Can a contributor trace each behavior? | [DD-015](../requirements/DD-015-norrveil.md), [DD-016](../requirements/DD-016-dwarves.md) and [DD-017](../requirements/DD-017-expeditions.md) add ten executable scenarios. The [project](../projects/dark-dance.md) now has 17 requirements and 38 scenarios. |

## Run again

Use `npm run check:vault` for links and metadata, `npm run test:bdd` for the Markdown scenarios, `npm test` for the full Node suite and `npm run test:browser` for the browser journeys. Use a fresh browser context with a temporary world directory. The [mobile check](../../mobile/checks/cross-platform.mjs) covers browser engines with simulated device layouts. Hardware testing remains separate.

## Visual review

The arrival camera needed a ship cutaway. Check both the landscape and tactical views at the boarding mark. The [harbor](../../previews/norrveil-hushwater.jpg), [organ](../../previews/norrveil-organ.jpg), [lords](../../previews/norrveil-bosses.jpg) and [mages](../../previews/norrveil-mages.jpg) show staged in-engine scenes. The game uses procedural 3D geometry with mapped face color. Hair, faces, armor and animals still show stylization.

## Local processing comparison

The first Norrveil build assembled a profile and appended spawn fields individually. At 64 properties V8 used dictionary storage. A repeatable slowdown in [the CPU benchmark](../../tests/replica-profile.mjs) led to composing the full live record on admission in [join](../../src/core/sim.js). Revive and world restart retain the existing player reference.

The final comparison used Node 26.15.1 on one development machine. Each run warmed up for 20 rounds and measured 60 rounds of two 50 ms simulation ticks plus projection and serialization for 1,000 synthetic mages at twelve Vale waystones. The order was 0.18, 0.19, 0.19, 0.18, 0.18, 0.19. Times are milliseconds per round.

| Build | Three run means | Median mean | Median of run p95 values |
| --- | --- | --- | --- |
| 0.18.0 · dd97407 | 18.89, 23.26, 18.18 | 18.89 | 25.50 |
| 0.19.0 | 16.30, 18.92, 17.11 | 17.11 | 21.85 |

The spread between runs matters. The workload excludes sockets, TLS, persistence, real clients and a crowd fighting Hadrun. Encoded volume stayed close to 188 megabits per second before network overhead. These timings do not establish capacity on inspaired.tech.

## Operations

Public admission stays at **200 simultaneous players**. This milestone verifies correctness at crowd thresholds. The previous [host capacity measurements](drowned-horizon.md) still govern admission. Existing mobile wrappers load the updated web game. No store release or physical device certification is implied.
