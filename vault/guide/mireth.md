---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# From a street lamp to a reflected spell

Use [the journey](../design/mireth.md) to play the route. Open [DD-041](../requirements/DD-041-mireth.md) in Vaultbench and follow its implementation links to reproduce the following examples.

## Draw what the character can reach

The simulation moves a point across an X,Z plane measured in metres. X increases east. Z decreases north. For the outdoor forest subtract 8,000 from X to get a position relative to the causeway. The lamp trail is at −12 and the canopy at +12. The two indoor rooms use their own origins. [The plan](../../src/expeditions/mireth/mireth-plan.js) collects these origins and numbers each interaction. Existing saves and commands refer to the numbers. Append a stop instead of renumbering earlier stops.

1. Find the mill lamp at stop 2. At (7,988, 580) its local coordinate is (−12, 580). Draw its marker in local coordinates on [the chart](../../src/expeditions/mireth/mireth-map.js).
2. Check [the obstacles](../../src/expeditions/mireth/mireth-obstacles.js). The common list of canal cuts gives a centre and **half** extents. A cut with half width 2.4 needs a 4.8 metre gap in the street. The house lots use full dimensions. Swapping the two conventions can strand a player.
3. At a junction, choose the next bridge on the selected bank. A local search covers up to 192 metres. [The guide](../../src/world/paths.js) splits the long journey at each crossing so the next goal stays inside that window. Every movement still passes a collision test. [The route test](../../tests/mireth-routes.test.js) samples each segment at intervals of at most 20 cm, including the return journey.

## Use height to clear the fog

[The deck](../../src/expeditions/mireth/mireth-terrain.js) and the avatar use the same height curve. Between landings the canopy rises. At either end its height meets the common deck. This keeps feet on planks without sending a vertical coordinate for every character.

[The air model](../../src/expeditions/mireth/mireth-air.js) reads the shared clock modulo 150 seconds. Use times 94, 100, 120 and 149 to see still air, spores, thick fog and the clearing mist. For a smooth transition, clamp the fraction through a ramp to [0,1] and evaluate `t * t * (3 - 2 * t)`. Both ends have zero slope. Density blends down on high spans. With visibility `128 - 80 * density`, a density of 1 gives 48 metres and 0.12 gives 118.4. The geometry, damage and guide paths stay fixed during this change.

## Keep the lamp on after a reconnect

The interface submits an action. [The rule](../../src/expeditions/mireth/mireth.js) checks the chapter and location before updating the player. Bit 1 of the lamp mask represents the mill and bit 2 the ferry steps. Lighting the ferry first gives 2. Combining it with the mill gives `2 | 1 = 3`. Repeating one lamp cannot set the other bit. The transition from chapter 1 to 2 awards the payment once. [Profile recovery](../../src/expeditions/expedition-state.js) restores an incomplete mask in chapter 1 and fills both bits for later chapters. A pre-Mireth profile starts at zero.

After both lamps light, a level 50 mage receives 255 gold and 107,419 XP. The [first chapter](../../src/expeditions/ward-journey.js) uses 2% of the [level 50 cost](../design/level-100.md) of 5,370,971. Try the same puzzle with a level 10 visitor. The award falls to 22,973 XP, one full bar at level 10. A reload must preserve the paid stage in either case.

## Trace Liora’s bolt

Read [the encounter](../../src/expeditions/mireth/mireth-encounters.js) alongside [the wire format](../../src/server/realm-stream.js).

- Raising the mirror starts a trail at the targeted mage’s position. A point is accepted after a move of 0.45 to 5 metres. The trail holds at most ten points. This limits repeated samples of a stationary player and skips large discontinuities.
- On release the bolt takes a copy and steers toward successive points at 12 metres per second. It keeps its last heading after the final point. A sidestep after release escapes the recorded line. Consuming a separate copy keeps the painted warning intact.
- Clients see the warning points. The target identifier and the bolt’s remaining steering queue stay on the host. A delayed response to a previous binding fails its cue check. This matters when Orren calls for the same instrument twice.

The [animation adapter](../../src/render/actors/expedition-cast.js) translates encounter state into a pose on an existing rig. The [cast test](../../tests/mireth-cast.test.js) checks cues, heel planting and recovery across frame rates. Review [the motion study](../../previews/mireth-motion.mp4) for weight and timing. A joint test alone cannot tell you whether movement feels convincing.

## Try a small change

Move a canal cut a metre along Z in a local branch. Run `node --test tests/mireth-routes.test.js tests/mireth-terrain.test.js`. Visit the water edge in both directions. Check the chart, walk up to the water, then tap a destination across it. If the chart is dry where the guide detours, compare the local origin and rectangle extents before changing the pathfinder. Finish with [the full checklist](../evidence/orchard-below.md).
