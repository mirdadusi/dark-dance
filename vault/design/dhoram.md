---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Dhoram · The Unstruck Bell

**Available in 0.22.0** · Recommended levels 32–37 · Solo, private parties and the Ashen Vale

[Project](../projects/velthrain.md) · [Crossing](../requirements/DD-025-dhoram.md) · [Mechanisms](../requirements/DD-026-resonance.md) · [Character detail](../requirements/DD-028-foundry.md) · [Evidence](../evidence/unstruck-bell.md)

![A bolt strikes the open deck. The roofs on either side mark safety.](../../previews/dhoram-bridge.jpg)

## Travel

From the Vale open **World Map → Orsava**. Board the barge at the Red Scar. In Orsava open the map, choose **Dhoram** and follow the route into Veyra. Use **T** or tap the freight cage. The same journey is signposted in **Atlas → The Far Shores → Dhoram**. The cage costs no scroll. Wait five seconds after combat before crossing. Approach with an equipped mage for the actual fights. Entry is available to lower levels.

The [original proposal](far-shores.md) listed travel estimates. This version uses a continuous 640 m long escarpment and two separate halls. The freight platform is at local Z = 302. A chain of markers leads north through [Karstwatch](../../previews/dhoram-karstwatch.jpg) to the cable release and the Hanging Choir. Beyond Chain Gorge the road reaches [Garn Hold](../../previews/dhoram-garn.jpg), then the Crucible. The cistern restores the shortcut in both directions. The cities are outdoor districts. The Choir and Crucible are the two explorable dungeon interiors.

## The journey

| Before | Action | After | One-time gold and XP |
| ---: | --- | ---: | --- |
| 0 | Insert Sada’s prism in Karstwatch | 1 | — |
| 1 | Release the bright cable | 2 | 165 gold and up to 16,619 XP |
| 2 | Defeat the Hollow Cantor with credit | 3 | 325 gold and up to 45,877 XP |
| 3 | Recover Torven’s fork at the rain cistern | 4 | Lifts restored |
| 4 | At the frame choose Low, High, Low | 5 | 255 gold and up to 33,292 XP |
| 5 | Defeat Inara with credit | 6 | 590 gold and up to 106,331 XP |
| 6 | Take the clapper back to Veyra in the freight cage | 7 | Journey complete |

Wrong notes clear the partial phrase. The current note is visible if sound is muted. Each player's progress belongs to that mage. The four chapters pay **1,335 gold and up to 202,119 XP** before the gold cap and ordinary monster loot. In order they use 2%, 5%, 3% and 8% of the [costs for levels 32, 33, 35 and 37](level-100.md). Each payment is limited to one full bar at the mage’s current level and the XP left to level 100.

### The three crossings

A 96-second cycle strikes the south, middle and north spans at 72, 80 and 88 seconds. Each has a two-second warning. Stand under the roof along either edge. The central strip is dangerous within 15 m of a bridge centre and less than 5 m either side of the centreline. A strike applies power equal to 18% of maximum health rounded up through the ordinary damage rules. The [bridge lab](../guide/start.md) lets a developer pause the same clock.

### The Hanging Choir

[Hollow Cantor](../../previews/dhoram-choir.jpg) · Level 33 · 9,050 base HP

At the suspended organ, station one mage at the western bell and another in the east. **West low** within five seconds, **east high** within three, then **west low** within three. Attack for four seconds. Run west during a swing. The western rope is safe. The Cantor's projectile fan gains extra notes below half health.

### Black Crucible

[Inara, Heart of the Forge](../../previews/dhoram-crucible.jpg) · Level 37 · 10,500 base HP

At the casting bed start with the **east vent** within five seconds, **west quench** within four, then **east vent** again within three. Attack for five seconds. Stand on either operating pad when the white seams erupt. Avoid the centre and the two outside seams. The projectile ring thickens below half health.

**Together.** Both mages should enter the arena before summoning. Two eligible participants require different first and second operators. The server verifies each cue. An old tap cannot count as a new one. Defeat credit requires contribution and survival in the arena. **Solo.** Start at the first control and follow the solo lever prompt for the opposite response. A missed partner handoff allows a recovery attempt. See [the score implementation](../guide/encounters.md) and [restart tests](../../tests/dhoram-network.test.js).

## Presentation and boundaries

The returning Cantor uses the Norrveil design. Inara uses the fifth Abyss design. Existing residents, knights and archers populate both routes. Sada and Torven are represented by their instruments. There is no new character slot, enemy species, currency, paid gate or account type. See the [cast](../../previews/dhoram-cast.jpg), [armor](../../previews/dhoram-armor.jpg) and [motion study](../../previews/dhoram-combat.jpg).

Start at the [plan](../../src/expeditions/dhoram/dhoram-plan.js), then read [rules](../../src/expeditions/dhoram/dhoram.js), [encounters](../../src/expeditions/dhoram/dhoram-encounters.js), [journal](../../src/expeditions/dhoram/dhoram-ui.js), [map](../../src/expeditions/dhoram/dhoram-map.js) and [art](../../src/expeditions/dhoram/dhoram-art.js). [Repository boundaries](../requirements/DD-027-repository.md) describe what the simulation is allowed to import.
