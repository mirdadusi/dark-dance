---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# The Far Shores · Three expeditions after Norrveil

**Selka opened in 0.21.** See the [implemented route, distances, quest rewards and cooperative rules](selka.md). The launch version uses one continuous valley, one winch and two dungeon halls. The table and planning notes below preserve the original proposals for comparison. [Dhoram opened in 0.22](dhoram.md) via the freight cage in Veyra. [Lethra opened in 0.23](lethra.md) via the ice skiff in Skallvik. Follow the individual guides for live mechanics and routes.

**Atlas in 0.20.** Open **World Map → Atlas → The Far Shores** in the Vale to read the twelve stops, turn the six existing bosses and try the timing patterns. These [plans](../../src/client/atlas/far-shores.js) have no travel commands, character records, loot or map positions. [DD-018](../requirements/DD-018-far-shores.md) covers the guide. [DD-019](../requirements/DD-019-rehearsal.md) covers local practice.

**Proposed for exploration.** One mystery links all three continents. A river runs uphill, a bell sounds without being struck, and the noon sky loses an hour. Three expeditions recover the direction of flow, the sequence of sounds and finally the missing time. The instruments in the dungeons can replay encounters the expedition leaders have recorded. A returning boss is the same adversary. Leave its existing location and quest history intact. The crew, quest givers, appearance options and bestiary all come from [current adventures](continents.md).

| Voyage and suggested level | Approach | Two cities and two dungeon entrances in walking order |
| --- | --- | --- |
| Selka · 26–31 | West from Gullwatch in Eirn by river cutter | Reedcross → 260 m → The Drowned Mill → 440 m → Highweir → 310 m → Root Vault |
| Dhoram · 32–37 | East from Veyra in Orsava by suspended freight cage | Karstwatch → 340 m → The Hanging Choir → 510 m → Garn Hold → 350 m → Black Crucible |
| Lethra · 38–43 | North from Skallvik in Norrveil by ice skiff | Stillglass → 390 m → Vault of Parallax → 560 m → Halion → 390 m → Crown of Night |

Distances follow the trail between gates. They exclude city streets and interiors. At 5.8 m/s the longest uninterrupted crossing takes about 97 seconds. Give each leg a landmark at the halfway bend, a view back and one optional route. Keep the final third of the approach clear of automatic encounters. Open a two-way shortcut on arrival at each second city. No crossing consumes a scroll. Return travel is always free. The recommendations add no hard requirements to the [existing progression curve](level-100.md).

## Live chapter rewards

The [shared journey](../../src/expeditions/ward-journey.js) uses the [XP cost of the level listed at each stop](level-100.md). It rounds each percentage separately to the nearest point. Each chapter pays once per mage, with a ceiling of one full bar at the mage’s current level and the XP left to level 100. A partly filled bar can carry progress into the next level. Boss loot and combat XP are separate.

| Journey | City I · 2% | Dungeon I · 5% | City II · 3% | Dungeon II · 8% | Maximum chapter XP |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Selka](selka.md) | 8,563 | 24,132 | 18,181 | 60,026 | 110,902 |
| [Dhoram](dhoram.md) | 16,619 | 45,877 | 33,292 | 106,331 | 202,119 |
| [Lethra](lethra.md) | 28,995 | 78,899 | 55,757 | 173,868 | 337,519 |

Across these routes and [the three voyages from Halion](moving-heavens.md), all 24 chapters together offer up to **5,370,200 XP and 10,085 gold**. Rehearsals in the Atlas grant neither.

## Selka · Original proposal for Against the River

A rain surge takes 120 seconds. For 75 seconds the lower paths are exposed. A 15-second warning lifts weeds and floats driftwood, followed by 30 seconds of flood. The raised timber walk remains open. Show trail height on the survey poles. An indoor fight has its own water level.

1. **Reedcross · 26.** Walk uphill from the ferry under the stone viaduct to a tollhouse with a submerged archive. Linn’s soundings from Eirn point to the chimney that smokes against the current. Operate the roof winch from the loft during flood or the quay when the tide falls. The flood key opens the mill. A high bridge looks back over the old roofs.
2. **The Drowned Mill · 27.** The intake floor teaches the two sluice controls with a harmless empty wheel. Descend to the turbine hall, drain either pit and drop the ladder from the bell loft. Both players can now reach both sides. Vessa’s veil parts when the altar dries. Save the axle at the loft exit.
3. **Highweir · 29.** Cross the fern basin past a split cedar. The upper aqueduct is an optional shortcut for the return. Fix the lift inside the gate tower, then align Yrsa’s chart in the glass survey room. Sight the tree whose roots still drink downstream. Turn its reflection upright to reveal a stair.
4. **Root Vault · 31.** A spiral stair runs inside the trunk. Practice reading paired ripples in the cistern, then follow the shallower ring into the ford. In the last chamber, lure Hadrun past the cedar gate. A paired track marks the reflection that can be hit. Bring the corrected sounding back to the ferry.

## Dhoram · The Unstruck Bell

A 96-second storm cycle includes three flashes at 72, 80 and 88 seconds. Hang a swaying brass strip over each bridge to signal the next exposed span two seconds before the flash. Covered maintenance walks remain safe. The pitch markers use a high or low notch as well as sound.

1. **Karstwatch · 32.** The cable house joins two basalt towers above the gorge. Insert Sada’s prism in the indoor signal lantern and trace the bright cable to a freight cage. A lower route runs past the counterweights to a balcony with a clear view of the cliff galleries.
2. **The Hanging Choir · 33.** The first gallery teaches an answering low note. Descend on the second gallery’s chain lift and tie off both ropes. At the third gallery the Hollow Cantor changes pitch when the floor swings. The broken clapper points to the cistern above the next foundry.
3. **Garn Hold · 35.** Follow the canyon rim past an abandoned chain drum or take the longer covered canal. Enter the rain cistern under the terraced houses, recover the fork and use Torven’s pitch at the forge lift. The tuning frame shakes once for low, twice for high. The gate opens over molten slag.
4. **Black Crucible · 37.** Set the cold bed on the casting floor, take the gallery stairs to locate the vent and descend through the service hatch to the double mould. Inara hardens when steam returns. Look through the cooled iron to see the sequence that rang the bell. Return the clapper by the freight cage.

## Lethra · An Hour Without Stars

The eclipse repeats every 180 seconds. The ring casts a shadow across the north shore for the last 40 seconds. An engraved dial in the observatory lets anyone align the same bearings at any time. The sky provides a clue without forcing a wait. Never accelerate the realm clock during a dungeon sequence.

1. **Stillglass · 38.** Follow the lake stairs to the drowned dial. Compare its reflection to the tower mechanism through Soren’s lens. Fit the missing hour into the dial in the belfry. Climb to the roof for a view of the split stair across the water.
2. **Vault of Parallax · 39.** The upper stair shows two symbols. The lower stair reverses them and leads to a shared suspended gallery. Walk once around its rim to learn which objects cast real shadows. The Many-Faced One leaves a single shadow on the suspended lens. Take that lens to the zenith stair.
3. **Halion · 41.** Cross a white ridge past a stranded armillary sphere or take the winding lakeshore. The brass meridian runs through the covered market into the annular observatory. Mount the lens at the zenith stair and set Yrsa’s bearings inside the ring until its shadow touches the highest dome.
4. **Crown of Night · 43.** Walk across two practice shutters on the parapet. The six-petal roof opens above the dial chamber. At the moving meridian pass shade twice across the ring to expose Azra. Align the last shadow in the restored hour. At Skallvik compare the recovered time to the original chart.

## Timing score

Read each cell left to right. Each number is the maximum time in seconds **after the previous success**, with a fresh clock for the first cue. Every pattern ends with a personal strike. In the [local rehearsal](../../src/client/atlas/rehearsal.js) a simulated partner takes the second cue and also the fourth cue against Azra, one second into each window. Solo practice expects every input. An early strike, wrong control or expired window ends the attempt. Restart clears pending cues. Changing pages discards the attempt. The exercise never grants XP or encounter credit.

| Dungeon and returning boss | Cues and windows | Proposed live failure and counterplay |
| --- | --- | --- |
| Drowned Mill · Vessa | Open inlet 6 → drain pit 4 → strike 5 | Water crosses the low aisle. Step onto either wheel hub before the wave. |
| Root Vault · Hadrun | Cross ford 5 → drop gate 4 → cross back 4 → strike 6 | A wake splits the pool. Take the dry centre lane. |
| Hanging Choir · Hollow Cantor | Low bell 5 → high bell 3 → low bell 3 → strike 4 | The untied gallery swings. Run towards the hinged side. |
| Black Crucible · Inara | Vent 5 → quench 4 → vent 3 → strike 5 | Steam jets follow white seams. Use a dark brick lane. |
| Vault of Parallax · Many-Faced One | Moon lens 6 → sun lens 4 → strike 4 | A reflected beam retraces the stair. Move behind the opaque dial. |
| Crown of Night · Azra | East shade 5 → west shade 4 → east shutter 3 → west shutter 3 → strike 5 | A bright sector sweeps across the rim. Take cover in the closed petal’s shadow. |

## Original cooperative play contract

- **Authority.** The server owns the encounter, phase number and deadlines. Validate room, health, distance, current phase and control before accepting an action. Accept at most one action per cue. Ignore stale packets, duplicate button presses and unrelated interactions. Broadcast the accepted station, next symbol and remaining ticks only to that room. Keep changing scenery local to clients using the shared clock.
- **Participation.** Lock the number of participants at the start of each pattern. In a group, two different mages must perform the first two actions. Any living participant can finish the sequence and everyone can attack during the opening. Solo places an extra lever by the first station for the second cue. No automated ally in live play. Teach each pair of controls before the arena. Use text, shape and a visible countdown alongside color and sound.
- **Failure and recovery.** A missed cue signals the listed hazard for two seconds, then returns to cue one after a three-second rest. Retain boss health. If a partner disconnects, allow another present mage to take the station. Recompute solo eligibility on the next attempt. An empty arena resets after 45 seconds. A reconnect keeps completed quest steps and shortcuts, clears pending inputs and reloads the current phase from the server.
- **Rewards.** Require a successful control or damage contribution, survival and presence at defeat. Give quest credit once per mage after the previous objective. Budget the first city, first dungeon, second city and final dungeon at 2%, 5%, 3% and 8% of the XP for their listed level. Award existing region gold and loot on repeat clears. Do not duplicate the original permanent blessings or store equipment in rehearsal data.
- **Delivery order.** Begin with Reedcross and the Mill. Write failing two-client examples for opposite controls, disconnect before the drain, a stale packet after recovery, simultaneous strikes and rejoining after reward. Verify the solo alternative at each station. Test no room overlap, unchanged legacy saves, unloaded terrain disposal, collision against the camera and predictable frame pacing before expanding to Highweir. Use the same checks for the two later routes.

See [expedition boundaries](ADR-004-expeditions.md), [visual review](shores-art.md) and [release evidence](../evidence/far-shores.md).
