---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Drowned Horizon · Beyond the Vale

The [atlas](../requirements/DD-007-atlas.md) charts three expeditions. Eirn opened in 0.17 and Orsava in 0.18. Norrveil opened in 0.19. Levels are recommendations, independent of the [level 100 cap](level-100.md).

The [Far Shores design](far-shores.md) extends these three routes. In 0.21, the cutter in Gullwatch opens [Selka](selka.md) at levels 26–31, with Reedcross, the Drowned Mill, Highweir and Root Vault. The Atlas offers rehearsals for all six Far Shores encounters. [Dhoram](dhoram.md) opened at levels 32–37 in 0.22 via the Veyra freight cage. [Lethra](lethra.md) opened at levels 38–43 in 0.23. Take the ice skiff from Skallvik to Stillglass. The star gates connect Stillglass and Halion after the Vault.

[Avara](avara.md) opened at levels 44–49 in 0.25. Board the kite ferry in Halion. [Mireth](mireth.md) opened at levels 50–55 in 0.26 via the reed barge from Tarnholt. [Othrys](othrys.md) opened at levels 56–61 in 0.27 via the cliff railway in Yewbridge. In the Vale, open **World Map → Atlas → New Horizons** to read the three charts and try each encounter alone or with a simulated partner.

## Geography and progression

The rewards below show XP at each chapter’s recommended level. The [quest experience rules](quest-experience.md) limit each award to one current bar and the distance to level 100.

A storm has uncovered three broken navigation instruments. Linn needs a bell rope to find a coast in fog, Iven can read a compass made from volcanic glass and Soren’s star chart can still locate true north. Each voyage has its own story and return route. None requires beating another continent.

| Departure in the Vale | Crossing | Opening area | Interior | Final encounter |
| --- | --- | --- | --- | --- |
| Fen of Bells | Southwest by packet boat | Widow’s Sound · 16 | Orchard of Masts · 18 | Salt Cathedral · 20 |
| The Red Scar | East aboard a covered caravan barge | Cinder Steps · 19 | Kiln of Mirrors · 21 | The Inverted Court · 23 |
| Stormglass Ridge | North on an icebreaker | Hushwater · 21 | The Tilted Abbey · 23 | The Black Meridian · 25 |

## Eirn · The Names Below · Playable

From any Vale waystone, **Map → Eirn** selects the Fen of Bells. Board within five metres of the stone after combat clears. The boat south of Widow’s Sound returns to the Fen for free. Each crossing relocates the mage inside the same server tick. The boat does not use a scroll.

The tide runs from low to high in 72 seconds and returns in another 72. At flood, the lower mudflats reduce walking speed from 5.8 to 3.65 metres per second. Take the raised middle path to stay dry. At the two village keepers, health regenerates faster. The sailors return after the coast’s three-minute renewal interval.

| Personal quest | How to advance | First completion |
| --- | --- | --- |
| The Bell Rope | Speak with Linn, salvage the wedding skiff to the west and take the rope to Maera in Gullwatch. | 120 gold and 26,655 XP |
| Orchard of Masts | Turn all three capstans. These persist across disconnections and count for the crew. Each mage must read the raised flagship’s log. | 80 gold and 25,044 XP |
| The Names Below | Fight in the Salt Cathedral, collect the wedding ring, then return it to Linn. | 300 gold, 61,412 XP, permanent +12 max mana and an opalescent staff ornament |

**Salt Cathedral.** Start at the altar. The log names a missing bell. Ring that bell to expose Vessa for 14 seconds. The next opening moves to a different bell. A striped aisle signals an incoming flood 2.5 seconds before the hit. Her second phase shortens the interval and increases the number of rays. All mages can assist. Ring the correct bell or deal damage, then survive in the nave until her defeat for kill credit. Only readers of the log receive the quest ring. The fight resets after 45 seconds with no living mage in the nave. The altar can summon her again 90 seconds after victory. The one-time blessing cannot stack.

See [DD-011](../requirements/DD-011-eirn.md) for executable examples and the [verification record](../evidence/brine-bride.md) for test scope.

## Orsava · A Furnace for the Sun · Playable

From a Vale waystone, **Map → Orsava** selects the Red Scar. Board within five metres of the stone after combat clears. Any living mage can visit Cinder Steps and take the southern barge home for free. Speak with Glassmaker Iven to begin. The awnings move with world time. On the Glass Road, stay within four metres of the moving shade to travel at full speed. Hot sand reduces speed from 5.8 to 4.15 metres per second. Recover health beside Iven or Sada.

| Personal quest | How to advance | First completion |
| --- | --- | --- |
| Find Nima | Clear the pair of mirror hounds, speak with Nima and deliver her glass compass to Lenskeeper Sada in Veyra. | 160 gold and 42,175 XP |
| Kiln of Mirrors | Enter the west gate. Turn each mirror twice, awaken the Many-Faced One at the copper lock and defeat him. | 210 gold and 61,009 XP |
| A Furnace for the Sun | Enter the east gate. Defeat Azra of the Second Sun and carry the ember to Iven. | 400 gold, 99,557 XP and a sun-etched mantle with permanent +6 spell power |

**The Many-Faced One.** The mirrors hold their positions across restarts. Split the work or turn them alone. A reflection copies the latest Arc Bolt, Fireball, Frost Nova or Tempest. The warning fixes the spell and the lane for 2.4 seconds. Cross the stripe before impact. Subsequent casts influence the next reflection. Frost can root a mage. Strike the boss and stay alive in the arena through victory to earn credit.

**Azra of the Second Sun.** Use the glowing west anchor, then stay within 3.5 metres until the seven-second countdown ends. One mage can protect the entire party. A successful tether redirects Azra’s beam into the cage and exposes her for fourteen seconds. A missed tether damages the party. The next warning switches sides. The court turns around stationary footing. Deal damage or hold a successful tether, then survive in the arena. Each mage returns an individual ember.

**Return trips.** The encounter resets after 45 seconds with no living mage in its arena. After victory, the copper lock recovers in 60 seconds and the cage in 90. Both dungeons stay accessible and can run at the same time. Mirror hounds renew after three minutes and wait while the approach is occupied. Story payments and the mantle are permanent first completions. Repeat victories pay normal combat rewards.

See [DD-013](../requirements/DD-013-orsava.md) and the [verification record](../evidence/second-sun.md) for executable examples and test scope.

## Norrveil · Where the Stars Fell

**Fjords.** Board at Stormglass Ridge. Navigator Yrsa has Soren’s chart in Hushwater. Defeat the Rimebound Guards on the Starwake. Bring the fallen star to Torven in Skallvik for 180 gold and up to 52,294 XP.

**Abbey.** Take Skallvik’s west gate. Play Moon, Sun, Star on the organ. Each note has a distinct glyph and pitch. The group shares one sequence. An incorrect note clears it. Use the lectern to summon the Hollow Cantor. Move out of the lit aisle during his 2.5-second warning. His defeat awards 240 gold and up to 78,340 XP.

**Lantern.** Take the east gate. Carry one light from Shore to Drift, set it down and lift it again to reach North. A second player can take over at Drift. The carrier’s departure returns the light to the closest stand.

**Meridian.** Hadrun, Eater of Stars, circles beneath the Black Meridian. His wake predicts which floe will vanish. Strike his reflection while he dives. The watchers at the abbey relight a constellation after victory. A star map embroidered on the cloak commemorates the restored sky.

**Rewards.** Both fights require a living contributor inside the arena for credit. Bring the last star back to Torven for a one-time 450 gold, up to 127,157 XP and the visible Star Mantle with seven permanent spell power. All XP rewards respect the level cap at 100. Return to Hushwater’s south pier for free passage.

## Design constraints for future crossings

- Introduce stable region identifiers before adding coordinates. Existing saves resolve to the Vale. Preserve all [waystone indices and interior ranges](../../src/world/places.js). A chart coordinate never resolves a combat position.
- Keep one authority for each mage. Validate the crossing, party destination and combat lock on the server. Store departure, destination and a unique crossing ID in one checkpoint. A retried request resolves to that same crossing. Restore the last safe departure after an incomplete transfer.
- Use the realm clock for tide, shadow and floe schedules. Never make a player wait through a full cycle to return home. Give each landing a permanent, free route back to its departure stone. Preserve quest choices, equipment and prior Vale progress.
- Separate a mage’s permanent quest flags from a group’s encounter state. Award cosmetics once per eligible account character. A late join receives a fresh local snapshot and current encounter phase before controlling the character.
- Keep existing trade and siege ownership in the [authoritative simulation](architecture.md). A crossing during an active trade or siege must fail without changing inventory. Region subscriptions exclude remote projectiles, local effects and private loot.
- Measure both a distributed population and an entire party converging at one crossing. Re-run [capacity checks](../capacity.md) before changing any public limit.

## Verification

Run the [atlas examples](../../tests/atlas-steps.js), [browser tour](../../tests/atlas-browser.mjs), [Eirn socket test](../../tests/eirn-network.test.js) and [Orsava socket test](../../tests/orsava-network.test.js). The [Norrveil requirement](../requirements/DD-015-norrveil.md) covers the organ, relay and dive. Run the [socket journey](../../tests/norrveil-network.test.js) for the complete two-player fights.
