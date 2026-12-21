---
type: decision
project: '[[vault/projects/dark-dance]]'
area: World
status: active
---

# Drowned Horizon · Beyond the Vale

**Shipping scope.** The [atlas](../requirements/DD-007-atlas.md) charts three proposed expeditions. Readers can inspect all nine areas and locate their starting waystones in the Ashen Vale. Terrain, characters, quests, bosses, equipment and crossings on this page are design proposals. Each level is a recommendation within the existing level 25 cap.

## Geography and progression

A storm has uncovered three broken navigation instruments. Linn needs a bell rope to find a coast in fog, Iven can read a compass made from volcanic glass and Soren’s star chart can still locate true north. Each voyage has its own story and return route. None requires beating another continent.

| Departure in the Vale | Proposed crossing | Opening area | Interior | Final encounter |
| --- | --- | --- | --- | --- |
| Fen of Bells | Southwest by packet boat | Widow’s Sound · 16 | Orchard of Masts · 18 | Salt Cathedral · 20 |
| The Red Scar | East aboard a covered caravan barge | Cinder Steps · 19 | Kiln of Mirrors · 21 | The Inverted Court · 23 |
| Stormglass Ridge | North on an icebreaker | Hushwater · 21 | The Tilted Abbey · 23 | The Black Meridian · 25 |

The proposed sequence starts with Eirn. A pilot would connect the Fen to one beach, one inland refuge and a return boat, then test travel, rejoining and encounters before adding the other landmasses. Do not promise release dates or enable paid passage from an atlas entry.

## Eirn · The Names Below

**Coast.** A slate fishing village clings to a leaning breakwater. Kelp hangs from the roofs. At low tide the roofs become a high road over drowned streets. Ferryman Linn asks for the bell rope from his own wedding boat. Search wreck lights at Widow’s Sound, then haul the flagship upright at the Orchard of Masts. Each capstan holds its last position so a solo mage can solve the lock. A team can raise the wreck faster by splitting the work.

**Cathedral.** At the bottom of the wreck lies the choir of the Salt Cathedral. Vessa, the Brine Bride, floods a third of the nave with each toll. Water stains mark the next flood line. Ring the one bell missing from the recovered log to expose her veil. A late arrival waits on the dry gallery. Returning Linn’s ring unlocks a cosmetic salt patina for the staff. An optional second visit can recover the names of those lost below.

**First playable check.** Enter at high water and find a dry route without waiting. Interrupt the puzzle with a disconnect and restore the last capstan position. Defeat Vessa with one mage and with a mixed-level group. Each eligible character can return the ring once.

## Orsava · A Furnace for the Sun

**Desert.** The river from the Red Scar cools into glass terraces. Shaded awnings move with Iven’s caravan at the Cinder Steps. Rescue his missing guide from mirror hounds, then enter the suspended city at the Kiln of Mirrors. The copper lock opens when two adjustable mirrors focus a beam on it. Fixed mechanical stops let one mage align them in turn. Reflections replay the school of the last spell in a marked lane.

**Court.** Azra of the Second Sun inverts the court when the cage glows white. Hold a copper anchor through the inversion, then break the cage with her beam. Keep the player camera upright by moving the ceiling and floor around stable footing. A sun-etched mantle records the first victory.

**First playable check.** The shadow route stays readable at night and with reduced effects. A disconnected player rejoins on a stable ledge. An inversion cannot move an anchored player through a floor or turn a reflected attack into an extra reward.

## Norrveil · Where the Stars Fell

**Fjords.** Soren in Alderwick identifies a star whose light swims against the current. Follow the lantern path over Hushwater. At the Tilted Abbey, play the same constellation on the cracked organ. Each note has a distinct glyph and a sound. Stone lantern stands support the solo route. Allies can pass the light between floes.

**Meridian.** Hadrun, Eater of Stars, circles beneath the Black Meridian. His wake predicts which floe will vanish. Strike his reflection while he dives. The watchers at the abbey relight a constellation after victory. A star map embroidered on the cloak commemorates the restored sky.

**First playable check.** Finish the organ without sound. Leave the party while carrying the lantern and verify exactly one light returns to the nearest stand. Rejoin during a dive and confirm the same safe floes and time remaining as the other players.

## Implementation boundaries for a playable expansion

- Introduce stable region identifiers before adding coordinates. Existing saves resolve to the Vale. Preserve all [waystone indices and interior ranges](../../src/places.js). A chart coordinate never resolves a combat position.
- Keep one authority for each mage. Validate the crossing, party destination and combat lock on the server. Store departure, destination and a unique crossing ID in one checkpoint. A retried request resolves to that same crossing. Restore the last safe departure after an incomplete transfer.
- Use the realm clock for tide, shadow and floe schedules. Never make a player wait through a full cycle to return home. Give each landing a permanent, free route back to its departure stone. Preserve quest choices, equipment and prior Vale progress.
- Separate a mage’s permanent quest flags from a group’s encounter state. Award cosmetics once per eligible account character. A late join receives a fresh local snapshot and current encounter phase before controlling the character.
- Keep existing trade and siege ownership in the [authoritative simulation](architecture.md). A crossing during an active trade or siege must fail without changing inventory. Region subscriptions exclude remote projectiles, local effects and private loot.
- Measure both a distributed population and an entire party converging at one crossing. Re-run [capacity checks](../capacity.md) before changing any public limit.

## Verification

Run the [atlas examples](../../tests/atlas-steps.js) and [browser tour](../../tests/atlas-browser.mjs) for the current preview. For the proposed gameplay, turn each first playable check above into its own failing requirement before changing simulation or saves. A successful atlas test establishes only chart behavior.
