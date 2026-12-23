---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# A Bell in the Grass

Avara is open from Halion in [Lethra](lethra.md). At Kestrel Rise the wind rings a bell no one can find. Follow its sound from the roofs down through the prison, over the ravine and north to the cloth nave. The last toll gives the outline of a drowned forest. Register that outline at the loom to complete the voyage. Take the reed barge in Tarnholt to [Mireth](mireth.md).

## First visit

Take the icebreaker from Stormglass Ridge in the Vale to Skallvik in Norrveil. In Skallvik open the map and choose the ice skiff to Lethra. In Stillglass choose the kite ferry on the map. The guide walks to Halion. Returning travellers who restored the star gate can use it to skip the long walk. Board the kite ferry there. No prior story completion or payment is required. Levels 44–49 are recommendations.

In Avara, open the map and select the highlighted route. The Wind Ledger keeps the current objective, controls and chapter reward together. Read the weather above the list of routes. The Atlas in the Vale offers a separate untimed visit to each page and a timed rehearsal of each fight. A simulated partner there cannot earn progress.

## One crossing, four quests

| Stage on arrival | Stop | What changes | One-time gold and XP |
| --- | --- | --- | --- |
| 0–1 | Kestrel Rise · Against the Wind | Read Yrsa’s chart. At the west winch three pennants pull east. The contrary line lowers the prison stair. A wrong choice costs nothing. | 225 gold and up to 46,886 XP |
| 2 | The Sky Gaol · The Last Prisoner | Learn the cage and brake on the entry deck. Defeat Varro to recover the clapper. | 425 gold and up to 126,238 XP |
| 3–4 | Tarnholt · The Silent Loom | Fit the clapper at Linnet’s loom to enable the sail car in both cities. Pluck one knot, two knots and three knots. An error clears the sequence. | 345 gold and up to 87,462 XP |
| 5 | Basilica of Sails · Soundings in Air | Trim the sails and defeat Vesper. A successful participant can now read the forest tracing outside. | 790 gold and up to 267,830 XP |
| 6–8 | North end of the road, then Tarnholt | Trace the drowned forest, then register it back at the loom. The final inscription records the route to Mireth. Return by sail car and kite ferry. | Already awarded at the bell |

The four chapters grant **1,785 gold and up to 528,416 XP**, plus normal combat rewards. In order they use 2%, 5%, 3% and 8% of the [costs for levels 44, 45, 47 and 49](level-100.md). Each payment is limited to one full bar at the mage’s current level and the XP left to level 100.

The [journey](../../src/expeditions/avara/avara.js) stores the clapper and tracing in the quest stage. Neither needs an empty inventory slot. Each player keeps their own locks, knot progress and chapter payments. Returning to help another party does not pay a chapter twice.

## Wind on the road

From the landing to the Basilica the road covers 1,340 metres along the north axis. In each 120-second cycle the first 80 seconds are quiet. White pennants give 10 seconds of warning. For the last 30 seconds board either tether outside combat to travel 128 metres in six seconds. The ride crests 22 metres above the road. Once airborne the player completes the trip even if the wind falls. The covered road works throughout the cycle.

## Two live fights

Leave the harmless practice controls behind at the entrance. Meet on the arena deck before the first pull. In a pair one mage starts each exchange and the other answers. Alone, operate the leading control again when the **solo lever** appears. In a group, contribute to the mechanism or land damage in the open window to qualify for credit. Bring each player to the corresponding quest stage.

| Encounter | Sequence and seconds allowed | On a warning |
| --- | --- | --- |
| Varro · 13,800 HP | West cage 6 → east brake 4 → strike 5 | Clear the central four metres. Either winch shelters you. |
| Vesper · 15,600 HP | Starboard 5 → port 4 → starboard 4 → port 3 → strike 5 | Move onto the raised four-metre keel. The outer deck takes damage. |

A missed cue gives two seconds to find shelter and three to regroup. A missed partner reply permits a solo recovery. An empty arena resets after 45 seconds. Both encounters use [the same state machine](../../src/expeditions/timed-ward.js) as the Far Shores. The response includes the cue number to prevent an old click from operating the second identical handle. Returning wardens use their existing Abyss rigs. Their original floors, loot and progress remain separate.

## Follow the implementation

- [Travel](../requirements/DD-037-avara.md) and [the loom](../requirements/DD-038-loom.md) connect the city puzzles to saves, route guidance and passage.
- [Cooperative encounters](../requirements/DD-039-windward.md) and [the returning cast](../requirements/DD-040-steppe.md) link the two scores to animation and terrain.
- [Trace a gust from simulation to screen](../guide/avara.md) and reproduce the [release checks](../evidence/bell-in-the-grass.md).
