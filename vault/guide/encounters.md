---
type: note
project: '[[vault/projects/velthrain]]'
status: active
area: Combat
---

# Build a cooperative fight

[Guide](start.md) · [Dhoram requirements](../requirements/DD-026-resonance.md) · [Network and saves](network.md) · [Source map](source-map.md)

A mage rings the low bell in the Hanging Choir. A partner has three seconds to answer. How can two phones show the same deadline, a late tap do nothing and a support player earn credit without casting a spell?

The game represents this challenge as a few numbers and strings. One simulation owns them. Each display reads them to draw the scene. You can learn the entire rule before opening a browser.

## First experiment in a disposable world

From the repository root, paste the following into a terminal with Node installed. It keeps all changes in memory. The example places a test mage at the organ and then at the western bell so the result depends only on the encounter logic.

```sh
node --input-type=module <<'JS'
import { createWorld, join, step } from './src/core/sim.js'
import { bells } from './src/expeditions/dhoram/dhoram-plan.js'
import { dhoramCommand } from './src/expeditions/dhoram/dhoram.js'

const world = createWorld()
const p = join(world, 'me', 'Rune', { dhoramQuest: 2 })
function press(i, action = dhoramCommand(world, i)) {
  p.x = bells[i].x
  p.z = bells[i].z
  step(world, { me: { action } })
  const { phase, remaining, nonce } = world.dhoram.choir
  console.log(action, phase, remaining.toFixed(2), nonce)
}
press(5)
const first = dhoramCommand(world, 6)
press(6, first)
press(6, first)
press(6)
press(6)
JS
```

Read each line as input, resulting phase, seconds left and current cue number. A new world might print this trace.

```text
bell:5     low     4.98  148
bell:6:148 high    2.98  149
bell:6:148 high    2.97  149
bell:6:149 echo    2.98  150
bell:6:150 strike  3.98  151
```

The third line repeats the previous input. The clock moves, but the phase stays `high`. The number at the end of the command identifies the exact cue the mage saw. A developer calls this a *nonce*. It comes from the world's serial counter, shared by other objects, so the exact numbers can vary. Always ask `dhoramCommand` for the latest value.

Try removing the last two calls to `press` and advancing the world by one second at a time with `step(world, {}, 1)`. Inspect `world.dhoram.choir.phase` after each call. After the missed high note, look for `warning`, `rest`, then `low`.

## A second handoff in Lethra

In the [Crown of Night](../design/lethra.md) the two shade controls are followed by two shutter controls. Think in pairs. A step at index 0 or 2 opens a pair and records the operator. A step at index 1 or 3 answers that pair and checks the operator. The answer clears the recorded identity when the score advances. A solo lever maps the western answer back to the previous eastern station. Do not hard-code index 1 as the only reply. That lets one person bypass the final handoff when a partner is present.

The [Lethra tests](../../tests/lethra.test.js) check both sides of the flare boundary. At X = 6500 − 3 the west lens shelters a mage. At X = 6700 + 3 the east shutter shelters a mage. The hall interaction radius is three metres so the entire safe control remains inside the protected half. Compare the [arena](../../src/expeditions/lethra/lethra-halls.js) and [chart](../../src/expeditions/lethra/lethra-map.js) when moving a hazard.

## Follow one press across the game

1. [dhoram-plan.js](../../src/expeditions/dhoram/dhoram-plan.js) defines stable station numbers and coordinates. A station's X is the room centre plus its local horizontal offset. The western bell is station 6 at `(5500 − 6, −32)`. North points toward decreasing Z. The artwork adds height separately.
2. [dhoram-ui.js](../../src/expeditions/dhoram/dhoram-ui.js) calls `ironTask` to choose a destination and `ironPrompt` to choose an interaction. The two pitch buttons at station 9 send `bell:17` and `bell:18`. Station 9 itself has no wire command.
3. [expedition-actions.js](../../src/expeditions/expedition-actions.js) checks the command spelling. Timed stations 6, 7, 13 and 14 need a positive integer cue number. The table also identifies travel commands so the host can handle a change of location during a trade.
4. [sim.js](../../src/core/sim.js) resolves the command during `step`. It passes the selected handler the world, player, station index and an array for events. Functions such as `spawn` and `gainXP` are passed in. This keeps the encounter independent of browser code and socket connections.
5. [dhoram.js](../../src/expeditions/dhoram/dhoram.js) checks distance, quest stage and the current prompt. The radius is 3.2 metres for a dungeon station, 3.5 for a surface stop and 4 for either end of the freight cage. Crossing a gate also requires the combat timer to have expired.
6. [timed-ward.js](../../src/expeditions/timed-ward.js) checks the living player, arena, assigned role, current phase and nonce. On success `operate` marks participation, advances the phase and emits a `toll` event. This event is a momentary effect. The phase is stored in the world and survives a save.
7. [region-stream.js](../../src/server/region-stream.js) selects the room a connected client may see. [view.js](../../src/render/view.js) reads that state to draw an aura, while [dhoram-halls.js](../../src/expeditions/dhoram/dhoram-halls.js) draws the danger area. Solo play reads the simulation directly.

To check a range calculation, place the mage at `(5496, −30)`. Its distance from station 6 is `√(2² + 2²) ≈ 2.83` metres, inside the radius. Moving one metre east gives `√(3² + 2²) ≈ 3.61` metres, outside. A perfect screen-space overlap with the bell does not guarantee a legal interaction.

## Read the state machine

A *state machine* records the current phase and specifies which inputs or deadlines change it. [dhoram-encounters.js](../../src/expeditions/dhoram/dhoram-encounters.js) supplies the phases and durations. [Selka](../../src/expeditions/selka/selka-encounters.js) shares the timing code with its own phases and hazards. A room's values live on the world instance, so separate parties can use the same functions independently.

| Room | First control | Partner response | Final control | Attack window | Earliest replay after victory |
|---|---|---|---|---|---|
| Hanging Choir | Low west, 5 s | High east, 3 s | Low west, 3 s | 4 s | 60 s |
| Black Crucible | Vent east, 5 s | Quench west, 4 s | Vent east, 3 s | 5 s | 90 s |

A player qualifies inside the arena if alive and at stage 2 or later for the Choir, stage 5 or later for the Crucible. The arena covers local X from −24 to 24 and Z from −64 to −20, including the edges. At the start of each sequence, `begin` counts up to two eligible players.

- With two players, the first actor's ID stays in `first` during the response. Another eligible mage must answer. Any eligible mage at the final station can finish the sequence.
- Alone, the same control can answer the second cue using a local lever. A late arrival does not change the sequence already in progress.
- Missing a control gives two seconds of warning, one eruption and three seconds of recovery. Missing the partner response in a duet grants one unassisted retry even if a spectator remains nearby.
- If nobody qualifies, the phase clock pauses. After 45 simulated seconds without an eligible player, the boss disappears and the room resets. If the entire world has no players, `step` returns before advancing this timer.
- During `strike` the boss can be hit and attack. When the window ends, the next sequence starts with the boss's remaining health. A kill clears hostile bolts from that boss and sets a replay deadline.

The first press leaves 4.98 seconds of a five-second window because `step` handles the input before advancing the encounter. One default step takes 1/60 second, leaving `5 − 1/60 = 4.9833…` seconds. Large elapsed times use `ceil(min(dt, 1) × 30)` smaller steps. A 100 ms call produces three steps of about 33 ms each. A single `step(world, {}, 45)` advances only one second.

## Match the effects to the rules

| Danger | Rule in local metres | Safe example |
|---|---|---|
| Swinging Choir gallery | Local X greater than −3 within the arena | Stand at X = −6 |
| Crucible eruption | Distance to any seam at X = −14, 0, 14 is less than 3 within the arena | Stand at X = 6 or −6 |
| Surface lightning | Distance to the centre line is under 5 and distance along Z to the struck span is at most 15 | Use the covered walk at X = 5 |

A storm repeats every 96 seconds, at seconds 72, 80 and 88 for spans at Z = 170, 0 and −240. [dhoram-bridges.js](../../src/expeditions/dhoram/dhoram-bridges.js) uses `stormAt` to animate the warning. `tickDhoram` checks whether a substep crossed the strike instant. A clock going from 71.987 to 72.020 must hit once even though neither number equals 72. Matching a timestamp exactly would miss that hit.

For a mage with 600 maximum health, 18 defense and no temporary protection, lightning deals `ceil(600 × 0.18) − 18 = 90`. A failed room cue deals `ceil(600 × 0.28) + 12 − 18 = 162`. The simulation enforces at least one damage point for an unblocked hit and caps the amount at current health. The rendered sparks and rings can vary by device without changing either result.

Both bosses use an existing `warden`. The Cantor fires five projectiles in a 1.48-radian fan aimed along the current yaw. The separation is `1.48 / (5 − 1) = 0.37` radians. Inara fires ten evenly spaced projectiles around a full circle, `360° / 10 = 36°` apart. Each fires four more below half health. The directions `(sin(yaw), cos(yaw))` give a unit vector on the XZ plane. The renderer reuses the Cantor and Inara appearances. The encounter keeps its own boss flag so the original Abyss rules stay separate.

## Award participation once

[expedition-combat.js](../../src/expeditions/expedition-combat.js) selects the appropriate combat functions by boss tag. Using a control or landing an accepted hit records the current run on the hero. A positive run means Choir and a negative run means Crucible. This lets two rooms each have run 3 without sharing credit. On reconnect, `restoreDhoramRun` checks the room, current run and hero eligibility. A traveller cannot carry credit to a different world through a profile.

For damage to a boss, `damage` in [sim.js](../../src/core/sim.js) divides power by `1 + 0.52 × max(0, contributors − 1)` and rounds before defense. An attack of power 152 from a solo contributor stays at 152. Two contributors bring it to `152 / 1.52 = 100`. Three bring it to `round(152 / 2.04) = 75`. A spectator who never helped leaves this count unchanged.

`dhoramDefeat` grants ordinary kill rewards to living contributors present in the arena. The chapter reward additionally requires the corresponding unfinished stage. [The shared journey](../../src/expeditions/ward-journey.js) takes 2%, 5%, 3% and 8% of the [costs for levels 32, 33, 35 and 37](../design/level-100.md). It rounds each result separately.

| Personal stage after the step | Trigger | Chapter gold | Chapter XP before cap |
|---|---|---:|---:|
| 1 | Fit Sada's prism | 0 | 0 |
| 2 | Release cable | 165 | 16,619 |
| 3 | Defeat the Cantor | 325 | 45,877 |
| 4 | Recover fork and unlock lifts | 0 | 0 |
| 5 | Play low, high, low at Torven's frame | 255 | 33,292 |
| 6 | Defeat Inara | 590 | 106,331 |
| 7 | Ride back to Veyra with the clapper | 0 | 0 |

The frame tracks `tuning` separately for each hero at stage 4. A wrong note resets that hero's phrase. The frame has no deadline. Clearing these rooms leaves the main campaign's completion flags alone.

The four chapters offer up to 202,119 XP. For Inara, [xpFor(37)](../../src/core/ascent.js) is 1,329,143. Eight percent rounds to 106,331 XP. The actual chapter award is the smallest of that amount, one full bar at the hero's current level and the XP left to level 100. A level 10 hero receives at most 22,973 XP. A hero 20 XP below level 100 receives only 20. Check the level at payment time, including any ordinary combat XP already credited.

## Change a rule and prove it

Suppose playtesting calls for a longer partner response. Start with [DD-026](../requirements/DD-026-resonance.md) and agree on a concrete time. Update the expected response in the [Atlas rehearsal](../../src/client/atlas/far-shores.js). Run the live score test and observe the mismatch. Then change the corresponding `seconds` entry in [dhoram-encounters.js](../../src/expeditions/dhoram/dhoram-encounters.js). Check the failed-handoff test, UI copy and the compatibility of mid-fight saves. Shortening a deadline can invalidate an old save if its `remaining` exceeds the new limit. Add a migration and a fixture before shipping that change.

```sh
node --test --test-name-pattern='live cue' tests/dhoram.test.js
node --test tests/dhoram.test.js tests/dhoram-art.test.js tests/selka.test.js
node --test tests/dhoram-network.test.js
npm run test:bdd
```

[Rule tests](../../tests/dhoram.test.js) check timing, distance, recovery, contributions, old snapshots and the complete solo walk. [Art tests](../../tests/dhoram-art.test.js) check movement clearance and visual danger boundaries. [Socket tests](../../tests/dhoram-network.test.js) use real accounts in a disposable local store, move them between stops for speed and restart the host during the second note. They leave the deadlines, bosses, quest stages and rewards under game control. The [executable scenarios](../../tests/dhoram-steps.js) connect the Vaultbench requirements to the implementation.

If a prompt disappears, inspect the station radius, quest stage, phase and `first`. If a click appears to do nothing, compare the command's final number with `nonce`. If the prompt works solo but disappears online, inspect the room projected by `region-stream.js` and the client's reconstructed world. The [network guide](network.md) follows that path.
