---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Follow a brass needle from a tap to a 3D model

[First 3D game](start.md) · [Quest guide](../design/lethra.md) · [Shared fights](encounters.md) · [Source map](source-map.md)

The meridian in Halion is a small example of four systems working together. A button requests a turn. A rule checks the player. A saved number records a direction. The chart and the street both draw that direction. Reproduce this with a disposable world before editing any mesh.

## Run the rule without a browser

From the repository root, paste this into a shell with Node installed. It creates a level 41 character in memory at the start of the puzzle. The direct position change stands in for walking to the ring in a test. Neither a real save nor the online server is touched.

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { createWorld, join, step, loadWorld, saveWorld } from './src/core/sim.js'
import { dials, eclipseAt } from './src/expeditions/lethra/lethra-plan.js'
const w = createWorld()
const p = join(w, 'me', 'Rune', { version: 2, level: 41, lethraQuest: 4 })
const use = action => step(w, { me: { action } })
use('dial:21')
assert.equal(p.bearing, 0)
Object.assign(p, { x: dials[9].x, z: dials[9].z })
use('dial:23')
assert.equal(p.lethraQuest, 4)
use('dial:21')
assert.equal(p.bearing, 7)
assert.equal(loadWorld(saveWorld(w)).players.me.bearing, 7)
const before = p.gold
const xpBefore = p.xp
use('dial:23')
assert.equal(p.lethraQuest, 5)
use('dial:23')
assert.equal(p.gold - before, 300)
assert.equal(p.xp - xpBefore, 55_757)
console.log('Bearing locked once. Totality at 140 seconds', eclipseAt(140))
JS
```

The first turn is ignored because Rune is far from the ring. At the ring the first lock fails because the needle points north. A left turn changes north to northwest. Saving and loading preserves 7. Locking advances the chapter to 5 and pays 300 gold and 55,757 XP once, even with a second tap. That XP is 3% of the [level 41 cost](../design/level-100.md) of 1,858,578, rounded to the nearest point. The last line prints 40 seconds remaining and progress 0. Change 140 to 160 to see the midpoint of totality.

## Why the number 7?

Number eight equal divisions clockwise from north. Zero means north, one means northeast, and seven means northwest. A right turn adds one. A left turn adds seven, which is the same as subtracting one on this eight-position circle. Taking the remainder after division by eight wraps the result through north. Adding seven keeps the input nonnegative in JavaScript.

| Where to set a breakpoint | What to watch |
| --- | --- |
| [lunarPrompt and the journal](../../src/expeditions/lethra/lethra-ui.js) | The player stands by station 9. Left, right and lock request `dial:21`, `dial:22` and `dial:23`. Only the request crosses the network. |
| [Expedition command registry](../../src/expeditions/expedition-actions.js) | The registry accepts those strings and chooses the handler. Station numbers and command numbers have different jobs. A bare `dial:9` is never a solution. |
| [visitLethra and alignRing](../../src/expeditions/lethra/lethra.js) | Resolve all three operations to station 9. Check position and chapter before changing the player’s bearing. Look for payment in [wardJourney](../../src/expeditions/ward-journey.js). |
| [Region stream](../../src/server/region-stream.js) | The player’s progress is personal. A friend at the same ring can turn a different needle. The two fight timers belong to the shared world. |
| [Lethra art](../../src/expeditions/lethra/lethra-art.js) | Read the local player. Rotate the model’s group once. After a successful lock the saved input returns to zero and the solved group stays at 7. |

An SVG hand pointing straight up rotates **45 degrees clockwise per step**. In the 3D world north points toward decreasing Z. The arrow starts along negative Z and turns about the vertical Y axis by **minus π/4 radians per step**. Try bearing 2. Both pointers must face east, toward positive X. Turning the camera around the mage changes what appears on the screen. It leaves the map bearing alone.

## From metres to streets

[The plan](../../src/expeditions/lethra/lethra-plan.js) places three regions at X coordinates 6200, 6500 and 6700. The return skiff and Crown door have Z coordinates 670 and −670. Subtract them to get 1,340 metres of northward progress. Changing the sign of Z accidentally would send the guide south. Keep those global positions in the simulation. Subtract a region’s centre once when placing a local model. Adding 6200 twice puts an otherwise correct piece of geometry out of sight.

[Walkable widths and footprints](../../src/expeditions/lethra/lethra-obstacles.js) keep the pathfinder and player collision in agreement. The gap between the stairs appears on [the chart](../../src/expeditions/lethra/lethra-map.js) and in [the hall geometry](../../src/expeditions/lethra/lethra-halls.js). When moving a stair, verify all three. Test a route across the opening, rotate beside the rail, then walk in both directions. A beautiful floor is unusable if the numeric collision boundary still blocks it.

The renderer groups outdoor structures and measures a box around each group once. Camera projection and view matrices define the visible volume, called a frustum. If a box is completely outside that volume the renderer can skip the group. A moving object must stay inside its box or use separate visibility rules. In the Crown the camera can also look through the roof from above. Test from **both** shutters, with the boss looking back at the player. A roof that looks correct from the doorway can obscure the strike signal.

## Make the clock useful to two players

Think of the Crown as a list of four control inputs. The [room definition](../../src/expeditions/lethra/lethra-encounters.js) carries the order, durations and which side is dangerous. The [shared runner](../../src/expeditions/timed-ward.js) remembers who started each pair. The first operator cannot answer their own pair when two mages are required. The opening operator can change between pairs. A player who turns a control earns contribution just as a damaging hit does.

Each cue has a fresh serial number, called a nonce in the code. If a delayed east-light tap arrives while the east shutter is active, it still carries the earlier number. Matching only by station would incorrectly close the shutter. A host restart must keep the outstanding number, remaining time and opening operator together. [Two socket clients](../../tests/lethra-network.test.js) check this while the west shutter is waiting. The [Atlas](../../src/client/atlas/rehearsal.js) simulates both replies locally so practice needs no server privileges.

**Try a small change.** In a local branch, change one shutter deadline in the room definition. Run `node --test tests/lethra.test.js`. Identify the assertion that compares the rehearsal and the live room, update the matching rehearsal and write the new expected timing into its requirement. Confirm the displayed countdown and the six roof petals at normal speed and half speed. Restore the exercise changes before merging unrelated work.

## Trace the cast

[Expedition cast](../../src/render/actors/expedition-cast.js) maps the room’s boss marker to the existing kiln or Azra appearance. This keeps Orsava’s quest logic separate. [Eye geometry](../../src/render/actors/eyes.js), [surface detail](../../src/render/actors/surface-detail.js) and [plate](../../src/render/actors/plating.js) affect how light scatters across the model. The [cast tests](../../tests/lethra-cast.test.js) check geometry, joint transforms and limits. Look at a rotating wrist from the side for gaps under plate and verify the arm returns after release. Test at combat distance too. A close-up can show fine engraving while failing to show which way the boss is about to strike.

After a code change, run `npm run guide:write`, inspect the changed entries and run `npm run guide:check`. The [release evidence](../evidence/hour-without-stars.md) lists the behaviour, rendering and browser checks for this route.
