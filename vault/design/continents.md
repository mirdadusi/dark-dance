---
type: decision
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Drowned Horizon · Beyond the Vale

The [atlas](../requirements/DD-007-atlas.md) charts three expeditions. Eirn opened in 0.17. Orsava and Norrveil remain proposals. Levels are recommendations, independent of the [level 100 cap](level-100.md).

## Geography and progression

A storm has uncovered three broken navigation instruments. Linn needs a bell rope to find a coast in fog, Iven can read a compass made from volcanic glass and Soren’s star chart can still locate true north. Each voyage has its own story and return route. None requires beating another continent.

| Departure in the Vale | Proposed crossing | Opening area | Interior | Final encounter |
| --- | --- | --- | --- | --- |
| Fen of Bells | Southwest by packet boat | Widow’s Sound · 16 | Orchard of Masts · 18 | Salt Cathedral · 20 |
| The Red Scar | East aboard a covered caravan barge | Cinder Steps · 19 | Kiln of Mirrors · 21 | The Inverted Court · 23 |
| Stormglass Ridge | North on an icebreaker | Hushwater · 21 | The Tilted Abbey · 23 | The Black Meridian · 25 |

## Eirn · The Names Below · Playable

From any Vale waystone, **Map → Eirn** selects the Fen of Bells. Board within five metres of the stone after combat clears. The boat south of Widow’s Sound returns to the Fen for free. Each crossing relocates the mage inside the same server tick. The boat does not use a scroll.

The tide runs from low to high in 72 seconds and returns in another 72. At flood, the lower mudflats reduce walking speed from 5.8 to 3.65 metres per second. Take the raised middle path to stay dry. At the two village keepers, health regenerates faster. The sailors return after the coast’s three-minute renewal interval.

| Personal quest | How to advance | First completion |
| --- | --- | --- |
| The Bell Rope | Speak with Linn, salvage the wedding skiff to the west and take the rope to Maera in Gullwatch. | 120 gold and 260 XP |
| Orchard of Masts | Turn all three capstans. These persist across disconnections and count for the crew. Each mage must read the raised flagship’s log. | 80 gold and 210 XP |
| The Names Below | Fight in the Salt Cathedral, collect the wedding ring, then return it to Linn. | 300 gold, 450 XP, permanent +12 max mana and an opalescent staff ornament |

**Salt Cathedral.** Start at the altar. The log names a missing bell. Ring that bell to expose Vessa for 14 seconds. The next opening moves to a different bell. A striped aisle signals an incoming flood 2.5 seconds before the hit. Her second phase shortens the interval and increases the number of rays. All mages can assist. Ring the correct bell or deal damage, then survive in the nave until her defeat for kill credit. Only readers of the log receive the quest ring. The fight resets after 45 seconds with no living mage in the nave. The altar can summon her again 90 seconds after victory. The one-time blessing cannot stack.

See [DD-011](../requirements/DD-011-eirn.md) for executable examples and the [verification record](../evidence/brine-bride.md) for test scope.

## Orsava · A Furnace for the Sun

**Desert.** The river from the Red Scar cools into glass terraces. Shaded awnings move with Iven’s caravan at the Cinder Steps. Rescue his missing guide from mirror hounds, then enter the suspended city at the Kiln of Mirrors. The copper lock opens when two adjustable mirrors focus a beam on it. Fixed mechanical stops let one mage align them in turn. Reflections replay the school of the last spell in a marked lane.

**Court.** Azra of the Second Sun inverts the court when the cage glows white. Hold a copper anchor through the inversion, then break the cage with her beam. Keep the player camera upright by moving the ceiling and floor around stable footing. A sun-etched mantle records the first victory.

**First playable check.** The shadow route stays readable at night and with reduced effects. A disconnected player rejoins on a stable ledge. An inversion cannot move an anchored player through a floor or turn a reflected attack into an extra reward.

## Norrveil · Where the Stars Fell

**Fjords.** Soren in Alderwick identifies a star whose light swims against the current. Follow the lantern path over Hushwater. At the Tilted Abbey, play the same constellation on the cracked organ. Each note has a distinct glyph and a sound. Stone lantern stands support the solo route. Allies can pass the light between floes.

**Meridian.** Hadrun, Eater of Stars, circles beneath the Black Meridian. His wake predicts which floe will vanish. Strike his reflection while he dives. The watchers at the abbey relight a constellation after victory. A star map embroidered on the cloak commemorates the restored sky.

**First playable check.** Finish the organ without sound. Leave the party while carrying the lantern and verify exactly one light returns to the nearest stand. Rejoin during a dive and confirm the same safe floes and time remaining as the other players.

## Design constraints for future crossings

- Introduce stable region identifiers before adding coordinates. Existing saves resolve to the Vale. Preserve all [waystone indices and interior ranges](../../src/places.js). A chart coordinate never resolves a combat position.
- Keep one authority for each mage. Validate the crossing, party destination and combat lock on the server. Store departure, destination and a unique crossing ID in one checkpoint. A retried request resolves to that same crossing. Restore the last safe departure after an incomplete transfer.
- Use the realm clock for tide, shadow and floe schedules. Never make a player wait through a full cycle to return home. Give each landing a permanent, free route back to its departure stone. Preserve quest choices, equipment and prior Vale progress.
- Separate a mage’s permanent quest flags from a group’s encounter state. Award cosmetics once per eligible account character. A late join receives a fresh local snapshot and current encounter phase before controlling the character.
- Keep existing trade and siege ownership in the [authoritative simulation](architecture.md). A crossing during an active trade or siege must fail without changing inventory. Region subscriptions exclude remote projectiles, local effects and private loot.
- Measure both a distributed population and an entire party converging at one crossing. Re-run [capacity checks](../capacity.md) before changing any public limit.

## Verification

Run the [atlas examples](../../tests/atlas-steps.js), [browser tour](../../tests/atlas-browser.mjs) and [Eirn socket test](../../tests/eirn-network.test.js). For the two proposed crossings, turn each playable check into an executable requirement before changing simulation or saves.
