---
type: decision
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Giving road patrols time to respond

The [field combat requirement](../requirements/DD-073-field-combat.md) covers the solo world and the authoritative multiplayer simulation. The reported problem was a same-level monster dying to one spell. At level 10, the previous 425 to 600 HP range covered an ordinary Fireball but a honed Cinderbrand with Potency dealt 608. The lower ranks had no equivalent protection.

## Which enemies change

On the initial map, 24 veterans and 98 elites have a camp slot or a patrol route. These 122 enemies get the new health curve and tactics. The nine starter enemies and fifteen seal guards keep their previous behavior. Dungeon groups, bosses, summoned guards, timed waves, castle garrisons and PvP retain their existing rules.

[Spawn and restore](../../src/core/sim.js) assign the camp or route before [fieldHealth](../../src/core/almanac.js) computes a minimum HP from the enemy's level. For level L the reference spell power is the smaller of `14 × (L − 1)` and `40 + 6 × L`. The first term eases in for low-level gear. The second tracks the rise in spell power from levels, equipment and talents. Multiply by 9.5 for a wraith, 10.25 for an archer or 12 for a knight and round once.

| Enemy level | Wraith HP | Archer HP | Knight HP |
| ---: | ---: | ---: | ---: |
| 4 | 399 | 431 | 504 |
| 7 | 779 | 841 | 984 |
| 10 | 950 | 1,025 | 1,200 |
| 16 | 1,292 | 1,394 | 1,632 |
| 20 | 1,520 | 1,640 | 1,920 |

These are formula values. The level 20 route only contains an archer and a knight. Old saves below the new minimum retain the fraction of health remaining, rounded to the nearest point. Cleared posts stay cleared. Saving and loading again leaves the new HP unchanged.

Spell damage is unchanged. For example, the level 10 Cinderbrand opening of 810 leaves the wraith at 140 HP. One more Potency Arc Bolt deals up to 203, enough to finish the fight. Even stronger builds, successful combos or mages returning to earlier regions can defeat weaker targets in one cast. A second player's arrival never changes a monster's maximum HP. The existing cooperative damage calculation still applies.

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
