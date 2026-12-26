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

Quest XP is separate from enemy kill credit. Apply the combat multiplier only to combat. The quest book previews the reward using current progress. The server calculates it again immediately before granting it, including any progress already awarded from the final kill. Both sides use the same chapter and intended level. Display the amount calculated before the grant, because the grant may itself change the character’s level.

## Defending the caravan and gates

In The Ashen Vale, land a hit on any current raider. A living defender within 25 metres of a defeated raider earns the usual kill, XP, gold and personal item roll. One hit qualifies the mage for that kill and later kills in this attack. Previous kills are never paid retroactively. A last hit counts. Remaining idle beside the gate earns nothing. Players see this rule in World Hunts in [English](../../src/i18n/en/world.json) and [Czech](../../src/i18n/cs/world.json).

The last raider also triggers one group payment within 22 metres. The caravan grants up to 65 gold and a Passage scroll, either gate up to 145 gold and a Hunt scroll. XP uses the existing budgets below. The [settlement](../../src/world/vigil.js) changes the attack from active to won before paying the group. The [simulation](../../src/core/sim.js) then awards the last ordinary kill once, using the resulting level. This preserves the order of the two distinct rewards. A winner already at level 100 earns zero XP. At 999,999,995 gold, the group receipt shows five gold and the subsequent kill shows zero. The same purse limit applies to every monster gold receipt. Scroll stacks still stop at nine.

Fallen, absent, dueling and sheltered mages receive no public defense payment. A teammate reviving a defender in place before victory preserves eligibility. Reviving at Sanctuary resets it. Leaving the area for the final kill forfeits that payment. See [field combat](field-combat.md#public-caravan-and-gate-defenses) for the difficulty rule and [checkpoint ownership](../guide/realm-architecture.md#what-survives-a-restart) for reconnect behavior. Private groups keep proximity sharing. The [defense tests](../../tests/defense-credit.test.js) cover the two distances, the finishing hit, an ally rescue, level and gold caps, an overdue return and an idle bystander.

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
