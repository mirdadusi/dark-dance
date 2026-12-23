---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Follow one star, one lock and one glance

Read [the route](../design/othrys.md) before opening the code. In VS Code use **Vaultbench → Projects → Velthrain**. Open [DD-045](../requirements/DD-045-othrys.md) to start with the landscape, [DD-046](../requirements/DD-046-scale.md) for a quest, [DD-047](../requirements/DD-047-axle.md) for a fight or [DD-048](../requirements/DD-048-gaze.md) for the returning cast.

## Trace a falling star

Open [the plan](../../src/expeditions/othrys/othrys-plan.js). The outer road runs along Z. X = 9,000 is the centre of the road. At X = 8,988 the mage is twelve metres west, inside the covered gallery. [Collision](../../src/expeditions/othrys/othrys-obstacles.js), [height](../../src/expeditions/othrys/othrys-terrain.js) and [the route guide](../../src/world/paths.js) all work from those coordinates. A roof can look clear in a screenshot while one invisible collision cylinder stops the walk. Test the full line, in both directions.

The simulation uses seconds. The game clock modulo 180 gives the time in the cycle. Test 131.99, 132, 144, 147 and 180. First the dust changes direction. Three seconds after starfall begins the earliest marked location is struck. `impactsAt` chooses a shelf, a small offset and an arrival time from the cycle number, the wave and the shelf index. Two clients at the same time therefore agree without one network message per particle.

- [The sky](../../src/world/climate.js) computes a smooth rise and fall in reflected light. The steepest change occurs in the middle of the ramp. No lightning flash is needed.
- [The effect](../../src/expeditions/othrys/othrys-starfall.js) and [the radar](../../src/expeditions/othrys/othrys-map.js) consume the same warning locations. The contracting line reports time. The larger footprint is the danger area.
- [The server rule](../../src/expeditions/othrys/othrys.js) looks for landings when a simulation step crosses a quarter-second boundary. The last half-slot sample finds the same point the player saw before the warning vanished. Keep the simulation step shorter than the spacing between slots. If that timing contract changes, visit every crossed boundary.

## Weigh the seed

A weight is either on the tray or off. Bits with values 1, 2 and 4 represent the stones marked one, two and three. The third stone weighs three, even though its bit has value four. Toggling two and three sets the mask to six. Calling `weightOf(6)` gives five. [The instrument](../../src/expeditions/othrys/othrys-instruments.js) draws the tilt from the committed sum. The client never supplies the award amount.

[Persistent progress](../../src/expeditions/expedition-state.js) restores an unfinished selection only at stage 1. The accepted combination clears the mask, advances the chapter and awards 285 gold and up to 209,236 XP in a single action. The [chapter payment](../../src/expeditions/ward-journey.js) uses 2% of the [level 56 cost](../design/level-100.md) of 10,461,823, limited to one full bar at the mage’s current level and the XP left to level 100. Subsequent clicks fail the chapter check. Test a reload after each stone and again after the lift opens.

The last action is deliberately in Halion. Stop 19 points out of the region and never appears in an Othrys room list. The [Lethra map](../../src/expeditions/lethra/lethra-map.js) and [journal](../../src/expeditions/lethra/lethra-ui.js) expose the chart at stage 7. A realm client in Halion may have no live Othrys encounter in its snapshot. The final check only needs the mage’s chapter and location.

## Trace Kharon’s last lock

1. Read the six inputs and the strike in [the Atlas](../../src/client/atlas/new-horizons.js). The Atlas uses button slots. The live world uses station 13 for winding and 14 for locking. Both use the same phase names.
2. [The encounter](../../src/expeditions/othrys/othrys-encounters.js) enters `lockInner` after the fifth input. [The shared controller](../../src/expeditions/timed-ward.js) assigns a fresh number. A delayed packet for the outer tooth carries a different number, even though both touches used the same handle.
3. [The journal](../../src/expeditions/othrys/othrys-ui.js) directs a second player to answer. In solo mode the first player has an extra lever. The server checks the action, distance, current phase, identity and presence before opening the six-second window.
4. [The renderer](../../src/render/view.js) finds the active room and uses the existing Abyss rig. [The pose](../../src/render/motion/othrys-motion.js) reads phase and time remaining. A late arrival should see the correct pose on the first frame.
5. The [two-account test](../../tests/othrys-network.test.js) interrupts the last exchange, reconnects and resubmits old inputs. The [simulation checks](../../tests/othrys.test.js) cover replay, contribution and damage boundaries without relying on wall-clock timing.

## Inspect the eyes and face

Open **Appearance → Portrait**. Choose studio light, rotate slowly, stop at three-quarter view and continue past profile. Compare the same angle in dawn and forge light. Keep camera, time and armor fixed when comparing a geometry change.

[Eye geometry](../../src/render/actors/eyes.js) joins the cornea and lid margin. [Facial contours](../../src/render/actors/features.js) and [skin coordinates](../../src/render/actors/visages.js) must agree on the nose, brow and lip landmarks. A brighter material cannot hide an open seam. In [the mirror](../../src/render/conversation.js), the camera-facing flag requests a limited gaze correction. [The actor](../../src/render/actors/actors.js) fades the target to zero near profile. A quick eye movement precedes the slower head turn. The body keeps rotating under the player’s control. This effect applies only to the face preview.

Compare Bram and Soren in [their conversations](../../src/render/actors/people.js). The lower beard follows the jaw. The moustache follows the skull. Inspect the lip seam during a pause, at the widest vowel and while speaking into a turn. Check the rig at multiple frame rates with [the cast tests](../../tests/othrys-cast.test.js) and [the gaze test](../../tests/othrys-gaze.test.js). Regenerate all six small stills with `node tools/mage-portraits.mjs` after changes to the playable faces.

[Verification checklist](../evidence/nail-for-the-sky.md) · [Generated source map](source-map.md)
