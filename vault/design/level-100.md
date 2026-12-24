---
type: decision
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Path of the Mage · Levels 1–100

## Pace and reference

The [High Five table posted by Mantosh](https://community.lineage2toggle.com/index.php?/topic/214-lineage-2-high-five-experience-table/) gives cumulative XP at levels 1 through 85. We use its numerical thresholds. Velthrain sets its own combat, rewards and final fifteen steps. Each step into levels 86–100 costs the previous step times 1.20 rounded to the nearest whole point. This keeps the cost increasing while avoiding a repeat of the large jumps around level 80. The 4× rate applies to combat payouts. It leaves the thresholds unchanged.

## The curve

To find the price of leaving a level, subtract its total from the next row of the complete schedule in [ascent.js](../../src/core/ascent.js). The table below samples that schedule. **Character → Rank** shows the exact bar and remaining XP. The compact HUD switches to a percentage once the cost has six digits. It rounds down so the bar cannot read 100% a point early.

| Level | Total XP | Next step | Same-level rank 0 kill | Ascended Crown clear | Clears per empty bar |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 0 | 68 | 35 | — | — |
| 2 | 68 | 295 | 119 | — | — |
| 8 | 19,423 | 11,955 | 1,977 | — | — |
| 10 | 48,229 | 22,973 | 2,988 | — | — |
| 16 | 331,867 | 94,421 | 6,940 | — | — |
| 20 | 835,862 | 187,922 | 10,285 | — | — |
| 25 | 2,118,876 | 378,201 | 15,220 | 110,465 | 4 |
| 40 | 15,422,929 | 1,714,158 | 33,835 | 220,663 | 8 |
| 50 | 40,154,162 | 5,370,971 | 71,418 | 446,363 | 13 |
| 75 | 804,225,364 | 127,050,464 | 734,773 | 4,308,856 | 30 |
| 80 | 3,075,966,164 | 1,219,385,785 | 6,096,395 | 35,444,160 | 35 |
| 85 | 13,180,481,103 | 3,534,134,568 | 15,364,232 | 88,639,797 | 40 |
| 86 | 16,714,615,671 | 4,240,961,482 | 17,941,131 | 103,356,513 | 42 |
| 90 | 39,480,096,906 | 8,794,057,729 | 33,427,413 | 191,511,221 | 46 |
| 99 | 222,386,839,685 | 45,375,406,285 | 137,168,227 | 777,286,620 | 59 |
| 100 | 267,762,245,970 | — | — | — | — |

At level 1 two ordinary kills still unlock Tempest. The first voyage to Eirn is aimed at levels 16–20. Rank 0 is a comparison baseline. In a fresh world most higher-level road encounters are veterans or elites. [Field combat](field-combat.md) describes their health and behavior. Public patrols currently reach level 20. Higher ranks rely on expeditions and the repeatable Crown. These counts describe reward rates, not time spent fighting or player skill.

## Paying rewards

- The old step budget at level L is `54 + 24(L − 1) + 3 max(0, L − 3)² + floor(max(0, L − 25)³ / 24)`. It remains useful for converting saved progress and pricing content authored in older units.
- Use the lower of mage and enemy level for the conversion, up to 99. Regular base points are 6 plus enemy level. Rank adds 0%, 10% or 24%. Starting at a three-level advantage, reduce the multiplier by 12 percentage points per extra level down to 18%. Wardens give 50 plus enemy level and cave guardians give 65 plus four times enemy level, both free of the level-gap penalty.
- Multiply the resulting base by 4 and the ratio of the new cost to the old budget. Divide by `1 + (L − 1) / 50`, then round once. That final divisor makes each bar require more encounters as the mage grows. It also avoids millions of kills when thresholds enter the billions. A mage returning to a starter camp cannot turn level-one kills into endgame payouts.
- [Quest rewards](quest-experience.md) and chapter budgets are separate. A chest on the Hollow Road uses 60 old points at level 3. Far Shores chapter grants use 2%, 5%, 3% and 8% of their reference costs. A single quest grants at most one current bar, capped to remaining capacity.
- Normal rifts grant 31, 3,307 and 22,425 XP on first victory. Repeat wins give a quarter rounded down. No wave grants separate kill XP.
- Carry excess XP into subsequent levels until 100. Limit the last payout to remaining XP and zero the final bar. Store whole safe integers, including in checkpoints and private network patches. A signed or unsigned 32-bit conversion loses progress.

## Choices and saves

The room saves a valid talent or mastery selection before sending the new stats, even when the selection has no animation or message. If storage fails, keep the same selection and retry the save. See [online progress](progress-commit.md) and the [abrupt restart tests](../../tests/progress-crash.test.js). Level gates, point budgets, the XP curve and local solo storage are unchanged in 0.33.3.

One talent point per level after the first gives 99 points in all. Each of the three paths permits eight ranks through level 25. At 26, 28 and each subsequent even level the ceiling rises by one, reaching 46 per path. A mage can still specialize at 100. At 4, 8, 12, 16, 20, 25, 30 and every ten levels thereafter, choose one of two permanent mastery gifts.

Solo saves, private parties and public slots all pass through the same restoration path. Each persisted mage without an `xpCurve` marker keeps their level and gets `floor(old bank × new step / old step)`, after validation. For example, 208 of 417 at level 10 becomes 11,458 of 22,973. A slot on the bench migrates when first selected. New saves and exports write marker 1 per mage, so subsequent loads retain that exact number. Existing masteries stay at their original indices. New choices default to unclaimed and future choices stay locked. The server validates talent budgets, mastery level and ownership. The private hero message carries all choices. Other players see only the level and visible equipment.

## Ascended Crown of Winter

Seal the normal Crown of Winter in Frostvein Pass. At level 25 or higher, **Character → Rank → Crown of Winter** leads to the rift guide. At the seal, **Open rift** still starts the ordinary encounter. Choose **Ascend** for a replay with enemies at the opener’s level, plus any journey bonus. The boss gains 145 health and the ice hazards gain 3 damage per level above 14 before journey modifiers.

The first two waves use the [pack health minimum](field-combat.md#groups-waves-and-bosses). The second wave staggers the first attacks of veterans and elites. A regular enemy’s strike multiplier is 0.5 in both Briar Maw and Crown of Winter. Between waves, living participants inside the ring who have contributed to this run recover their full health and mana. This also applies to Lantern Scar on later journeys. The original level 1 Lantern Scar keeps its existing recovery rules. The refill gives no extra XP and cannot revive fallen players.

The server snapshots the opener’s level for all three waves and any checkpoint. Allies must be at least level 25 and within ten levels below the opener or higher. Lower-level visitors are excluded from targeting and damage. Contribute at least one hit, stay inside and survive the final blow. Each contributor receives the combat conversion above on a base of `100 + 5 × min(opener level, own level)` at the lower level. At level 25 it takes four on-level clears to cross an empty bar. At 99 it takes 59. The 60-second cooldown still applies.

## Verification

Run `node --test tests/ascent.test.js tests/pilgrimage.test.js tests/rifts.test.js tests/rooms.test.js` and `node tests/ascent-browser.mjs --dev`. The [progression tests](../../tests/ascent.test.js) exercise old saves, the last real kill, server-side budgets, locked choices and full fights at 25, 55 and 99. The [browser checks](../../tests/ascent-browser.mjs) cover the final talent and mastery controls, the guide and the optional replay in desktop and touch layouts.

[Curve and masteries](../../src/core/ascent.js) · [Simulation](../../src/core/sim.js) · [Rifts](../../src/expeditions/rifts/rifts.js) · [Rank view](../../src/client/echoes.js)
