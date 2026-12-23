---
type: decision
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Quest experience on the level 100 curve

[DD-012](../requirements/DD-012-ascent.md) changes the length of each level. A quest that once filled a quarter of its intended level should still fill about a quarter there. The intended level describes the challenge. Friends can still complete the quest together at different levels.

## Converting an existing reward

1. Divide the original budget by the old cost of the intended level.
2. Multiply by [the new cost at that level](level-100.md) and round once to the nearest point.
3. Use [questXP](../../src/core/ascent.js) to limit the result to one full bar at the **recipient’s** current level and the XP remaining to level 100.

The Bell Rope originally paid 260 points against a level 16 cost of 921. The new cost is 94,421, so the chapter pays 26,655 XP at level 16. A visiting level 1 mage receives at most 68 XP. A level 99 mage seven points from the cap receives seven. At level 100 the book and receipt omit XP. The player still earns gold and any quest item or permanent benefit.

Quest XP is separate from enemy kill credit. Apply the combat multiplier only to combat. The quest book previews the reward using current progress. The server calculates it again immediately before granting it, including any progress from the final kill. Both sides use the same chapter and intended level. Display the amount calculated before the grant, because the grant may itself change the character’s level.

## Original budgets and intended levels

Read each row from left to right. The final column shows the amount paid to a character at each intended level, with room to gain a full bar. Use the authored encounter levels even when a later world cycle strengthens the enemies.

| Quest or activity | Intended levels | Original budgets | XP at those levels |
| --- | --- | --- | --- |
| [City stories](../../src/world/stories.js) · Elian, Soren, Calder, Iona, Linnet, Bram | 1 / 1 / 3 / 7 / 4 / 8 | 30 / 36 / 42 / 100 / 68 / 116 | 38 / 45 / 331 / 3,307 / 905 / 4,669 |
| [Neris](../../src/core/pilgrimage.js) · spring, mirrors, bell | 5 / 6 / 7 | 35 / 110 / 220 | 681 / 2,873 / 7,276 |
| [Thane](../../src/core/pilgrimage.js) · spring, anvils, forge | 14 / 15 / 16 | 42 / 240 / 460 | 3,622 / 22,639 / 47,159 |
| [Vaults](../../src/expeditions/vaults/vaults.js) · Castle Veyr, Sunspire Keep, cathedral | 8 / 13 / 5 | 336 / 546 / 210 | 11,955 / 42,745 / 3,154 |
| [Hollow Road chests](../../src/core/sim.js) | 3 | 60 | 474 |
| [World events](../../src/world/vigil.js) · caravan, Rookhaven, Alderwick | 4 / 8 / 11 | 90 / 215 / 215 | 1,197 / 8,654 / 13,482 |
| [Eirn](../../src/expeditions/eirn/eirn.js) · rope, log, ring | 16 / 18 / 20 | 260 / 210 / 450 | 26,655 / 25,044 / 61,412 |
| [Orsava](../../src/expeditions/orsava/orsava.js) · compass, Kiln, ember | 19 / 21 / 23 | 330 / 420 / 610 | 42,175 / 61,009 / 99,557 |
| [Norrveil](../../src/expeditions/norrveil/norrveil.js) · star, Abbey, mantle | 21 / 23 / 25 | 360 / 480 / 700 | 52,294 / 78,340 / 127,157 |

The two starting stories together take a new mage to level 2 with 15 XP left over. Cross-city errands use levels 3 and 4. Hollowpine patrols near the waystone are level 7 and Embervault’s wing keepers are level 8. The elder stories follow each cavern’s three defender levels. Castle Veyr and the cathedral both hit the one-bar limit at their recommended level.

## Verification

Run `node --test tests/quest-experience.test.js tests/stories.test.js tests/pilgrimage.test.js tests/age.test.js tests/journey-locale.test.js`. The [reward checks](../../tests/quest-experience.test.js) compare journal text with actual XP events, gold and receipts at normal, low and capped levels. They also cover recipients with different amounts of room for XP in a single rescue.
