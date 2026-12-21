---
type: decision
project: '[[vault/projects/dark-dance]]'
area: Combat
status: active
---

# Path of the Mage · Levels 1–100

## Goals

Reaching Tempest should still take two ordinary kills at the first camp. The first voyage to Eirn is aimed at levels 16–20. Later levels should demand progressively more experience and have a repeatable source of challenging fights in the public realm.

The game uses an original **4× combat rate** on its own base XP schedule, inspired by mid-rate RPG servers. This does not multiply the previous release’s payouts by four. A level 1 Hollow previously gave 27 XP and now gives 28. Story, exploration and ordinary rift rewards keep their authored values.

## The curve

For current level `L` from 1 to 99, the next level costs

```text
54 + 24(L − 1) + 3 max(0, L − 3)² + floor(max(0, L − 25)³ / 24)
```

The linear term adds at least 24 XP to every new requirement. The other terms never decrease. The cubic term phases in beyond the former cap, lengthening the last stretch without a sudden jump. Reaching level 100 costs **1,341,207 XP** in total. The HUD shows the amount banked in the current level. **Character → Rank** shows XP remaining to the next level and mastery.

| Level | XP earned to reach it | Next level cost | Example same-level kill | Ascended Crown clear |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 0 | 54 | 28 | — |
| 8 | 972 | 297 | 69 | — |
| 16 | 5,280 | 921 | 109 | — |
| 20 | 9,618 | 1,377 | 129 | — |
| 25 | 17,853 | 2,082 | 154 | 900 |
| 40 | 68,963 | 5,237 | 228 | 1,200 |
| 50 | 135,143 | 8,508 | 278 | 1,400 |
| 75 | 496,834 | 22,590 | 402 | 1,900 |
| 90 | 926,224 | 36,339 | 476 | 2,200 |
| 99 | 1,294,269 | 46,938 | 521 | 2,380 |
| 100 | 1,341,207 | — | — | — |

The kill column assumes an ordinary enemy with the rank assigned at spawn. These are comparison values. The Vale has a fixed range of levels on a fresh world. Solo and private parties can raise enemy levels through additional journeys. Rift waves pay only on victory.

- Regular enemy base XP is 6 plus enemy level. Multiply by 4 and apply the rank bonus of 0%, 10% or 24%. Starting at a three-level advantage, reduce the multiplier by 12 percentage points per extra level down to 18%. Round once at the end.
- Boss base XP is 50 plus enemy level. Cave guardian base XP is 65 plus four times enemy level. Apply the 4× rate without the penalty.
- Excess XP carries into subsequent levels until 100. The final reward stops at the remaining XP to cap. Level 100 has zero residual XP.

## Choices and saves

One talent point per level after the first gives 99 points in all. Each of the three paths permits eight ranks through level 25. At 26, 28 and each subsequent even level the ceiling rises by one, reaching 46 per path. A mage can still specialize at 100. At 4, 8, 12, 16, 20, 25, 30 and every ten levels thereafter, choose one of two permanent mastery gifts.

Existing level costs through 25, banked XP and the original six mastery indices are unchanged. Older solo saves, party records and public profiles pass through the same restoration path. New choices default to unclaimed and future choices stay locked. The server validates talent budgets, mastery level and ownership. The private hero message carries all choices. Other players see only the level and visible equipment.

## Ascended Crown of Winter

Seal the normal Crown of Winter in Frostvein Pass. At level 25 or higher, **Character → Rank → Crown of Winter** leads to the rift guide. At the seal, **Open rift** still starts the ordinary encounter. Choose **Ascend** for a replay with enemies at the opener’s level, plus any journey bonus. The boss gains 145 health and the ice hazards gain 3 damage per level above 14 before journey modifiers.

The server snapshots the opener’s level for all three waves and any checkpoint. Allies must be at least level 25 and within ten levels below the opener or higher. Lower-level visitors are excluded from targeting and damage. Contribute at least one hit, stay inside and survive the final blow. Each contributor earns `4 × (100 + 5 × min(opener level, own level))` XP. At level 25 it takes three on-level clears to cross an empty XP bar. At 99 it takes twenty. The 60-second cooldown still applies.

## Verification

Run `node --test tests/ascent.test.js tests/pilgrimage.test.js tests/rifts.test.js tests/rooms.test.js` and `node tests/ascent-browser.mjs --dev`. The [progression tests](../../tests/ascent.test.js) exercise old saves, the last real kill, server-side budgets, locked choices and full fights at 25, 55 and 99. The [browser checks](../../tests/ascent-browser.mjs) cover the final talent and mastery controls, the guide and the optional replay in desktop and touch layouts.

[Curve and masteries](../../src/core/ascent.js) · [Simulation](../../src/core/sim.js) · [Rifts](../../src/expeditions/rifts/rifts.js) · [Rank view](../../src/client/echoes.js)
