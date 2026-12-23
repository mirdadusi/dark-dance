---
type: note
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Monster health from level 1 through 100

[DD-073](../requirements/DD-073-field-combat.md) asks whether a mage can erase a same-level opponent with a single opening spell. Among 9,086 sampled spawns, the geared opening could remove 5,075 full health bars on revision `b0ecf32`. With the [new encounter budgets](../design/field-combat.md) that count falls to 18. All 18 belong to entry encounters at levels 1 and 2. All 915 boss samples survive. A separate [rendering check](monster-render.md) covers appearance.

## Reproduce the measurement

Run `node --test tests/monster-coverage.test.js tests/elite-combat.test.js tests/rifts.test.js tests/ascent.test.js tests/age.test.js tests/abyss.test.js`. For the earlier comparison run the same [level sweep](../../tests/monster-coverage.test.js) against the earlier source tree. Its non-starter assertion fails there on 5,057 samples.

- The sweep opens real encounters and advances the world clock through the three hunts, a road ambush and both town raids. It stages positions, quest flags and previous victories to reach each spawn. Solo journeys 1–25 increase enemy levels by four each time. It stops counting an enemy once its level exceeds 100.
- The opening roster, including regular rifts, is compared between solo and public simulation. It counts once in the table. The public Ascended Crown then runs at every opener level from 25 through 100. Its two regular waves contribute eight targets per level. Each boss goes in the boss row, including those from Ascended attempts.
- The test measures actual spell damage on an isolated target at six metres at each mage level. Level 1 uses Fireball. Levels 2–100 use Tempest. The basic profile has the original staff and no upgrades. The geared profile uses Potency, Arcana, power masteries and the fire school where unlocked. It carries the starting staff at level 1, Emberwood at 2–3, Spire of Rime at 4–6 and fully honed Dawnspike with training from 7. A direct shard is included. This deliberately gives low-level mages early access to strong equipment.
- A risk means that the measured damage reaches the sampled enemy's full HP. This isolates opening damage from movement, misses and group scaling. Counts include repeated encounters across journeys, with 41 boss encounters on the first journey and 29 distinct boss names. Some regions reuse bosses.

## Results

The two right columns count full health bars within reach of the geared opening. The level range gives the lowest and highest spawns sampled per row. Individual locations can skip levels.

| Group | Levels | Samples | Earlier | Revised |
| --- | ---: | ---: | ---: | ---: |
| Camps and patrols | 1–100 | 3,075 | 9 | 9 |
| Seals | 2–100 | 375 | 370 | 4 |
| Castle guards and captains | 4–100 | 146 | 98 | 0 |
| Dungeons and wings | 4–100 | 538 | 538 | 0 |
| Caves | 5–99 | 184 | 184 | 0 |
| Vaults | 3–99 | 144 | 144 | 0 |
| Abyss floors | 4–100 | 1,031 | 1,031 | 0 |
| Eirn | 16–100 | 65 | 65 | 0 |
| Orsava | 19–100 | 124 | 124 | 0 |
| Norrveil | 21–99 | 120 | 120 | 0 |
| Selka | 26–100 | 150 | 150 | 0 |
| Dhoram | 32–100 | 170 | 170 | 0 |
| Lethra | 38–100 | 186 | 186 | 0 |
| Avara | 44–100 | 168 | 168 | 0 |
| Mireth | 50–100 | 126 | 126 | 0 |
| Othrys | 56–100 | 110 | 110 | 0 |
| Road and town raids | 4–100 | 382 | 382 | 0 |
| Regular rift waves | 1–99 | 469 | 469 | 5 |
| Ascended Crown waves | 25–100 | 608 | 608 | 0 |
| Bosses across all locations | 1–100 | 915 | 23 | 0 |
| **Total** | **1–100** | **9,086** | **5,075** | **18** |

Even the basic staff could remove 766 health bars before the change, including 304 Ascended enemies. It can remove 17 now, all in the opening encounters. A real level 100 Tempest and a direct Dawnspike shard take 4,957 HP from a wave archer's 6,240 HP. Saving and loading preserves its remaining 1,283 HP.

## Boss reinforcements

The [summon check](../../tests/monster-coverage.test.js) covers another 520 enemies separately from the 9,086 above. It isolates each eligible boss just above 55% health and lands a real Arc Bolt to trigger the pair of reinforcements. The Spire Warden, two dungeon lords, two cave bosses, three vault bosses and three world hunts all summon. The count follows each reinforcement's level through 100, even when its boss has already passed 100.

| Source | Levels | Reinforcements | Basic one-cast risks | Geared one-cast risks |
| --- | ---: | ---: | ---: | ---: |
| Spire | 5–97 | 48 | 2 | 48 |
| Dungeons | 5–97 | 96 | 2 | 96 |
| Caves | 5–98 | 92 | 2 | 92 |
| Vaults | 5–100 | 140 | 2 | 140 |
| World hunts | 5–97 | 144 | 4 | 144 |
| **Total** | **5–100** | **520** | **12** | **520** |

Every reinforcement has less HP than the regular pack minimum for its kind and level. The basic opener can defeat only the level 5 wraiths and archers. The geared opener can defeat every reinforcement individually. For example, a level 100 summoned wraith has 2,338 HP, compared with 6,080 for a regular wraith. The design allows a mage to clear reinforcements quickly and turn back to the boss. The measurement assumes a direct hit on each target in isolation. One cast may miss a flank or deliver its direct shard to a different target.

The test compares first-journey public and solo summons. It then leaves one of each pair untouched and wounds the other to half health. Two consecutive reloads preserve both enemies' IDs, kinds, levels and current and maximum HP in current saves and simulated older saves with the reinforcement marker removed. Public checkpoints exclude active heroes.

## Playability and limits

The [rift tests](../../tests/rifts.test.js) still complete all three regular rifts with original equipment at the entry level within the existing 45-second test window. The [Ascended tests](../../tests/ascent.test.js) finish at levels 25, 55 and 99 within 60 seconds after a checkpoint. Those windows are test limits. The game retains its normal warnings and cooldowns. [Town defense](../../tests/age.test.js) uses two active level 17 mages. [Abyss checks](../../tests/abyss.test.js) allow the mage to regenerate naturally during introductions while verifying that neither combatant takes damage.

The sweep compares HP with two measured openings. It does not simulate 9,086 complete duels. The measurements exclude combos, party bursts, armour-breaking effects and special vulnerability windows. See the [combat design](../design/field-combat.md) for what changes on a reload. Repeat field play with testers to judge encounter pace and warning readability.
