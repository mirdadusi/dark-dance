---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Change a rule without breaking the world

[Start here](start.md) · [Physics](physics.md) · [Encounter tutorial](encounters.md) · [Vaultbench workflow](../workflow.md)

## Read one attack from beginning to end

Set breakpoints in [sim.js](../../src/core/sim.js) at `cast`, `shoot`, `tickBolt` and `damage`. Use a solo test game. Fire an Arc Bolt at a nearby enemy, then fire at a wall. Notice which functions run both times.

1. **Intent.** [Controls](../../src/client/controls.js) describe the desired spell and aim. Auto-targeting searches nearby living targets within spell range. The first two spell slots ask for a clear shot during automatic selection. Pointing manually can snap to a nearby target within 1.25 metres. The rules limit aim and range.
2. **Permission.** Reject a missing spell, an active cooldown, insufficient level or insufficient mana. A successful cast sets facing, pays mana, starts cooldown and records the spell. [Attunement](../../src/core/attunement.js) tracks short combinations separately from long-term school choices in [disciplines](../../src/core/disciplines.js).
3. **Snapshot.** Calculate the outgoing power now. A gear swap later cannot retroactively improve a flying bolt. The cast event carries presentation choices such as hue and style. [Relic behavior](../../src/core/relics.js) can contribute additional effects.
4. **Delivery.** Slot 0 fires an arcane projectile at 26 m/s. Slot 1 fires a slower fire projectile at 19 m/s. Slot 2 produces a nova around the caster. Slot 3 searches backwards from the destination in 0.2 m steps for a walkable blink landing and grants a short safe interval. A projectile occupies the world for a duration. A blink can finish within the cast step.
5. **Damage.** Verify life, protection, encounter membership, vulnerability and hostility. If a mob has two active contributors, the party scaling divides power by 1.52. With power 152 and defense 7 the ordinary formula gives 93 before limiting damage to remaining HP. Siege opponents and particular scripted phases have their own rules. A spectator outside the arena must not count as a helper.
6. **Presentation.** `hit`, `cast` and other events reach [the view](../../src/render/view.js) and [sound](../../src/audio/sound.js). [Spell effects](../../src/render/spells/spell-effects.js) may be elaborate or cheap. Changing particle counts must leave health and loot unchanged.

### A spell experiment

Run the following from the root with Node's ES module input mode, or paste it into a temporary `.mjs` there. It creates a private test world in memory.

```js
import { createWorld, join, step } from './src/core/sim.js'
const w = createWorld()
const p = join(w, 'me', 'Rune')
const shot = { me: { cast: 0, ax: p.x, az: p.z - 10 } }
for (let i = 0; i < 2; i++) {
  const events = step(w, shot, 1 / 60)
  console.log(i, events.filter(e => e.type === 'cast').length, p.cd[0], w.bolts.length)
}
```

The first command creates a cast event. The immediate second command does not. The cooldown is still positive. Compare the number of projectiles on screen with `w.bolts.length` only after accounting for projectiles removed during collision and the extra effects of equipped items.

### How a patrol or dungeon pack responds

Check [field combat](../design/field-combat.md) before changing enemy budgets. Trace a veteran from camp or patrol assignment into the health floor, then the windup in [the simulation](../../src/core/sim.js). Compare the same spell and weapon on a starter, a veteran and a seal guard. The [patrol tests](../../tests/elite-combat.test.js) check both strong opening spells and ordinary equipment. Use [the two-player descent](../../tests/highlands.test.js) to check return fire and shared credit.

Run [the encounter sweep](../../tests/monster-coverage.test.js) after changing damage, rank or gear. A newly spawned enemy may receive further multipliers when it joins a raid, enters a rift or takes command of a castle. Set the encounter tags first and apply the minimum health after those adjustments. Check wounded saves separately. A [comparison with full HP](../evidence/monster-coverage.md) can identify a one-cast risk. To judge how long a fight lasts, also play through the waves with starting gear. Check [rift recovery](../design/level-100.md#ascended-crown-of-winter) with a contributor and a visitor. For differences in how ranks look, inspect the [appearance samples](../evidence/monster-render.md).

## Why kills give different rewards

Before checking a drop rate, check who qualified for a roll. The [public caravan and gate rules](../design/field-combat.md#public-caravan-and-gate-defenses) use an attack marker on each character. Trace the hit in `damage`, then the recipient list in `defeat` and the [completion bonus](../design/quest-experience.md#defending-the-caravan-and-gates). In a two-player test, make one mage wait until the second enemy. That mage can earn the second kill and the shared victory while the first kill stays with the original defender.

[Rewards](../../src/core/rewards.js) stores probabilities by enemy rank. Read `rollLoot` together with its caller. The rank lookup selects one row. The generator advances a world-owned seed so saving immediately before a roll preserves the sequence on reload. Consuming an extra roll for a cosmetic variation would change future loot.

| Rank index | Gear roll | Potion roll | Scroll roll |
| --- | ---: | ---: | ---: |
| 0 | 18% | 28% | 10% |
| 1 | 30% | 40% | 18% |
| 2 | 52% | 60% | 32% |
| 3 | 100% | 100% | 75% |

These are separate checks. They do not have to add up to 100%. The introductory weapon and armor lessons have explicit branches. An unclaimed drop counts toward ownership. When both item slots at the rolled tier are already represented, salvage adds gold. The main Spire Warden has another rule. A Dhoram boss uses a familiar warden model without becoming the campaign's final Warden. That distinction is important for both loot and the end condition.

**Example.** A regular level 10 enemy at rank 0 has base gold (6 + 2 × 10) × 1 = 26. The random multiplier ranges from 0.75 up to just under 1.25. Round to the nearest integer before adding any salvage. A probability test should fix a seed and exercise relevant branches, or use a reproducible large sample and explicit tolerance. A test expecting exactly 18 pieces after 100 kills would be unreliable.

## Experience, equipment and persistence

[ascent.js](../../src/core/ascent.js) stores cumulative thresholds. The price of the next level is the difference of adjacent entries. For example, the first three totals are 0, 68 and 363. The first step costs 68 and the second costs 295. From 86 through 100 the price grows by 20% each step. For a mage with 30 XP at level 2 the gap to level 3 is 363 − 68 − 30 = 265. Use safe integers, since even a single late bar exceeds 32 bits.

Compare [the design table and migration](../design/level-100.md) and [ascent tests](../../tests/ascent.test.js). Combat uses 4× base rewards scaled for the current curve. [Quest budgets](../design/quest-experience.md) use the intended level of the encounter. Dhoram uses percentages of specific level costs and limits each award to one bar at the player’s level and the amount left to the cap. A stored hero with no curve marker is converted once by the shared join path. Test a benched slot through restart as well as a solo save.

For an equipment effect, trace [mage profile](../../src/core/mage-profile.js), [rewards](../../src/core/rewards.js), [relics](../../src/core/relics.js), [appearance](../../src/core/lineage.js) and [equipment meshes](../../src/render/actors/actors.js). An inventory tier, equipped slot, power calculation and visible mesh are four related facts. Confirm the slot after reload. Confirm other players can see equipment without revealing private inventory. Confirm changing appearance preserves paid upgrades.

## First rule change with a failing test

In a scratch branch, imagine designers want a **three-second bridge warning**, with identical strike times. This is a practice exercise. The shipped warning is two seconds.

1. Add a draft example under [DD-025](../requirements/DD-025-dhoram.md) after discussing the rule. Describe what a player at the covered edge should see. Search for the existing two-second assertion in [executable steps](../../tests/dhoram-steps.js).
2. In [Dhoram tests](../../tests/dhoram.test.js), use the existing imports to add this unit test.

```js
test('south span warns for the final three seconds', () => {
  assert.equal(stormAt(68.99).warning, false)
  assert.equal(stormAt(69).warning, true)
  assert.equal(stormAt(71.99).index, 0)
  assert.equal(stormAt(72).index, 1)
})
```

3. Run `node --test --test-name-pattern="south span warns" tests/dhoram.test.js`. At second 69 the new assertion should fail. Explain the failure before changing code.
4. In [the plan](../../src/expeditions/dhoram/dhoram-plan.js), try changing the comparison for `warning` from 2 to 3. Run the focused check again. Inspect [the actual bridge](../../src/expeditions/dhoram/dhoram-bridges.js) for timing calculations that still assume two seconds. Check each span including the cycle rollover.
5. Run the old examples. A conflict with the earlier promise is meaningful. Reconcile the design, scenario language, step implementation, warning art, tests and tutorial together if this is a real change. For practice, undo only your experimental edits in the editor.

## Extending an existing quest

Use [The Unstruck Bell](../design/dhoram.md) as a worked example. Suppose another interaction belongs between the fork and the forge.

- Decide whether this is optional or mandatory and what an old save already through that stage should mean. Preserve completed stages. Appending a separate, validated flag can be safer than renumbering a stage embedded in saves.
- Draw a transition table with current state, required location, allowed command, resulting state and reward. Include a repeated command, an attempt from far away and reconnect mid-interaction.
- Choose a stable station ID in [the plan](../../src/expeditions/dhoram/dhoram-plan.js). Check existing command ranges. For example, 17 and 18 are note commands even though there are only 17 physical stations. They are already in use.
- Register the action, recheck its eligibility in the handler, then apply state and issue one event. The journal and map should read that state. Validate it in profile restoration and active world loading. Check which fields arrive over [the network](network.md).
- Add an object to the existing city with [the environment tutorial](environment.md). Test the normal walk from both approaches before testing from a planted fixture. A reachable coordinate might have an unreachable button behind scenery.
- Recheck solo reload, two clients, mobile touch, the guide and the Atlas rehearsal. Record the test and its limitations in the vault.

### Fast verification loop

```sh
node --test tests/sim.test.js tests/rewards.test.js tests/ascent.test.js tests/dhoram.test.js
node --test tests/dhoram-network.test.js
npm run guide:write
npm run test:bdd
npm run check:vault
```

When a behavior changes in three places, explain why each place must own it. Often one pure predicate can serve both gameplay and hints. Keep the final decision in the rule handler even if the interface already disables a control.
