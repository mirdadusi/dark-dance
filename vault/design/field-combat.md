---
type: decision
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Giving monsters time to respond

The [field combat requirement](../requirements/DD-073-field-combat.md) covers the solo world and the authoritative multiplayer simulation. The reported problem was a same-level monster dying to one spell. At level 10, a honed Cinderbrand with Potency deals 608 damage with Fireball. An elite pack with 425 to 600 HP could fall to that single attack even after road patrols had gained more health.

## Which enemies change

On the initial map, 24 veterans and 98 elites have a camp slot or a patrol route. These 122 enemies use the field health curve and the movement tactics below. Other veteran and elite groups use a separate health curve. The nine starter enemies, five level 2 guards at the first seal and five level 1 enemies at Lantern Scar keep their original budgets. PvP rules are unchanged.

[Spawn and restore](../../src/core/sim.js) assign the camp or route before [fieldHealth](../../src/core/almanac.js) computes a minimum HP from the enemy's level. For level L the reference spell power is the smaller of `14 × (L − 1)` and `40 + 6 × L`. The first term eases in for low-level gear. The second tracks the rise in spell power from levels, equipment and talents. Multiply by 9.5 for a wraith, 10.25 for an archer or 12 for a knight and round once.

| Enemy level | Wraith HP | Archer HP | Knight HP |
| ---: | ---: | ---: | ---: |
| 4 | 399 | 431 | 504 |
| 7 | 779 | 841 | 984 |
| 10 | 950 | 1,025 | 1,200 |
| 16 | 1,292 | 1,394 | 1,632 |
| 20 | 1,520 | 1,640 | 1,920 |

These are formula values. The level 20 route only contains an archer and a knight. Old saves below the new minimum retain the fraction of health remaining, rounded to the nearest point. Cleared posts stay cleared. Saving and loading again leaves the new HP unchanged.

Spell damage is unchanged. For example, the level 10 Cinderbrand opening of 810 leaves the wraith at 140 HP. One more Potency Arc Bolt deals up to 203, enough to finish the fight. Even stronger builds, successful combos or mages returning to earlier regions can defeat weaker targets in one cast. A second player's arrival never changes a monster's maximum HP. The existing cooperative damage calculation still applies to camps and patrols.

## Public caravan and gate defenses

In the public Vale any number of mages can wait beside a gate. In 0.37.0 nineteen idle onlookers counted as nineteen extra fighters, cutting an 810 point opening to `round(810 / (1 + 19 × 0.52)) = 74`. A bystander beside the last caravan raider in the [reward example](../requirements/DD-012-ascent.md) received a kill, 1,484 XP, 81 gold, a starter weapon and a Passage scroll.

Starting with 0.37.1, [damage](../../src/core/sim.js) records a living mage's first successful hit on any raider in this public attack, including a lethal opening. A missed bolt, a duel and a practice spell never qualify. The hit calculation still divides by `1 + 0.52 × max(0, N − 1)`. For these attacks N counts living defenders strictly within 19 metres of the target. An ally joining the fight starts counting on their first hit. The existing check visits the same roster once. It consumes no random numbers. The [attack identity](../../src/world/vigil.js) changes at each new day and between the road and the gate.

On each raider's death the simulation takes one list of eligible defenders for [the kill and the group payment](quest-experience.md#defending-the-caravan-and-gates). Nearby companions in private games still share by proximity. Ordinary encounters, world hunts, clan wars, rift rules and expedition actions keep their own rules. A spectator can still be targeted. The change concerns scaling and rewards.

### Matched fights on 26 December 2026

The [complete defense test](../../tests/defense-credit.test.js) uses a saved level 10 mage with Cinderbrand, five honing ranks, five Spellcraft ranks, eight Arcana points, Ironbark and Ember Vein. Arc Bolt and Tempest use Potency. Place the mage three metres west of the first archer and the crowd one metre farther west. Keep every raider at full HP, remove other encounters, use loot seed 123 and run a simulation step every 50 ms. Hold the first available spell in order of Tempest, Fireball, Frost Nova and Arc Bolt. There is no healing input or dodging. Start at world seconds 172, 455 or 1,170 respectively.

| Encounter | Alone, both revisions | Nineteen onlookers on [06d9572](https://github.com/mirdadusi/velthrain/commit/06d9572) | Nineteen onlookers on 0.37.1 | Final level, XP in bar, total gold on 0.37.1 |
|---|---|---|---|---|
| Caravan | Won in 0.05 s, 1 cast | Fell at 13.30 s, 3 of 4 kills | Won in 0.05 s, 1 cast | 10, 2,345 XP, 166 gold |
| Rookhaven | Won in 3.75 s, 13 casts | Fell at 4.15 s, 0 of 6 kills | Won in 3.75 s, 13 casts | 11, 393 XP, 484 gold |
| Alderwick | Won in 2.70 s, 10 casts | Fell at 3.65 s, 0 of 6 kills | Won in 2.70 s, 10 casts | 11, 14,600 XP, 569 gold |

These are simulation seconds. Target choice, movement and the order in which mages join affect a real battle. The level 4 caravan remains easy for this overlevelled build. The [saved gear sweep](../../tests/defense-credit.test.js) separately holds the last archer at its spawn and compares 300 pairs of saves at levels 1–100 with starting gear, honed Cinderbrand and tempered Obsidian Regalia, or honed Dawnspike and tempered Sunward. Use one onlooker and repeat level 10 with 199. Cast Frost Nova, reduce the archer to one remaining HP if needed, then finish with Arc Bolt. Opening damage, resulting profiles, personal items and final seed matched across every pair. This exercise checks eligibility, progression and gear integrity. It cannot determine time to clear every encounter or server capacity.

## Groups, waves and bosses

At levels 3 and above, the ten later seal guards, castle garrisons, dungeon packs, cave and vault sentries, Abyss guards, expedition groups, raids and rift waves use the same reference power. Multiply by 9.5 for a wraith, 9.75 for an archer and 10 for a knight. Compact groups can attack together, so archers and knights in these groups have less health than their road counterparts. Keep any higher authored health, including the captain's multiplier and the moon raid bonus.

The [rift rules](../../src/expeditions/rifts/rifts.js) give the larger second wave staggered opening attacks. Its first enemy can begin an attack after 1.5 seconds and each subsequent enemy waits an additional 0.6 seconds. Briar Maw and Crown of Winter wave enemies deal half their underlying strike power. Hazard circles, boss attacks and the two-second break retain their timings. Living participants inside the ring who have landed a hit in this attempt recover their health and mana between waves. Spectators receive no refill. The first journey through Lantern Scar keeps its original rules.

Orven's original 300 HP grew too slowly on later solo journeys. His minimum is now 100 HP per enemy level. For instance, on journey seven he has 2,500 HP at level 25 and survives a 1,476 damage opening. Other bosses retain their phase rules and health.

Boss reinforcements stay easier to dispatch. Elite summons retain their previous minimums of 4.25, 4.75 and 6 times the smaller of `20 × (L − 4)` and `50 + 5 × L`. The simulation identifies them on spawn and recognizes the earlier stock names and levels when loading legacy checkpoints. The fraction wounded is preserved for packs, waves and bosses when applying a higher minimum.

The [level sweep](../evidence/monster-coverage.md) covers levels 1–100, the nine expedition regions, rifts, hunts and all other sampled encounter groups. It records the earlier failure, spell profiles, testing limits and exceptions.

## Reading the fight

- **Wraiths** curve toward the player between 8.5 and 3 metres. At close range they commit to a straight approach. Aim across their path or freeze them.
- **Archers** hold still for the shot, then step sideways during the reload while at bow range. Close the gap to force a retreat.
- **Knights** alternate a 3.2 metre sweep after a 1.1 second warning with a 2.4 metre cut after 0.8 seconds. The warning circle stays where the attack began. Walk out, time a jump for impact or interrupt with Frost Nova.

The side of approach depends on the post and attack count. The simulation reuses those fields, obstacle checks and the existing [attack warning](../../src/render/view.js). No extra per-frame target search, random roll or network message is needed.

## Reproducing the balance check

Run `node --test tests/elite-combat.test.js tests/behaviour.test.js tests/sim.test.js`. [The combat tests](../../tests/elite-combat.test.js) place real enemies on clear ground, retain their AI and exercise actual spell casts. The table counts enemies whose full HP a single opening Tempest could remove when the mage and enemy levels match. Each target is measured separately.

| Equipment and rune | Field slots | Previous one-cast kills | Current one-cast kills |
| --- | ---: | ---: | ---: |
| Spire of Rime, Potency, levels 3–4 | 24 | 24 | 0 |
| Nightfall, Potency, levels 7–20 | 98 | 67 | 0 |
| Fully honed Cinderbrand, Potency, levels 7–20 | 98 | 98 | 0 |
| Fully honed Dawnspike, Potency and a direct shard hit, levels 7–20 | 98 | 98 | 0 |

Solo restarts add four enemy levels per cycle. The test samples renewed patrols at levels 25, 40, 50, 75 and 100. At 100 a fully honed Dawnspike mage with maximum Arcana and the power masteries deals 4,957 damage from Potency Tempest and a direct shard. The level 100 wraith has 6,080 HP. This check uses a restarted solo map. The original public patrol routes remain at their authored levels.

For a second check, a solo mage in ordinary gear faces a knight and archer six metres ahead, two metres apart. The mage taps about every 0.47 seconds, prioritizing Tempest, Fireball, Frost Nova within range, then Arc Bolt. There is no healing or dodging. Previously all three pairs fell to the first two casts without landing a hit.

| Level and staff | Taps to clear the pair | Health remaining |
| --- | ---: | ---: |
| 7 · Spire of Rime | 13 | 116 / 222 |
| 10 · Nightfall | 10 | 235 / 289 |
| 16 · Scepter of the Drowned | 9 | 339 / 403 |

These are deterministic simulation samples. A level 10 knight and wraith can still be defeated without taking damage by interrupting their approach. Terrain, movement, crowding and player timing will change the result. Tablet playtesting should verify that warnings are readable and that ordinary fights stay enjoyable over a longer journey.
