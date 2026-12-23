---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Follow one gust from the server to the screen

Start in [Avara](../design/avara.md) at the rope on the south lip of the ravine. The wing, the person underneath and the moving camera all need to agree on a single answer. How far along the flight are we?

## Start with the map

In [avara-plan.js](../../src/expeditions/avara/avara-plan.js) the two tethers are stations 18 and 19. Their z coordinates are 44 and −84 metres. North is decreasing z. Both sit at x = 7100. These indices are also in saved actions and route controls. Add a new station at the end so existing controls keep their meaning.

The clock is shared. At time 89.9 the pennants are white and the button should explain the wait. At 90 the wind rises. At 120 the cycle begins again. Start a trip at 119.8 and observe the landing six seconds later. The entry condition belongs in [visitAvara](../../src/expeditions/avara/avara.js). Applying it every frame would strand the last passenger.

## Work one example on paper

[Flight](../../src/expeditions/avara/avara-flight.js) keeps the remaining seconds in the hero’s `gust` field. Positive means north, negative means south and zero means walking. A single signed number can be sent in a snapshot. Let `u = 1 − abs(gust) / 6` while airborne. A northbound rider follows `z = 44 − 128u`. Add `22 sin(πu)` metres to the height of the ground underneath.

| Elapsed | Stored seconds | z | Lift |
| --- | ---: | ---: | ---: |
| On boarding | 6 | 44 | 0 m |
| 1.5 s | 4.5 | 12 | 15.56 m |
| 3 s | 3 | −20 | 22 m |
| 4.5 s | 1.5 | −52 | 15.56 m |
| Landing | 0 | −84 | 0 m |

This is a scripted arc. It has no physical rope tension or simulated aerodynamics. Reconstructing the point from time makes a second client converge on the same position even if it missed a packet. [view.js](../../src/render/view.js) eases toward the last position, lifts the camera and disables foot placement and the ground shadow during the crossing. [The sails](../../src/expeditions/avara/avara-sails.js) attach to the displayed mage. Binding the wing directly to the last packet instead would make it jitter ahead of the rider.

## What the camera sees below

1. [Terrain](../../src/expeditions/avara/avara-terrain.js) starts with the road grade. A cubic ramp with a flat derivative at each end joins adjacent elevations. Low-frequency folds and narrower furrows grow stronger away from the road. Flattening the stops keeps foundations stable. These equations imitate erosion. They do not model changing water flow or sediment.
2. [The steppe](../../src/expeditions/avara/avara-steppe.js) samples that height for adjacent mesh strips. Edge vertices must agree. The outer cliffs continue beyond the playable width. [Building footprints](../../src/expeditions/avara/avara-obstacles.js) keep the pathfinder and camera out of the same walls.
3. A deterministic seed places grass, shrubs and trees. Instancing draws many copies of one mesh with different transforms. In the grass shader, wind strength grows with the square of blade height. At the root that term is zero. At the tip it reaches its full value. Changing a uniform bends the meadow without rebuilding it.
4. [Terrain checks](../../tests/avara-terrain.test.js) compare seams, footsteps, lens clearance, control platforms and the warning masks. A clean screenshot alone cannot verify the collision field underneath.

## Existing faces and combat

[Facial contours](../../src/render/actors/features.js) drive the surface and its attachment points. When adjusting a cheek, check the lower lid, lip corner and beard roots in profile as well as straight on. [Surface detail](../../src/render/actors/surface-detail.js) reduces fine hair contrast when several strands project onto one pixel. This limits shimmering at gameplay distance. Watch the outline of the crown and hair while the head turns.

[The rig selector](../../src/render/actors/expedition-cast.js) chooses Abyss 3 for Varro and 0 for Vesper. A ward key chooses the encounter. The [motion solver](../../src/render/motion/avara-motion.js) reads phase and remaining time. It eases the body between load, release and recovery. The [simulation](../../src/expeditions/avara/avara-encounters.js) decides damage and credit. Slowing playback must never give a player a longer strike window.

For Vesper, check chapter credit separately from damage rewards. The [journey](../../src/expeditions/ward-journey.js) budgets 8% of the [level 49 cost](../design/level-100.md) of 3,347,873, rounded to 267,830 XP. Limit the award to one full bar at the traveller’s current level and the XP left to level 100. A repeat victory can award combat loot without paying that chapter again.

## Change one rule safely

Run `DD_REQUIREMENT=vault/requirements/DD-037-avara.md npm run test:bdd`. In a working branch, change the warning duration in [the specification](../requirements/DD-037-avara.md) and add a failing boundary case in [the simulation tests](../../tests/avara.test.js). Update the shared wind function, Atlas copy and ledger text, then check a late boarding and the reverse direction. Repeat with [two sockets](../../tests/avara-network.test.js). Finish with `npm run guide:write` and the [verification commands](../evidence/bell-in-the-grass.md).
