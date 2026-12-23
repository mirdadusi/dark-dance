---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Selka · Against the River

**Playable in 0.21.0.** The river runs uphill. In Reedcross, the tower bell of a drowned town rings closer to the embankment with every tide. Linn’s soundings and Yrsa’s chart trace the trouble upstream. The player retrieves the flood key, takes the mill axle through the woods, restores the city lift and follows a reflection into the cedar roots.

[Travel](../requirements/DD-021-selka.md) · [Cooperation](../requirements/DD-022-sluices.md) · [Free look](../requirements/DD-023-sky.md) · [Motion](../requirements/DD-024-river-motion.md) · [Release checks](../evidence/against-the-river.md)

## A route you can walk

From **Fen of Bells**, sail to **Widow’s Sound** and choose **Selka** on the Eirn map. Walk east of Maera at Gullwatch and use the river cutter. Both directions are free. The first quests are accessible to a visiting beginner. Levels 26–31 are recommended for combat. Return through the southern pier, or use the lift from Highweir first.

| Journal and level | Stage after completion | What to do | First reward |
| --- | --- | --- | --- |
| Reedcross · 26 | 0 → 1 → 2 | Read Linn’s soundings and winch the key up at the tollhouse in either water state | 135 gold and up to 8,563 XP |
| Drowned Mill · 27 | 2 → 3 | Pass the sentries and clear Vessa’s ward at the wheel altar | 275 gold and up to 24,132 XP |
| Highweir · 29 | 3 → 4 → 5 | Fit the axle to restore both lift platforms and align Yrsa’s chart | 210 gold and up to 18,181 XP |
| Root Vault · 31 | 5 → 6 | Open the cedar shrine and defeat Hadrun during his dive | 490 gold and up to 60,026 XP |

The [plan](../../src/expeditions/selka/selka-plan.js) supplies seventeen stops across three [rooms](../../src/expeditions/regions.js). The cutter is at local (0, 164). The mill gate lies at (−24, 42), Highweir’s axle at (5, −111) and Root Vault at (25, −144). These are the shipped coordinates. The longer trails, additional stairways and separate loft puzzles in the [original proposal](far-shores.md) remain ideas for future work.

The [rules](../../src/expeditions/selka/selka.js) store an integer stage on the mage. The four chapters pay **1,110 gold and up to 110,902 XP**. Each uses 2%, 5%, 3% or 8% of the [listed level cost](level-100.md), in order. Each award is limited to one full bar at the mage’s current level and the XP left to level 100. Normal boss loot remains available on repeat clears. Only surviving contributors in the arena receive kill credit. Performing a valid control is enough. An observer or a dead ally earns no completion reward.

## One river clock

| Seconds in a 120-second cycle | Behavior |
| --- | --- |
| 0–75 | Low water reveals the banks |
| 75–90 | Smooth rise from 0.02 to 0.92 m |
| 90–115 | The flood covers the towpath |
| 115–120 | The river drops back to the low mark |

The [ground](../../src/expeditions/selka/selka-terrain.js) stays fixed. Once water is more than 12 cm above the ground the [simulation](../../src/expeditions/expedition-state.js) limits walking speed to 3.4 m/s. The high road remains dry. The [guide](../../src/world/paths.js) uses the raised spine for long walks and steers around the northern tower. Fight or flee before resuming guidance. The [water shader](../../src/expeditions/selka/selka-water.js) samples the existing sky, shoreline and nearby wakes on the client. No per-vertex updates cross the network. The dungeon pools follow the fight independently of the river. The [cedar roots](../../src/expeditions/selka/selka-roots.js) share a tapered mesh and a bark material that cuts away above the overhead camera.

## Two live fights

Gather at the altar before summoning. The server counts living, quest-eligible players inside the room’s arena at the start of each attempt. In a group, different mages take the first two controls. The return ford can be taken by either. Alone, use the lever on the west side for the second cue. A missed east handoff enables this lever for one retry so an idle observer cannot prevent progress.

| Fight | Actions in order, seconds allowed | On failure | Time to next summon after victory |
| --- | --- | --- | --- |
| Vessa | West inlet 6 → east drain 4 → attack 5 | Move at least 5 m away from the centre line | 60 s |
| Hadrun | West ford 5 → east gate 4 → west ford 4 → attack 6 | Move within 5 m of the centre line | 90 s |

The [encounter controller](../../src/expeditions/selka/selka-encounters.js) generates a fresh serial for each cue and verifies station, distance, participation and timing. A delayed click cannot serve two cues. Failure gives a two-second warning and three seconds to regroup. The boss retains health. An empty arena pauses its timer and resets after 45 seconds. Reconnecting restores a valid contribution for the current run. [Public frames](../../src/server/region-stream.js) carry the active room’s encounter only. The other room receives an idle placeholder. Existing save indices stay stable and older saves start at stage zero.

## Where to look

Tilt up under the arches in [Reedcross](../../previews/selka-sky.jpg). Both camera modes can go to 86° above horizontal. The [camera](../../src/render/camera.js) clears terrain, water and obstructions before solving the sightline. The compass reports actual elevation. **Home** or a tap on the bearing restores the normal view. A sky tap has no walk destination.

Watch the darkening hem and metal highlights as a mage wades into the [river](../../previews/selka-water.jpg). [Material changes](../../src/render/actors/river-finish.js) follow the posed surface. [Motion](../../src/render/motion/river-motion.js) adds clearance only to the swinging foot. Vessa braces toward the active sluice. Hadrun begins his dive from the shared six-second clock so a late arrival sees the current posture. The same six mage appearances, residents, sentries and bosses return. No new character identity or external asset is required.
