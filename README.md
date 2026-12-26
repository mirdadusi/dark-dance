# Velthrain · Characters, combat and weather

Velthrain is a dark fantasy action RPG for the browser, Android and iOS. Explore the Vale as a mage, learn one of six schools of magic and defend the cities when the blood moon rises. Play solo, invite a private party or meet other players in one persistent world.

**[Play online](https://relax.inspaired.tech/velthrain/)** · [Download version 0.31.0](https://github.com/mirdadusi/velthrain/releases/tag/v0.31.0) · [Privacy policy](https://relax.inspaired.tech/velthrain/privacy.html) · [Controls](#controls) · [Hosting](#host-online) · [Licenses and credits](#licenses-and-credits)

## Upgrade and accessibility checks · 0.37.2 candidate

Open Settings with the keyboard and change a preference. Focus stays with the menu and returns to the previous control when you go back. Core touch menus have larger close buttons. The sound toggle reports its state. Czech players now see localized scroll counts and journey numbers.

The [release decision](vault/evidence/qualification-0372.md) covers save recovery, browser updates, moderation, devices and open checks. This candidate keeps the public limit at **200**. The client version in Settings identifies the installed launcher separately from the web game.

## Characters, combat and weather · 0.37.1 candidate

Walk north from the Vale and watch the rain turn to sleet before the snow settles in. In Norrveil, the snow keeps falling as storms come and go in the lowlands. The blood moon still breaks through.

Try casting while sidestepping, then freeze a charging Mirror Hound. Watch its paws meet the slope and the interrupted bite settle when the ice breaks. Inspect the same mage in the mirror under different lights to see the softer brow, shaded eyes and raised armor trim.

During [public defenses](#world-hunts), hit a raider to earn a share of the fight. Spectators can watch without making the encounter harder. The [stage record](vault/evidence/polish-0371.md) covers the gameplay changes, visual comparisons and remaining device checks.

## Stability and performance · 0.37.0 candidate

The camera keeps its distance when you approach a wall with a clear view behind you. Scrolling the map to a focused waystone keeps its travel preview ready. Inspecting different robes releases graphics buffers when the last wearer and cache let go. Short gameplay saves can finish while you sign in or choose a mage. A longer or failed save still protects the world by blocking admission.

The current public limit is **200 simultaneous players**. This stage leaves graphics quality, saves, progression and native packages intact. Follow the [architecture guide](vault/guide/stability.md), [testing record](vault/evidence/stability-0370.md) and [continuous observation procedure](vault/design/day-observation.md).

## Finding your way · 0.36.0

When you walk into a tree, a boulder or a building, you can still see what stopped you. Turn the camera behind it and the upper part fades so you can follow your mage. The roots, rock or wall remain visible at your feet. You can move sideways or back away.

See the [camera and load checks](vault/evidence/reliability-0360.md) and [save recovery rehearsal](vault/evidence/recovery-0360.md).

## Multiplayer and world travel · 0.35.0

Enter the Ashen Crypt together to fight the same guardians. If you wait outside, you keep seeing spells on the road. Your friend still appears online in Company when their mage leaves view. **Nearby** counts the other visible, unblocked mages.

When a slow connection catches up, the server restores the current fight, gear and personal loot. A connection that stays backed up for five seconds disconnects to let you reconnect. Private parties still share their roster across doors. The public limit remains **200 simultaneous players**.

See the [network measurements and limits](vault/evidence/networking-0350.md).

## Returning to the game and exploring · 0.34.6

When you return to a magnified tab, the game checks where the controls belong before your first touch. Lift your fingers and press the stick again. Solo play pauses while the tab is hidden. In an online game, the world continues.

Changing the lighting in Settings prepares shaders for the road ahead. Highlighting a waterfall on the map prepares the elder and nearby ground without spending a scroll. See the [exploration tests and device limitations](vault/evidence/exploration-0346.md).

## Tablet controls and graphics recovery · 0.34.5

If the browser zooms while you move, the game now keeps the joystick and action buttons inside the visible area. Lift your fingers and press the stick again. For a fresh camera view, choose **Menu → Restore camera and controls**. In Czech, choose **Obnovit kameru a ovládání**. Your mage, spell layout and view mode stay in place.

Winter Crown is more transparent near water. Automatic graphics can recover from a sustained slowdown on a steady 30 Hz display. The update also reduces work on water surfaces, mist and shadows in darkness. See the [browser results and device checks](vault/evidence/viewport-0345.md).

## Crowds and combat · 0.34.4

When a group enters view, several distant characters can now appear together if their outfits are ready. Ice crowns and time dials keep all 24 pieces while taking fewer draw calls. The update also breaks up work on detailed armour, large creatures and waterfall banks. First visits can still pause.

Turn through Rookhaven's market with other players nearby, cast a signature and watch for missing equipment, late attack warnings or spells that linger. See the [comparisons and device checks](vault/evidence/combat-0344.md).

## City gates, dungeons and waterfalls · 0.34.3

The game prepares more of the next scene as you approach a door or choose a route. Turning back releases unfinished work. Caves and waterfall banks keep their existing shapes, and your graphics preset stays in place. Sudden jumps to an unvisited location can still pause.

Try the cathedral in Rookhaven, a trip into the Ashen Crypt and a return through Veilfall. Compare the first crossing with the second using **Settings → Game diagnostics → Local performance test**. See the [travel measurements and device checks](vault/evidence/travel-0343.md).

## Smaller terrain downloads and shadow memory · 0.34.2

On mobile Low, eight ground and masonry maps arrive at the resolution the game already used. Face sheets, equipment, foliage and the quality controls keep their existing detail. On Ultra, the world shadow uses 12 MiB less requested texture storage at the same resolution.

To compare presets, select the preset and restart before entering. Try a walk from Rookhaven's street to the market, rotate the camera and change the shadow setting. Check the pavement, the mage and the shadow under the same lighting. See the [measurements and remaining device checks](vault/evidence/textures-0342.md).

## City streets and combat visibility · 0.34.1

The renderer skips hidden character transforms and trims offscreen sections of buildings. A quick turn brings the current pose back immediately. The game keeps prepared character shadows ready for the first turn towards a new caster. The local mage, attack indicators, selected graphics settings and shadow quality stay intact.

To try the update, reopen the game online and check the downloaded version in Settings. Walk through Rookhaven, turn towards the market, then turn away from an enemy during an attack. Check the warning at your feet and turn back to see the attack. See the [0.34.1 comparisons and limitations](vault/evidence/visibility-0341.md).

## Smooth movement and school previews · 0.34.0

The renderer reuses terrain heights, bird paths and unchanged forest transforms while keeping your chosen image quality. Changing schools during the first portrait load can reuse the same mage. The game spaces full-resolution face uploads across frames so you can keep using the controls.

Open **Settings → Game diagnostics → Local performance test** in the world. Start measuring, return to play and revisit the panel after the slow section. Check the longest frame and compare time spent on the world, actors, effects and drawing. The additional measurements stay on your device. See the [Redmi and MacBook procedure](vault/guide/frame-time.md#measure-one-minute-on-a-tablet) and [browser measurements](vault/evidence/rendering-0340.md).

## Saving in a busy Vale · 0.33.6

The public world can keep simulating for up to four more steps while a reward is being saved. If several players are online and one file is unusually slow, the server can write the same captured data to a second file. Only one can replace the last save. If storage remains unavailable, the room pauses and retries before showing the reward. A movement update or a brief animation alone does not confirm a purchase.

See the [roadmap](vault/roadmap.md), [public delay test](vault/evidence/public-0336.md), [trade recovery](vault/evidence/economy-0336.md), [rollback rehearsal](vault/evidence/recovery-0336.md) and [two-hour trials](vault/evidence/endurance-0336.md). The [final isolated test](vault/evidence/endurance-0336.md#third-run-passed-all-720-intervals) passed all 720 intervals and restored all 200 complete characters. The first two trials missed town arrivals. The public admission limit remains 200.

## Saving while other rooms play · 0.33.5

The host can now save a quest reward, upgrade or talent choice while other rooms keep playing. The room that earned the reward waits for the save to finish. A long wait displays a pause notice. If the disk write fails, the server retries the same result and discards buffered actions. After confirmation, signing back in restores the saved progress.

The [development guide](vault/design/progress-commit.md#isolate-the-room-during-a-gameplay-write) covers recovery and remaining synchronous transactions. In a [two-hour simulation](vault/evidence/endurance-0335.md), all 200 characters matched their saved progress after reload. A [separate test](vault/evidence/isolation-0335.md#controlled-replay) kept one party playing while another room waited over four seconds for a save. The live limit remains 200.

## Realm delivery · 0.33.4

The server prepares enemy details when a player can see them. On compact connections, earning gold or upgrading armor sends the changed fields with your normal movement and combat update. A reconnection still restores the whole character. The [comparison](vault/evidence/owner-0334.md) found 7.13% less traffic in a simulated crowd and 0.26% less across twelve destinations.

The [delivery tests](vault/evidence/delivery-0334.md) now check each player separately. The public limit stays at 200. Follow the [zero additional cost policy](vault/workflow.md#zero-additional-cost) for local and GitHub checks.

The [two-hour Ubuntu run on 0.33.3](vault/evidence/endurance-0333.md) failed after a disk flush interrupted delivery for over four seconds. The candidate warns operators of a single blocking save and waits a full interval after it finishes before a routine retry. The initial pause remains an open issue.

## Saving character progress · 0.33.3

The host now saves a talent or mastery choice before you see your new stats. Repeating an unchanged puzzle hint no longer makes the whole room wait for a save. Answers that reset a sequence still count as progress. These changes apply in the Vale and private parties. Solo saves remain on your device.

The [two-hour trial on 0.33.2](vault/evidence/endurance-0332.md) passed with 200 active mages and exposed a half-second pause. See the [save comparison and restart checks](vault/evidence/checkpoints-0333.md) for what changed and how to measure the next slowdown. The live limit stays at 200.

**Updating as a tester** — Close Velthrain completely and reopen it online. The hosted game updates independently of the installed app. Check **Settings** for game 0.33.3 and web revision `B-V8SN8I`. For the Android launch fixes, use **Update** on the [Google Play listing](https://play.google.com/store/apps/details?id=tech.inspaired.velthrain) when available to your enrolled account. Keep the existing installation and stay in your current test.

**Large worlds** can now save rewards faster by reusing offline character data. The server still writes account changes in full, including a sale that pays a character who signed out. The [checkpoint and delivery tests](vault/evidence/checkpoints-0331.md) include a 200-player run on an isolated copy of the hosting environment.

**During server restarts** the host loads the existing public world before it accepts players. If that save cannot be restored, the public realm stays unavailable. Private parties and solo play remain available. See the [operator guide](vault/design/realm-ops.md#bind-and-restore).

**If a save fails during play**, the affected room pauses. Wait for the saved message, then resume play. The game holds back the reward and ignores new actions during the pause. If a brief connection loss interrupts the save, the game tries to rejoin. A longer outage may require signing in again. Solo progress stays on the device.

**To investigate a slowdown**, enter a world and open **Settings → Game diagnostics → Local performance test → Start measuring**. Resume play for up to 60 seconds. Return to that panel before leaving the world. The measurements stay in memory and are excluded from diagnostic submissions. [Reading the results](vault/guide/frame-time.md)

For operators, see [checking a realm and rehearsing a restore](vault/design/realm-ops.md), [save guarantees](vault/design/progress-commit.md) and [the 0.33 test record](vault/evidence/production-033.md). The live limit remains 200.

## Performance and responsiveness · 0.32.0

**On the road** your mage starts closer on mobile Low, with clearer cape stitching, a brighter school crest and softer light on the face. Pinch to change the distance. Trees, facades, granite and sections of ruins fade when they block the camera. See the [camera and graphics checks](vault/evidence/clarity.md). On Low, Automatic can keep a sharper intermediate resolution during moderate slowdowns. Choose **Character detail → Full** before entering to keep detailed monsters and townsfolk as well as the mage. Puddles stay calm between footsteps. Water still flows down the river and below the falls.

**Against a patrol**, watch for a knight’s opening sweep. Step clear of its circle, use Frost Nova on a flanking wraith and aim again if an archer moves while reloading. Veterans and elites in dungeons, garrisons and rift waves can now survive stronger opening spells. Level 1–2 encounters stay accessible. See the [monster audit across levels 1–100](vault/evidence/monster-coverage.md). [Combat examples and limits](vault/design/field-combat.md) · [Tablet checks](vault/evidence/field-feedback.md)

**Schools of Magic** puts activation above the gifts. At level 10, leave combat and choose your first school for free. Your gear stays equipped. The robe takes the school colors and its sigil casts the signature spell. Gifts unlock at levels 14 and 20. The Spellbook and school tabs now keep their buttons in place when you switch. Ordinary elite enemies have more health, so try combining a control spell with a damage spell.

**Settings → Game diagnostics** shows a chart of recent performance and separate menu response measurements. After a slowdown, open it before leaving the game. Choose the problem and review the exact report. You can copy it or, when the server accepts reports, consent to a single upload and keep your receipt. Closing the preview sends no report. [How diagnostics work](vault/guide/diagnostic-reports.md).

On a slower tablet, start with **Low**, **100%** resolution and **Adaptive resolution** on. **Weather effects** lets you reduce rain, snow, flashes and mist separately. In **Scene detail and performance**, choose **Reduced** for terrain or characters. If the picture looks blurry, try **Sharp image** under **Adaptive priority**. It keeps more pixels on screen and can cost frames. [Tablet testing notes](mobile/play/closed-test-feedback.md) explain how to compare runs.

Move and cast while holding the tablet in landscape. **Settings → Touch controls** lets you place spells next to Jump. The mage starts walking and raising the staff immediately online. The server confirms movement and decides spell costs, hits and rewards. Short network interruptions trigger a limited attempt to rejoin.

**Settings** shows active play time, p95 and p99 frame intervals, freezes and the web build code. Restart after selecting Low for the full lightweight scene. See the [measurements and remaining device checks](vault/evidence/responsiveness-032.md). The public limit remains 200.

Run `npm ci`, `npm run build` and `npm start` with Node.js 24 or 26 to try the checkout. Use `npm run package -- --web-only` for a local ZIP with the web game, server and sources. The download link above is the previous published release.

## Safe Return to the Vale · 0.31.0

Download [Velthrain.zip](https://github.com/mirdadusi/velthrain/releases/download/v0.31.0/Velthrain.zip). Extract it, run `npm start` in the **Velthrain** folder with Node.js 24 LTS or 26 and open [the local game](http://127.0.0.1:4177/). The [Android and iOS test clients](mobile/README.md) load the same hosted game as the browser.

- Sign out and open **Sign in → Account recovery** to create a one-time offline code while you know your password. Store it privately. Use it with your original account name to reset a forgotten password, then keep the replacement code.
- A failed save now leaves your clan and castle intact. Large realms store dormant loot more compactly. **Back up the complete world before upgrading.** Older servers cannot read schema 3. Follow the [restore procedure](vault/guide/safe-return.md).
- Character entry prepares equipped models and shadow shaders in stages. Look for an animated brass collar at Sada’s prism in Dhoram and an ornament on the questing mage’s staff. Castle and scroll notices now work in English and Czech.

See the [local test results and limits](vault/evidence/safe-return.md). Public admission stays at 200.

## Words of the Vale · 0.30.0

Choose **English** or **Čeština** at sign-in. In a journey, open **Settings → Language** and confirm **Save & return to title**. Names, places, signature spells, items and player chat stay recognizable across both languages. Each device remembers its own choice.

In a duel, cast **Frost Nova** just before a direct Arc Bolt or Fireball reaches you. It catches one shot during the first half-second. Land a counter by casting **Arc Bolt** within two seconds for 50% extra damage. Dodge explosions and extra relic shots. Press **F2** for the training ring.

City gates, dungeons and the first visible frame now prepare geometry and GPU resources in stages. The graphics controls and high-detail assets are unchanged. See [what was measured](vault/evidence/words.md) and [how to extend the language catalogs](vault/guide/languages.md). Run `npm run check:i18n` before submitting translations.

## The Cinder Ring · 0.29.0

![The Cinder Ring in the Vale](previews/cinder-ring.jpg)

**First steps** is an optional four-part guide under the map and in the game menu. Walk three metres, jump, cast and open the map. A level-one public mage with no kills can practise safely within six metres of the centre of Sanctuary. Step outside to fight monsters.

**Z** or the double chevron jumps. Time the apex to clear a low arrow or a light strike. Walk out of heavy slams and fire blasts. Use **F2** or **Menu → The Cinder Ring** to visit from the open Vale while out of combat. In the ring, tap **Duels & return** to leave. The round map and free camera still work.

To train with a friend, both enter the ring, move within 15 m, and issue and accept a challenge. You have 30 seconds to accept, three seconds to get ready and 90 seconds to fight. Health, mana and cooldowns return to their pre-duel values. There is no loot, XP or penalty in training. In a consensual field duel in the open Vale, a finishing blow marks the winner’s account for two minutes and reduces outgoing damage by 25% outside training and sieges. Decline an invitation or yield from the same menu.

**Characters.** Sign in with the first mage’s name. Choose **Choose or create a character** for up to four mages per public account, or enter normally to resume the last one. Use **Menu → Switch character** to sign out and choose again. Each mage has separate progress, gear, gold and market receipts. Friends, clan, blocks, restrictions and the limit of one active connection stay with the account. Account deletion covers every public mage. Solo journeys and private parties keep their existing saves.

**Settings** adds separate scene resolution and shadow controls. Start with 100% and automatic shadows. Try 75% for a slower device, or 125% up to the device and pixel limits. Adaptive resolution is optional. [Developer guide](vault/guide/cinder-ring.md) · [Measurements and limitations](vault/evidence/cinder-ring.md).

## Steady Stride · 0.28.0

**Menu → Settings** now shows recent frame rate, the longest frame and 3D resolution after you play. Adaptive resolution works on desktop and mobile. It lowers rendering work when motion slows and can recover to your selected tier. Try Balanced while comparing the same walk and camera turn. Turn adaptation off for a fixed tier. Ultra updates shadows every frame.

Online movement and missiles follow the space between confirmed server positions. The local view prepares common spells before the first cast, reuses geometry across equipment changes and filters fine engraving at distance. Use the [performance guide](vault/guide/frame-time.md) to reproduce a hitch and the [comparison](vault/evidence/steady-stride.md) to interpret the results. Othrys and the rest of the world retain the same cast, quests and saves.

## A Nail for the Sky · 0.27.0

![The fractured moon over the covered gallery](previews/othrys-highlands.jpg)

**Othrys is open.** Board the free cliff railway in Yewbridge, Mireth. Read Bram’s scale in [Chalkhaven](previews/othrys-chalkhaven.jpg), then take the lift into [the Falling Forge](previews/othrys-forge.jpg). Find the missing tooth on the rooftops of [Redwatch](previews/othrys-redwatch.jpg) and open [the Broken Axis](previews/othrys-axis.jpg). Levels 56–61 are recommended. A casting of the seed is available to first visitors.

When the dust rises, you have twelve seconds before [starfall](previews/othrys-starfall.jpg). Pick **Covered gallery** on the railway chart. Choose your next stop from this side to walk under the roof. The eastern road remains exposed.

Bring a friend to turn the die for Inara and catch each of Kharon’s three locks. Playing alone, use the western handle when **solo lever** appears. Both encounters have entrance controls for practice. Rehearse from the Vale under **World Map → Atlas → New Horizons → Othrys**.

[Watch the journey](previews/othrys-journey.mp4) · [Combat motion](previews/othrys-motion.mp4) · [Wardens](previews/othrys-combat.jpg) · [Armor](previews/othrys-armor.jpg)

![The six returning mages](previews/othrys-cast.jpg)

Open **Appearance** and turn a mage in portrait view to see the revised eyelids, cheek contours and gaze. Look for the changes to Bram and Soren during their conversations.

[Route and quest guide](vault/design/othrys.md) · [Engineering walkthrough](vault/guide/othrys.md) · [Checks and limits](vault/evidence/nail-for-the-sky.md)

## The Orchard Below · 0.26.0

![Lanterns over the canals in Iverfen](previews/mireth-iverfen.jpg)

**Mireth is open.** Take the reed barge in Tarnholt, Avara. For directions from the Vale see [the crossing](vault/design/mireth.md#getting-there). Levels 50–55 are recommended for combat. Look for Iona’s register in Iverfen and light the two lamps in either order. When the green spores fall, climb into the canopy for a clearer view.

[Watch the journey](previews/mireth-journey.mp4) · [Drowned streets](previews/mireth-drowned.jpg) · [Canopy walk](previews/mireth-canopy.jpg) · [Yewbridge](previews/mireth-yewbridge.jpg)

In [the Inverted Grove](previews/mireth-grove.jpg), follow the roots to find the true reflection. In [the Royal Nursery](previews/mireth-nursery.jpg), cut and bind two grafts under the throne. Bring a partner to answer each cue or use the solo lever when prompted. Practise at the dungeon entrances or from the Vale under **World Map → Atlas → New Horizons → Mireth**.

The six returning mages have softer features. Both dark elves now have light silver-grey skin. Inspect the [faces](previews/mireth-cast.jpg), [wet armor](previews/mireth-armor.jpg) and [monsters](previews/mireth-combat.jpg), or [watch their combat poses in motion](previews/mireth-motion.mp4).

[Quest and boss guide](vault/design/mireth.md) · [How the forest works](vault/guide/mireth.md) · [Checks and limits](vault/evidence/orchard-below.md)

## A Bell in the Grass · 0.25.0

![The windmill gates of Kestrel Rise](previews/avara-kestrel.jpg)

**Avara is open.** Board the icebreaker at Stormglass Ridge in the Vale, take the ice skiff in Skallvik and follow the Lethra map to the kite ferry in Halion. The voyage is free. Levels 44–49 are recommended for combat.

[Watch the crossing](previews/avara-journey.mp4) · [Walk the steppe](previews/avara-steppe.jpg) · [Ride the gust](previews/avara-flight.jpg) · [Explore Tarnholt](previews/avara-tarnholt.jpg)

At Kestrel Rise open the map, select **Yrsa’s chart** and follow the wind to the west winch. Bring the clapper out of [the Sky Gaol](previews/avara-gaol.jpg), repair the sail car and find the drowned forest beneath [the Basilica of Sails](previews/avara-basilica.jpg). A white pennant gives ten seconds of warning before the kite ride opens. The road below stays open all day.

Meet at the winches to fight Varro or at the sheets to face Vesper. A partner answers every other cue. Alone, use the same lever twice. The entrance controls let you practise without starting the fight. Open the **Wind Ledger** on the map for guidance at each step.

[Returning cast](previews/avara-cast.jpg) · [Armor](previews/avara-armor.jpg) · [Monsters](previews/avara-combat.jpg) · [Combat motion](previews/avara-motion.mp4) · [Quest guide](vault/design/avara.md) · [How the wind works](vault/guide/avara.md) · [Checks and limits](vault/evidence/bell-in-the-grass.md)

## The Moving Heavens · 0.24.0

![The moon above Stillglass](previews/heavens-night.jpg)

The [sky changes with realm time](previews/heavens-sky.mp4). From the same stretch of shore, watch [dawn over the mountains](previews/heavens-dawn.jpg), [a cloud cross the sun](previews/heavens-clouds.jpg) and [the eclipse](previews/heavens-eclipse.jpg). Moving clouds soften the direct light on the ground and water. At [sunset in the Vale](previews/heavens-vale.jpg), face west to see the last light through the city towers.

Open **World Map → Atlas → New Horizons** in the Vale. Select a numbered pin and choose **Rehearse** at either dungeon. In **Solo**, play every cue. In **Duo · simulated**, your partner takes the answering cues and you land the strike. You can practise at any level. [Othrys](vault/design/othrys.md) is the third playable crossing.

| Chart | Cities | Dungeon rehearsals |
| --- | --- | --- |
| [Avara · 44–49](previews/heavens-avara.jpg) | Kestrel Rise and Tarnholt | The Sky Gaol and Basilica of Sails |
| Mireth · 50–55 | Iverfen and Yewbridge | The Inverted Grove and The Royal Nursery |
| Othrys · 56–61 | Chalkhaven and Redwatch | The Falling Forge and The Broken Axis |

[Existing mage portraits](previews/heavens-cast.jpg) · [Armor materials](previews/heavens-armor.jpg) · [Returning enemies](previews/heavens-combat.jpg) · [Combat study](previews/heavens-motion.mp4) · [Trace one cloud](vault/design/moving-sky.md) · [Checks and limits](vault/evidence/moving-heavens.md)

## An Hour Without Stars · 0.23.0

![The lost hour on the Lethra coast](previews/lethra-eclipse.jpg)

**To reach Lethra**, choose **World Map → Norrveil** from a Vale waystone. Board the icebreaker at Stormglass Ridge. In Hushwater, select **Lethra** on the map to walk to Skallvik. Press **T** or tap the ice skiff prompt. Travel is free. Levels 38–43 are recommended.

1. In [Stillglass](previews/lethra-stillglass.jpg), read the drowned dial through Soren’s lens. Set the belfry to the hour you would see in a mirror.
2. Enter the [Vault of Parallax](previews/lethra-parallax.jpg). Turn the east moon lens, then the west sun lens. Attack the Many-Faced One during the four-second opening. Shelter west when the mirrors flare.
3. Follow White Ridge to [Halion](previews/lethra-halion.jpg). Mount the recovered lens to power the star gates. Turn the brass needle to Yrsa’s bearing and lock the ring. You can use the engravings even in daylight.
4. In the [Crown of Night](previews/lethra-crown.jpg), pass shade from east to west, then close the shutters in the same order. Strike Azra for five seconds. Shelter east during a flare. Restore the sundial, take the gate back and compare the charts on the crossing to Skallvik.

**Playing together** · Stand on opposite sides before starting a cycle. The west mage answers the east mage on each exchange. In solo play the east station has a second lever. Try either pattern in **Atlas → The Far Shores → Lethra**.

[Quest guide and rewards](vault/design/lethra.md) · [Mage portraits](previews/lethra-cast.jpg) · [Forged armor](previews/lethra-armor.jpg) · [Boss poses](previews/lethra-combat.jpg) · [Watch the 11-second motion study](previews/lethra-motion.mp4) · [Verification](vault/evidence/hour-without-stars.md)

## The Unstruck Bell · 0.22.0

![The south span in Dhoram](previews/dhoram-bridge.jpg)

**To reach Dhoram**, select **World Map → Orsava** in the Vale and take the barge at the Red Scar. In Orsava, choose **Dhoram** on the map. Press **T** or tap the freight cage in Veyra. The journey is free. Bring a level 32–37 mage for combat.

1. In [Karstwatch](previews/dhoram-karstwatch.jpg) light Sada’s prism and follow the cable. Shelter under the covered edges when a bridge flashes.
2. Enter [the Hanging Choir](previews/dhoram-choir.jpg). Ring west low, east high, west low, then attack the Hollow Cantor for four seconds. Move west during a swing.
3. At [Garn Hold](previews/dhoram-garn.jpg), recover the tuning fork, power the lifts and tap **Low → High → Low** at the frame.
4. In [Black Crucible](previews/dhoram-crucible.jpg) vent east, quench west and vent east again. Attack Inara for five seconds and wait on a control pad during eruptions. Return the clapper to Veyra.

**Co-op** works best with one mage on each control before the fight. A teammate answers the first note. In solo, use the extra lever at the first control. Rehearse either score under **Atlas → The Far Shores → Dhoram**.

[Existing mage portraits](previews/dhoram-cast.jpg) · [Armor materials](previews/dhoram-armor.jpg) · [Returning enemies and combat](previews/dhoram-combat.jpg) · [Quest and reward guide](vault/design/dhoram.md) · [Verification](vault/evidence/unstruck-bell.md)

### First time building a 3D game?

Open the [beginner guide](vault/guide/start.md) in the [Vaultbench project](vault/projects/velthrain.md). Start the local development server with `npm run dev` and open [the interactive bridge lab](http://127.0.0.1:4177/tools/learning-lab.html). Step the clock, rotate the camera and watch collision and damage in a disposable world. Follow the [architecture walkthrough](vault/guide/architecture.md) or look up a file in the [source map](vault/guide/source-map.md).

Use the [hands-on art guide](vault/guide/handcraft.md) to change a mesh, scene or spell. To compare a GLB with the existing mage, follow [the Blender and animation workshop](vault/guide/art-workshop.md) and open [the local preview](http://127.0.0.1:4177/tools/art-lab.html) with the development server running. See the [0.30.0 architecture review](vault/guide/review-030.md) and [commercial release review](vault/guide/commercial-readiness.md) before planning distribution.

![The eclipse over Reedcross](previews/selka-sky.jpg)

## Against the River · 0.21.0

**To reach Selka**, choose **Eirn** on the World Map in the Vale, board the ferry in the Fen of Bells, then choose **Selka** on the map in Eirn. At Gullwatch press **T** or tap **Board the river cutter to Selka**. The cutter is free both ways. Bring a level 26–31 mage for the fights.

1. In [Reedcross](previews/selka-reedcross.jpg), open the map and find **Linn’s soundings**. Retrieve the flood key at the tollhouse. [Floodwater](previews/selka-water.jpg) slows you on low ground every two minutes. The raised road stays dry.
2. Enter [The Drowned Mill](previews/selka-mill.jpg). Open the west inlet and have a partner drain the east pit. Attack Vessa while the ward is down. Step away from the centre when the wave flashes.
3. In [Highweir](previews/selka-highweir.jpg), repair the two-way lift with the axle and align Yrsa’s chart.
4. In [Root Vault](previews/selka-vault.jpg), cross the west ford, have a partner drop the east gate, then cross back. Attack Hadrun’s reflection. Keep to the centre during a divided wake.

**Playing solo** gives you a lever at the west station for the east action. In a group a missed handoff unlocks this lever for one retry. Survive and contribute a control or damage to earn the reward.

**Look up** by dragging upward with the right mouse button or swiping upward on open ground in either view. In landscape you can also hold **↑**. The bearing shows your elevation up to 86°. Press **Home** or tap the bearing to reset. Watch the wet hem rise on your mage’s cloak, Vessa brace into the current and Hadrun dive.

[Selka design and quest rewards](vault/design/selka.md) · [Vaultbench project](vault/projects/velthrain.md) · [Verification](vault/evidence/against-the-river.md)

![Selka in the Atlas](previews/shores-atlas.jpg)

## The Far Shores · 0.20.0

Open **World Map → Atlas → The Far Shores** in the Vale. Choose a city or dungeon, then select **Rehearse encounter** on a dungeon page. Selka opened in 0.21. Dhoram opened in 0.22. Lethra opened in 0.23. All twelve stops are playable.

| Plan | Cities | Dungeons and returning bosses |
| --- | --- | --- |
| Selka · 26–31 | Reedcross and Highweir | The Drowned Mill with Vessa and Root Vault with Hadrun |
| Dhoram · 32–37 | Karstwatch and Garn Hold | The Hanging Choir with the Hollow Cantor and Black Crucible with Inara |
| Lethra · 38–43 | Stillglass and Halion | Vault of Parallax with the Many-Faced One and Crown of Night with Azra |

In a [rehearsal](previews/shores-rehearsal.jpg), drag the boss to turn it or use the arrow keys. Start the sequence and follow each highlighted action before the bar runs out. **Solo** puts you in charge of both roles. **Duo · simulated** takes the second cue for you. Practice costs nothing and grants no rewards. Online play continues while you study.

In **Pause → Combat Codex**, select your portrait to [replay any of the five spells](previews/shores-casting.jpg) with your current gear. Toggle **½ speed** to study the timing. Previewing a locked spell leaves its unlock level unchanged.

[Six existing mage looks](previews/shores-mages.jpg) · [Monster details](previews/shores-monsters.jpg) · [Armor study](previews/shores-armor.jpg) · [Vaultbench project](vault/projects/velthrain.md) · [Expedition designs](vault/design/far-shores.md) · [Verification](vault/evidence/far-shores.md)

![Hushwater in Norrveil](previews/norrveil-hushwater.jpg)

## Where the Stars Fell · 0.19.0

Open **World Map → Norrveil** from a waystone. At **Stormglass Ridge** press **T** or tap **Board the icebreaker to Norrveil**. The crossing is free. Levels 21–25 are recommended. The southern pier in Hushwater leads home. You can play solo or share the puzzles and battles with friends.

1. Meet **Navigator Yrsa**. Follow Soren’s chart over the [Starwake](previews/norrveil-fjord.jpg). Clear the Rimebound Guards and bring the star to Organist Torven in [Skallvik](previews/norrveil-skallvik.jpg).
2. Enter **The Tilted Abbey** to the west. Play [the organ](previews/norrveil-organ.jpg) in Moon, Sun, Star order. Summon the [Hollow Cantor](previews/norrveil-abbey.jpg) at the lectern. Dodge the glowing aisle before his chord strikes.
3. Enter **The Black Meridian** to the east. Take the lantern from Shore to Drift and then North. You can pass it to another mage at Drift. Summon [Hadrun](previews/norrveil-meridian.jpg), dodge his wake and cast at his reflection while he dives. Everyone seeking credit must hurt the boss and stay alive in the arena. Return to Torven to claim the Star Mantle for seven permanent spell power.

Choose a [human, dark elf or dwarf](previews/norrveil-mages.jpg) at creation or in **Character → Appearance**. Change the lighting and turn the model to inspect [armor](previews/norrveil-armor.jpg). The live characters and [monsters](previews/norrveil-bosses.jpg) use articulated 3D models. The showcase images use staged scenes from the game engine.

[Vaultbench project](vault/projects/velthrain.md) · [Architecture review](vault/design/ADR-004-expeditions.md) · [Release checks](vault/evidence/where-the-stars-fell.md)

![The copper market at Cinder Steps](previews/orsava-market.jpg)

## The Second Sun · 0.18.0

From Sanctuary open **World Map → Orsava**. Travel to **The Red Scar**, then press **T** or tap **Board the barge to Orsava**. The round trip is free at the waystones. Any level can cross. Levels 19–23 suit the story. You can play alone, in a private party or on the public realm.

1. **Find Nima.** Meet Glassmaker Iven at [Cinder Steps](previews/orsava-steps.jpg). Follow the moving shade along the Glass Road to avoid the slow sand. Defeat the [mirror hounds](previews/orsava-hound.jpg) and rescue Nima. Take her compass north to Lenskeeper Sada in [Veyra](previews/orsava-veyra.jpg). The gold mark on the map shows your next objective.
2. **Kiln of Mirrors.** Use the west gate. Turn each mirror twice to focus the light. A party can split up and the mirrors hold their positions. Open the copper lock and fight [the Many-Faced One](previews/orsava-kiln.jpg) beyond it. Watch the lit lane for the returning spell. Each mage should land a hit and survive inside the arena.
3. **A Furnace for the Sun.** Use the east gate of Veyra. Approach the solar cage to summon [Azra of the Second Sun](previews/orsava-azra.jpg). One mage must activate the glowing anchor and stay beside it until the court turns. Strike during the 14-second opening and watch for the opposite anchor. Survive in the arena after attacking or holding an anchor for credit. Bring the ember back to Iven for the Sun-etched Mantle and **+6 spell power**.

![The two playable dark elf mages](previews/orsava-elves.jpg)

Choose **Human** or **Dark elf** when creating a woman or man. Use **Character → Appearance** to change an existing mage, turn the model and inspect [armor](previews/orsava-armor.jpg) in three lighting conditions. Lineage affects appearance only. Older mages start as human. Compare [human mages](previews/orsava-mages.jpg), [Orsava’s keepers](previews/orsava-keepers.jpg) and [the two bosses](previews/orsava-bosses.jpg). The high-detail [face textures](ARTWORK.md) and live animated models are separate stages of the rendering process.

[Orsava routes and rewards](vault/design/continents.md) · [Vaultbench scenarios](vault/requirements/DD-013-orsava.md) · [Test record](vault/evidence/second-sun.md)

## Earlier releases

![The road to the Salt Cathedral across the Orchard of Masts](previews/eirn-ship.jpg)

## The Brine Bride · 0.17.0

At the Sanctuary, open **World Map → Eirn**. Take the waystone to the Fen of Bells and use **T** or tap **Board the ferry to Eirn**. Crossing is free. Any level can visit. Levels 16–20 suit the coast. The same island is available in solo, private parties and the public realm.

1. **The Bell Rope** begins with [Linn](previews/eirn-journal.jpg) in [Widow’s Sound](previews/eirn-dock.jpg). Search his wreck west of the lighthouse and bring the rope to Maera in Gullwatch. Open the map for walking directions, the journal and time to the next high or low tide. The central path stays dry.
2. **Orchard of Masts** has three capstans. Split up or turn them alone. They hold in place, even after rejoining. Watch for the [drowned crew](previews/eirn-crew.jpg). Once the flagship rises, each mage should read the log.
3. **The Names Below** starts at the altar of the [Salt Cathedral](previews/eirn-court.jpg). Ring the missing bell. Its light turns gold and [Vessa](previews/eirn-bride.jpg) becomes vulnerable for 14 seconds. Watch the three aisles. Move off the stripes before the water rises. To earn the ring, read the log, ring the correct bell or land a hit and survive in the nave. Take the ring back to Linn for [the salt blessing](previews/eirn-blessing.jpg) and 12 extra maximum mana.

![Two mages face Vessa as the west aisle floods](previews/eirn-vessa.jpg)

Inspect the [updated faces](previews/eirn-mages.jpg) in **Character → Appearance**. Vessa’s veil, the sailors and staff ornaments use live 3D geometry. The illustrated journal has a photographic treatment. The playable models retain a sculpted appearance.

**[Level 100](previews/level-100.jpg)** adds 14 mastery milestones in total and 99 talent points. Combat uses a fourfold multiplier on a level-scaled reward. Your saved level and fraction of the current XP bar carry over when you enter each character. Clear the Crown of Winter and reach 25 to open its optional level-scaled encounter. See the [XP curve](vault/design/level-100.md) and [Eirn specifications](vault/requirements/DD-011-eirn.md).

![A mage faces the undead at the ritual circle](previews/drowned-horizon.jpg)

## Drowned Horizon · 0.16.0

Open **Menu → Combat Codex**. Choose a mage or one of the three guards, switch from the [portrait](previews/vale-codex.jpg) to the live model, rotate it and play the action at half speed. Watch a knight shift weight behind the shield or interrupt a spell mid-cast. **C → Appearance** lets you inspect [your armor](previews/warden-armor.jpg). The still portraits aim for photographic detail. The [live characters](previews/ashen-guard.jpg) use sculpted, articulated models.

Outdoors, open **World Map → Atlas** for the [sea chart](previews/sea-chart.jpg). Explore nine charted stops across Eirn, Orsava and Norrveil and find each departure point in the Vale. Read the [expansion design](vault/design/continents.md) for the routes, bosses and quests. Eirn opened in 0.17 and Orsava in 0.18. Norrveil opened in 0.19.

The public limit stays at **200 simultaneous players**. The highest passing one-minute encrypted test was 450. Delivery fell below target at 500. See the [capacity measurements](vault/evidence/drowned-horizon.md) for the 1,000-player result and test conditions.

![A knight winds up a strike during the eclipse](previews/iron-vigil.jpg)

## Iron Vigil · 0.15.0

Try **C → Appearance**. Use **Portrait** to compare [both mages](previews/iron-faces.jpg) under the three lights. Turn the model to see the eyelids follow the curve of the eye and watch the highlights move across the cheek and hair. Switch to **Armor** to inspect [rolled edges, rivets and jeweled crests](previews/iron-armor.jpg). The staff moves out of the inspection view. Return to the full figure to see your weapon.

Face [an archer, knight or wraith](previews/iron-warband.jpg) in landscape view. Watch the bow limbs flex on the draw and the knight brace before the swing. Freeze an enemy mid-attack or interrupt one of your own spells. The transition begins from the pose you can see. The server still decides when a hit lands. The figures are procedural, with visible sculpted forms at close range.

The public world keeps its **200-player limit**. At 1,000 active players, the encrypted host test measured 97.9% world speed but only 2.58 updates per second for the slowest clients. The [release measurements](vault/evidence/iron-vigil.md) cover the clock, network delivery, login and reload. The server now shares nearby scene data, keeps each hero’s private changes separate and repays short delays in fixed simulation steps.

### Develop with Vaultbench

Open this folder in VS Code and select **Vaultbench → Projects → Velthrain**. Start with the [requirements](vault/projects/velthrain.md), [architecture](vault/design/architecture.md) and [specification, behavior and test workflow](vault/workflow.md). Save a requirement and use **Terminal → Run Task → Velthrain · Run open requirement**. The runner reads the examples directly from Markdown. Use `npm run check:vault`, `npm run test:bdd` and `npm test` to validate the whole change.

![Facing the undead across the Sanctuary at sunset](previews/veil-of-ashes.jpg)

## Veil of Ashes · 0.14.0

Open **Character → Appearance** by tapping the portrait or pressing **C**. Inspect the face, armor or full figure of your current mage. Drag the model to turn it, or focus the preview and use the left and right arrows. Compare your gear under Studio, Dawn and Forge light. Zoom reaches 155%. Only the mage choice is saved when you apply. You keep your equipment, level, spells and school.

- [Armor under dawn light](previews/armor-study.jpg) shows the live character model. Look for embroidered folds, engraved metal, individual locks of hair and changes in skin texture.
- [The elite warband](previews/warbands.jpg) shows the new helmets, horns and trophies. Watch a bow bend on the draw and relax as the arrow leaves. Melee attacks now carry through the hit and feet adjust to uneven ground.
- [The river during the eclipse](previews/eclipse-river.jpg) shows reflections in the deeper pools. Switch to landscape view to see how changes in the sky affect rock faces, pine boughs and the water.

For hosts, the [capacity measurements](#test-scope) cover both direct connections and encrypted WebSockets through Caddy. Set the concurrent login limit independently of the number of characters stored.

![Kharon, the Underking, in the final chamber of Embervault](previews/underking.jpg)

## Reign of the Underking · 0.13.0

At the Sanctuary press **M** or tap the minimap. Travel to **Ashen Crypt**, reopen the map at the gate and choose **The Pearl Ossuary** under **Lower floors**. A new mage can enter immediately. Level 4 is recommended for the first descent. You can also take the stair beyond the original dungeon lord.

| Dungeon | Lower floor | Suggested level | Lord |
| --- | --- | --- | --- |
| Ashen Crypt | I · The Pearl Ossuary | 4 | Vesper, Bell of Tides |
| Ashen Crypt | II · The Mirror Reservoir | 6 | Liora of the Black Lake |
| Ashen Crypt | III · The Sunken Court | 8 | Orren, the Drowned King |
| Embervault | I · The Chain Foundry | 9 | Varro the Gaoler |
| Embervault | II · The Blood Furnace | 11 | Inara, Heart of the Forge |
| Embervault | III · Seat of the Underking | 14 | Kharon, the Underking |

Choose an objective on the floor map to walk there. A fight interrupts the guide. Defeat the guards, then press **T** or tap the prompt at each of the two seals. The seals heal the group and replenish mana. Use the northern dais to awaken the lord. Watch for changing volleys at 68% and 34% health. The camera returns to you before combat begins. Reduced motion keeps the camera under your control.

Stay alive within 26 steps of a defeated lord to earn your first-clear bonus. Each Ashen Crypt floor grants 5 maximum mana, each Embervault floor 2 spell power. The third floor also grants Tideweave armor or the Dawnspike staff respectively. Each victory unlocks a permanent shortcut from the gate. The encounter resets on a new visit after two minutes if the floor has emptied.

![An armored mage duels Vesper during Blackwater](previews/vesper.jpg)

**Life in the Vale.** Look for 14 new residents working shifts in Rookhaven and Alderwick. Talk to them near their stalls and workshops. Unleash Frost Nova near crates and casks or aim a spell at a dungeon urn. The blue urns restore up to 8 mana. Everyone sees the same objects break and return after two minutes.

**Your mage.** Armor and staves change as you equip and temper them. Watch the shoulders, gauntlets and staff head. Combat now includes planted feet, weight shifts, casting follow-through and reactions to impacts.

## Rifts of the Vale · 0.12.0

![Orven raises his axe in the Lantern Scar](previews/rifts-lantern.jpg)

At Sanctuary, press **N** or tap **Rifts** below the minimap. Choose **Lantern Scar → Walk to the rift**. Combat or manual movement stops the guide. Follow the arrow or reopen the journal after the fight. At the gate use **T → Open rift**. On a controller, use **Menu → Rifts & Spell Marks** and **A** to interact.

Two waves guard each boss. Stay alive inside the ring and help fight to recover full health and mana between waves. This recovery starts at Briar Maw and also applies at Lantern Scar on repeat journeys. Dodge the glowing circles before the countdown ends. Bring friends or fight alone. Every eligible player who damages a rift enemy and finishes alive inside the ring earns a personal reward. If everyone retreats or falls, the encounter resets. A sealed rift reopens after 60 seconds of world time. Repeat clears pay a quarter of the gold and XP, rounded down.

| Rift and nearby waystone | Boss | First reward | Spell mark |
| --- | --- | --- | --- |
| Lantern Scar · Sanctuary · Lv. 1 | Orven the Bellkeeper | 35 gold, 31 XP | **Cinderwake** · Blink then Fireball launches two additional flames, each at 40% power. |
| Briar Maw · Hollowpine · Lv. 7 | Sythra the Thornweaver | 120 gold, 3,307 XP | **Briar Volley** · Frost Nova then Arc Bolt fires five projectiles that can shatter ice. |
| Crown of Winter · Frostvein Pass · Lv. 14 | Veyrith the Pale | 300 gold, 22,425 XP | **White Silence** · Tempest then Blink freezes enemies at your destination and restores 18 mana. |

Your first mark equips automatically. Use **N** or **Spellbook → Rift marks** to change it outside combat. Cast the first spell, then use the highlighted spell within **five seconds**. Casts cost their usual mana. The mark works in the wilderness and dungeons. It switches off during clan sieges. The unlock and your selection persist across sessions. A partially cast combo ends when you leave.

![A view of the Briar Maw gate](public/assets/rift-1.jpg)

## Mobile play and realm safety · 0.11.0

- In the Android and iOS 0.11 apps, open **Settings → Device settings & haptics**. Set graphics, sound and combat feedback. See the [device guide](mobile/native.md) for hardware checks. Touch devices can adjust scene resolution during combat. Turn off **Adaptive resolution** to keep a fixed detail level.
- Pair a standard controller supported by your browser or web view. Press a button, release it and open the **Controller guide** in Settings. Use the left stick to move and the right stick to look around. **RT** casts Arc Bolt, **A** interacts and **Menu** pauses or goes back.
- Open **Friends → Privacy & safety** for chat and invitation controls. Use **Report** beside a message or player to send a private report. Blocking also hides that player’s messages. Server operators should monitor the [private review queue](src/server/MODERATION.md).
- Read the [privacy information](https://relax.inspaired.tech/velthrain/?privacy=1). To remove all public mages on this account, use **Settings → Privacy & safety → Delete public account** or the [web deletion page](https://relax.inspaired.tech/velthrain/?delete=1). You need your password. This permanently deletes the public account, including equipment, progress, social links, listings and related reports. Private parties and solo saves remain separate.

## The Long Roads · 0.10.0

![A mage approaches Castle Veyr in the rain](previews/long-roads-veyr.jpg)

Pick **Woman** or **Man** at creation or open **C → Appearance** at any time. Rotate the model and switch between face and full-body views. Appearance is cosmetic. Existing mages keep their levels, gear, spells and progress.

Explore a world spanning 688 units on each axis, four times the previous area. **M** opens the atlas. Scroll the destinations to find the four new waystones. Look for branching roads, drifting weather, amber groves, red cliffs, reeds and distant ridgelines that shift as you travel. Birds cross the landscape in irregular groups and shelter during storms.

### Oaths of the Vaults

Open **J → Vaults**. Choose **M → Rookhaven** and walk to Saint Orra’s Cathedral for the first quest, or travel to the gates of either castle. **T** opens the door. Inside, **M** shows the chambers and offers walking directions outside combat. Follow the gold marker and press **T** at each glowing seal.

| Location | Suggested level | Story | Guardian |
| --- | ---: | --- | --- |
| Saint Orra’s Cathedral | 5 | The Choir Below | The Voiceless Cantor |
| Castle Veyr | 8 | The Traitor’s Standard | Sir Halven the Forsworn |
| Sunspire Keep | 13 | A Debt of Sunlight | Aster, Keeper of Noon |

![The central aisle and stained glass at Saint Orra’s](previews/long-roads-nave.jpg)

Each location has four clues. Awaken the guardian at the Hall of Oaths and descend into the undercroft. Nearby party members who have completed the ritual share credit for the kill. If the guardian falls while you are away, return to the hall to awaken it again.

Choose **Mercy** in the west cell for 15 extra maximum health or **Power** in the east for 3 extra spell power. Each choice is permanent for that quest. Return to the hall to claim your boon, gold and experience. Each mage keeps their own choices. The two castle thrones still have separate ownership and siege objectives.

![Aster and the Sunspire guard below the stairs](previews/long-roads-vault.jpg)

Older saves migrate once. Mages resting at the former gates move with their destinations. Solo progress stays in this browser or mobile client. Public progress stays with your account. Hosts upgrading an existing deployment should back up world files before starting this version and ask players to reload open tabs.

## Run locally

Use Node.js 24 LTS or 26 and a browser with WebGL 2. For the ready-to-play **Velthrain.zip**, extract it, open the **Velthrain** folder in a terminal and run `npm start`. For a Git checkout or GitHub's automatic source archives, use the following commands in the project directory.

```sh
npm ci
npm run build
npm start
```

Open [the local game](http://127.0.0.1:4177/) and keep the terminal running. Local accounts are separate from those on [The Ashen Vale](https://relax.inspaired.tech/velthrain/).

### Build storage

Run `npm run clean:preview` to see which generated captures qualify for removal. `npm run clean` applies the rule. Before each build the same check trims screenshots and recordings directly under `test-results/`. Files younger than six hours stay, even when over budget. Older files outside the newest 32 MiB expire, as do all captures older than seven days. After 24 hours, abandoned Vite config files and matching temporary dependency builds also qualify. The current dependency cache stays in place. The build stops below 512 MiB of free space. Rebuilding replaces `dist/`. Packaging replaces one local release archive and removes its staging directory on exit.

This cleanup excludes previews, Git history, releases, keys, world files, accounts, browser data and hand-written diagnostics.

## Licenses and credits

The original Velthrain software is released under the [MIT License](LICENSE). [M.I.R.D.A.](PHILOSOPHY.md) explains the project's philosophy and adds no license conditions.

The [third-party notices](THIRD_PARTY_NOTICES.md) list the shipped libraries, fonts, textures, development tools and platform dependencies. Included works keep their own terms. See [ARTWORK.md](ARTWORK.md) for asset provenance. You can also read the notices in the release build under **How to Play → Licenses & credits**.

## Play on a phone

Use the same Ashen Vale sign-in in a browser, on Android or on iPhone and iPad. Leave the game before switching devices. Your public mage, school, quests, equipment and friends travel with your account. Solo saves and private-party return keys are local to the app or browser.

- [Open the game](https://relax.inspaired.tech/velthrain/) on your phone. On an iPhone use Safari’s Share menu to [add the game to your Home Screen](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/27/ios/27). On Android use [Chrome’s Install option](https://support.google.com/chrome/answer/9658361?hl=en&co=GENIE.Platform%3DAndroid).
- The [mobile build guide](mobile/README.md) covers the test APK and Xcode project. The Android and iOS apps display the live game through their system web views. Both need an internet connection and WebGL 2. The Apple simulator app is for Apple Silicon Macs. Installing a device build requires signing it with your team.

## Choose a school

Open **C → Schools of Magic** or press **Y** to preview all six robes on your own mage. At level 10 choose your first school free. At levels 14 and 20 choose one permanent gift from each pair. A change costs 500 gold at any outdoor waystone, outside combat. Learned gifts remain with their original school.

Press **X** or tap the glowing sigil beside the spell bar to invoke your signature spell. It costs 45 mana, recharges in 22 seconds and is disabled in clan sieges. Blood magic also spends health.

| School | Signature | Effect |
| --- | --- | --- |
| Pyromancer | Meteor Choir | Repeated explosions around nearby enemies |
| Cryomancer | Winter Crown | A wide ring of ice that interrupts attacks |
| Necromancer | Pale Host | Twin spirits that pursue enemies with waves of bolts |
| Stormcaller | Forked Heaven | Chained lightning between visible enemies |
| Blood Mage | Crimson Pact | Trade a share of your life to drain it from your enemies |
| Chronomancer | Borrowed Hour | Halt foes, reset spell cooldowns and restore mana |

## A day in the Vale

Press **H** or tap the clock for weather, world events, directions and rumors of treasure. One day takes twelve minutes while playing. Rain, fog, snow, thunder and the blood moon follow the realm clock. Look for deer in the woods and ravens overhead.

- **06:00–19:00** The Wayfarer sells potions and Passage scrolls west of Alderwick market. The wagon leaves at 11:30. Rescue it from an ambush between noon and 15:00 to bring it back early.
- **18:00–22:00** Townsfolk gather in the Lantern Inn and Silk House before retiring. Look for them in the streets again at 05:30.
- **21:00–midnight** The blood moon strengthens outdoor attacks by 20%. Rookhaven and Alderwick come under attack on alternate nights. Clear the gate before midnight. Nearby defenders earn extra gold, XP and a scroll if they have room.
- Find three hidden caches near the wilderness waystones. Open each with **T**. The Hollow Road then connects the Lantern Inn and Silk House. Look for it on the indoor map.

## Follow the river

1. At Sanctuary, press **M** or tap the minimap. Choose **Veilfall** on the world map. Use **T** beside Elder Neris and accept *A River Without a Voice*. The first chapter is safe at level 1.
2. Follow the directions to the pool at the foot of the waterfall. Use **T** to gather water and return to Neris. Choose **Claim & continue**. Press **J → Elder Tales** to see your next objective and its reward.
3. At levels 5–7, enter **The Glass Hollow** beside the falls. Use the floor plan to find both mirrors. Turn them, dodge Istriel’s rings of shadow and ring the deep bell behind her throne. Leave by the southern entrance and return to Neris for **River’s Grace**, which restores an extra 1.5 mana per second.
4. Travel to **Wyrmwater** to help Elder Thane. The enemies in **Cinderdeep** start at levels 14–16. Strike both anvils, evade the Cinder King’s double volleys and quench the first forge. Thane grants **Forgeheart**, a permanent 9 spell power.

Guardians return after three minutes. During that truce, any mage who has awakened both side relics can use the northern shrine. Nearby allies share kill rewards, and each mage keeps their own quest record. The level ranges above apply to the first journey.

## Path of the Mage

Press **C** and select your rank to inspect all fourteen mastery choices. At levels **4, 8, 12, 16, 20, 25, 30 and every ten levels through 100**, choose one of two permanent bonuses. Returning mages can choose any ranks they have already reached. Mastery is separate from the talent point earned at each level.

Every step costs more XP than the last. The [level table](vault/design/level-100.md) follows the High Five totals through level 85. Each of the final fifteen steps costs 20% more than the last, rounded to the nearest point. Level 25 takes 2,118,876 XP and level 100 takes 267,762,245,970 XP in total. The HUD uses a percentage for large amounts. Open your rank to see exact figures. Normal enemies three or more levels below your mage award less experience. Higher enemy ranks pay more, and bosses retain their full value.

## Your first city visit

1. At Sanctuary, press **M** or tap the minimap. Choose **Rookhaven** at the top and select **Saint Orra’s Cathedral**. Your mage travels to the market for free and walks to a glowing diamond. Use **T** or the on-screen prompt to enter.
2. Open **M** inside. Select **Sister Elian** to walk down the aisle. Talk with **T**. Ask about Saint Orra, then accept **A Light for the Lost**.
3. Select either shrine or the high altar on the floor plan. Use **T** at each to light its candles. Return to Sister Elian for gold, experience and a potion. When your pack is full you get extra gold instead of the item.
4. Choose **South exit** on the map, then use **T** to leave. Select **Alderwick** on the outdoor map and choose **Meridian Observatory**. Soren needs the star chart, prism and telescope in that order.
5. Press **J** and choose **City stories** to review all six quests and the objectives you have finished. The original **Village oaths** still award legendary sets.

| City | Door | Resident | Story |
| --- | --- | --- | --- |
| Rookhaven | Saint Orra’s Cathedral | Sister Elian | Light candles for the missing boats. |
| Rookhaven | Lantern Inn | Calder | Carry a family recipe to his sister in Alderwick. |
| Rookhaven | Rookhaven Scriptorium | Iona | Recover two seals from Hollowpine patrols. |
| Alderwick | Meridian Observatory | Soren | Find a star missing from the chart. |
| Alderwick | The Silk House | Linnet | Recover two names from Rookhaven’s records. |
| Alderwick | Brass Workshop | Bram | Take rubbings from the two ward circles in Embervault. |

Seven more people walk the streets. Speak to them as they pass to hear a local story and ask for directions. Only the six entrances with glowing diamond signs open in the two cities. You can also walk to each door yourself. Move, cast, open a menu or use **Stop walking** to cancel a guided walk. Between cities, the guide uses the free market waystones. In the wilderness, return to a waystone first. In a building, leave via the south door before heading to another address.

Mages can meet inside the same hall. Each player accepts quests, uses the instruments and earns rewards independently. Nearby companions can share credit for the hunt in Hollowpine. Earlier saves begin with six available city stories and keep existing equipment, oaths, waystones, accounts and world progress.

## Camera and combat

Shared characters start in landscape view. Solo and private games start overhead. **P** and the mountain button switch cameras even mid-fight. This browser remembers the shared and local view choices separately. You can fight, loot, use the map, trade and chat in either view.

- Drag with the right mouse button, middle mouse button or Shift + left button. Move horizontally for a full turn and vertically to tilt. In landscape view the arrow keys also turn and tilt the camera. **Home** or a click on the compass bearing faces north and resets the tilt.
- Press **W** to move where you are looking. Aim at the body of a monster, click the left button for Arc Bolt or the right button for Fireball. Holding a spell repeats it. Hold **1** to auto-target nearby enemies. A red chevron warns of an attacking enemy outside the frame.
- For a clear view of the scenery press **U** outside combat. Press it again or **Esc** to restore the controls. Combat brings them back automatically. Look north at the eclipse and south for the ruined citadel.
- On touchscreens swipe on the world to rotate, move with the stick, tap an enemy or hold a spell for automatic targeting.

## Join the public realm

1. Open [The Ashen Vale](https://relax.inspaired.tech/velthrain/). Choose **Create account** and review the realm rules. Pick a unique public mage name of 3–16 characters, starting with A–Z. Use letters, digits, underscores or dashes. Use a unique password of 12–128 characters and keep it somewhere safe. No email is collected. While you still know your password, sign out and choose **Sign in → Account recovery → Create new code**. Enter the original name and current password. Keep the one-time code somewhere safe offline. It appears once and replaces any previous code. To change a forgotten password, sign out everywhere, choose **Use saved code** and enter the original name, code and new password. Save the replacement code and sign in again. Without either your password or a saved code, self-service recovery is unavailable.
2. Share the same URL with friends. Everyone who signs in meets in one world. The welcome screen shows the online count and the configured login limit. No invitation code is needed. A new mage starts at level 1. Each account holds up to four mages and can play from one device at a time.
3. You start at the Sanctuary. Press **O** for **Friends & Realm**. Find a mage by name even when they are offline, or choose **Realm** to see who is online. A friendship begins when the other player accepts. The panel shows levels, presence and current destination. You can remove friends or block chat, friend requests, new trade invitations and market listings from a player.
4. Press **Enter** to type in chat. Select **World** for everyone online, or join a clan with **G** and choose **Clan**. Only current members receive clan messages. Clans have open enrollment. Recent chat is held in memory. Reported messages can be kept for review for up to 30 days. Keep personal information out of chat. Press **Esc** to stop typing. On a phone tap the speech bubble.
5. Press **L** outside combat to open the marketplace. Browse or filter listings, select a lot, review the total gold price and confirm. To sell, choose **Sell**, select spare equipment, scrolls or potions, then enter a quantity and a total price. The market holds your goods for seven days. Up to six listings or returns are allowed per seller. Gear keeps its forge rank. Gold arrives even if you are offline. **My listings** shows your last three sales and lets you cancel or collect unsold goods. If a return would overflow your pack, it waits here. For immediate two-way trades, press **V**.
6. Open **M** at the Sanctuary and select **Frostvein Pass**, **Hollowpine** or **Rimewatch** to see the new country. Near each stone you can travel again for free. The wilderness beyond the landing has high-level patrols. For a gentler first visit, choose **Rookhaven** and walk west to Cathedral Close.
7. Use **Esc → Sign out**, then **Sign in** on any device to return to the same mage. Only the name is remembered by the game on that browser. Public accounts, private party keys and solo saves are separate.

### A first expedition

From the Sanctuary, open **M**, select **Ashen Crypt** and press **T** at the entrance. Meet at the crossroads and open **M** inside for a floor plan. You can head straight north or take down the ward keepers first. The west keeper reduces the lord’s attack damage by 30% when defeated. The east keeper makes the lord take 35% more damage. Each keeper pays nearby mages an extra 60 gold. Stay within 25 steps for public boss rewards. After defeating the lord, use **T** at the return rift or leave through the south entrance.

| Dungeon | West keeper | East keeper | Final boss |
| --- | --- | --- | --- |
| Ashen Crypt | Sister Hush | The Bell Keeper | The Bone Prior |
| Embervault | The Kiln Saint | Vorr the Smith | Lord of Cinders |

Each dungeon has 3,432 square units of walkable floor, up from 1,248. The public realm repopulates dungeons two minutes after a lord falls. The Warden and seals begin a new cycle three minutes after his defeat. Players cannot reset everyone else’s world. The calendar continues when the realm is empty, with fights suspended until someone returns.

## Create a private party on inspaired.tech

Open [Velthrain multiplayer](https://relax.inspaired.tech/velthrain/?online=1). Choose a name and **Create Party**. Click the party code under your portrait and **Copy link**. Share that full invitation privately. A friend opens it and selects **Join**. Meet at the Sanctuary, then press **V** to trade or **G** to found clans.

The game page is available to anyone with its address. New private worlds require an invitation or a private mage key to enter. You can play independently of the original creator. Each browser remembers its own mage. Use **Private Party → Resume** when you return, or choose **Save mage file** in the party panel before changing devices. Never share your mage file. The online host uses separate saves from solo play and the Mac launchers. It allows up to six new worlds per visitor address per hour.

## Optional temporary host on a Mac

1. On the host Mac, double-click **Host Friends Online.command**. This publishes the game through a [Cloudflare Quick Tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) for a playtest. On first use the launcher offers to [install cloudflared using Homebrew](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/downloads/). The host Mac must stay awake with the Terminal open. The game itself listens on loopback port 4180.
2. Keep the host link in Terminal private. In the browser choose **Create Party** or resume a saved mage. Click the party code under the portrait and **Copy link**. Share that full link privately with trusted friends. The public address exposes the game client. Only the host can create worlds in this mode. Anyone with a complete invitation can join its world, subject to player limits.
3. Friends open the invitation in a WebGL 2 browser. Each new player enters a name and clicks **Join**. Meet at the Sanctuary. Choose **V** to trade or **G** to create competing clans.
4. **Each player should save a private mage file.** Click the party code and **Save mage file**. This file contains the key to your character. Anyone with it can control your mage. Keep it separate from invitations. Gear, gold and levels live on the server, so the file stays current without another download.
5. Press Control-C in Terminal to stop sharing. When the host restarts this launcher, the server restores its saved worlds and receives a new address. The host chooses **Resume** and sends a fresh party link. Returning guests open that trusted link and choose **Restore mage file** before joining. The same browser at the same address also offers **Resume**. A mage can be connected only once.

The temporary address lasts only for the current host session. For a stable address, use the inspaired.tech game above or see [Host online](#host-online). Each launcher has its own save directory. A world created on 4177 stays local.

## Start on macOS

Double-click **Play Velthrain.command**. Leave its Terminal window open during play. The game runs at [127.0.0.1 on port 4177](http://127.0.0.1:4177). You can also run `npm start` in the project directory and open that link.

Use Chrome with hardware acceleration for the tested experience. The game needs WebGL 2. Lower the graphics setting if frame rates drop on a high-resolution display. The audio starts with your first interaction. The release ZIP includes the built client and the WebSocket server dependency. Install Node.js separately.

## Your first hunt

Choose **Play solo** on the realm screen or close it and select **Begin Journey**. Your mage appears inside the glowing sanctuary. Hold **1** to send Arc Bolts toward nearby enemies. Follow a road and collect the first drops by walking over them. A better staff or mantle equips automatically. You can switch back to any item you own.

Defeat every guardian at Thorn Abbey, the Drowned Choir and Cinder Hollow, in any order. The three gold diamonds on your map mark the seals. The first seal awards the Spire of Rime staff, the second Witchmail armor and the third the Nightfall staff.

The Warden appears at the Black Spire in the north. Move out of red circles before they erupt. Use Blink to dodge volleys and save Frost Nova for the reinforcements. Victory awards the Shroud of Stars. In solo and private parties, **Next Journey** restores the enemies four levels stronger and keeps your mage and gear.

At each level you can spend a point on Arcana for damage, Vitality for health, or Focus for mana and regeneration. Each path has eight ranks through level 25. An extra rank opens at every even level from 26 through 100, for a maximum of 46 per path. Allocations are permanent for that profile. The default solo name is Vael. Rename your solo mage in Settings.

## World Hunts

In the public Ashen Vale, land a hit on any raider during the caravan ambush or city defense. From that hit onward, stay alive and within 25 metres of each defeated raider for kill credit and loot. Stay within 22 metres of the final raider for the completion bonus. You can share the win even if another mage lands the final blow. Each attack starts with a fresh list of defenders. Private parties still share rewards by proximity.

Click the clock below the minimap or press **H**. Check each boss’s level and spawn time. The countdown gives minutes and seconds of play until the next appearance. The clock runs from dawn through daylight, dusk and night. A full day takes 12 minutes of simulation time. A new game starts at 06:45.

| Time in the Vale | Boss | First journey | Hunting ground |
| --- | --- | --- | --- |
| 08:00 | Ashwing | Level 3 | Eastwatch |
| 16:00 | Mire Queen | Level 6 | Mistfen |
| 00:00 | Nightglass | Level 9 | Starfall Pass |

A living boss stays on the map until slain. Defeated bosses return at their next daily time. At midnight, defeated outer patrols return to unoccupied posts away from players. The main Warden and dungeon lords retain their story triggers. World bosses never count toward the three seals.

For a quick solo hunt, stand at the Sanctuary out of combat, press **H**, then choose **Rest until 08:00**. Rest heals your mage and advances time to the next available hunt. Press **Use Hunt scroll** when ready to fight. The boss can attack shortly after you arrive. Use **B → Recall** to escape. In co-op everyone shares the same clock, so time advances together and individual rest is disabled. Solo menus pause the clock. Online worlds catch up on daylight, hunts and patrols when someone returns. Combat and capture progress stay suspended while the world is empty.

## Loot and upgrades

Defeat enemies to earn gold automatically. Walk across your personal loot or press **R** nearby. A fresh mage’s first two ordinary kills guarantee starter gear. After that, each category rolls separately. A monster can leave several items at once.

| Enemy rank | Potion | Equipment | Scroll |
| --- | --- | --- | --- |
| Normal | 28% | 18% | 10% |
| Veteran | 40% | 30% | 18% |
| Elite | 60% | 52% | 32% |
| Boss | 100% | 100% | 75% |

Veterans and elites have more health, hit harder and move faster. Each gold award varies with rank and level. Equipment rolls favor rarer items on stronger enemies, up to epic. When both pieces of the rolled tier are already owned or waiting on the ground, you get extra gold. Dungeon bosses also award their legendary sets. Your belt holds five healing potions. Extras stay where they fell.

At either village, press **T → Forge & Training**. Pay gold to raise Spellcraft, Vigor or Attunement for permanent bonuses to spell power, health or mana. Hone your equipped staff or temper your armor. Each item keeps its own upgrade level when unequipped. Every upgrade track has five ranks.

## Travel scrolls

Press **B** or tap the scroll icon. Mages start with two Recall scrolls, one Passage and one Hunt. Monsters drop replacements. Either merchant sells them under **Scrolls**. Carry up to nine of each.

| Scroll | Price | Destination |
| --- | --- | --- |
| Recall | 16 gold | Escape to the Sanctuary, even in combat. |
| Passage | 24 gold | Reach a waystone from the wilderness or an interior when out of combat. |
| Hunt | 36 gold | Travel from outdoors to a living world boss when out of combat. |

## Where to go next

Open **M** outdoors. Travel between waystones is free within five units of a waystone after five seconds out of combat. Elsewhere the map offers to spend a Passage scroll. You can also follow the roads on foot. Use **T** or the on-screen prompt at market stalls, gates, thrones and exits. Leave interiors through the south entrance.

| Destination | What to do |
| --- | --- |
| Rookhaven | Find Mara at the market. Head west to Cathedral Close and south into Lantern Row. |
| Alderwick | Visit Orin for higher-tier staves and armor. Head north to Weavers’ Walk or south to Star Court. |
| Hollowpine | Explore the old western pine forest and its level 7–9 patrols. |
| Frostvein Pass | Follow the high trails through snowy peaks and level 8–12 foes. |
| Veilfall | Talk to Neris and enter the Glass Hollow. |
| Wyrmwater | Meet Thane at the mouth of Cinderdeep. |
| Rimewatch | Fight level 9–12 patrols along the eastern ridge. |
| Stormglass Ridge | Cross the northern ice fields and mountain passes. |
| Saffron Reach | Follow the amber forest trails south of Castle Veyr. |
| Fen of Bells | Explore the southern marshes and reed beds. |
| The Red Scar | Cross the eastern basalt hills south of Sunspire. |
| Castle Veyr and Sunspire Keep | Clear the guards. Stand at the throne and claim it for yourself in solo play or for your clan in co-op. |
| Ashen Crypt | Defeat the Bone Prior to earn the Scepter of the Drowned and Pall of the Deep. |
| Embervault | Defeat the Lord of Cinders to earn Cinderbrand and Obsidian Regalia. |

Merchants and oath givers trade and offer quests at the original market stalls. In each city the **Market square** route on the map leads back to the merchant and waystone.

Dungeon lords reward nearby mages in the Ashen Vale and everyone inside the dungeon in a private party. Try these encounters around level 7 with gear from the seals. Press **I** to see all eight weapons and eight armors. Rare and epic pieces glow blue and violet. The dungeon sets have spectral green or molten orange effects. Quest gear glows moon blue or gold. Auto-equip compares bonuses including forge ranks and keeps an active quest ability equipped. Use **I** to change it.

In **K**, select a spell and try a color swatch. Every spell has its own saved color, animation and rune. Choose **Classic**, **Spiral** or **Shatter** for the original effect, coiling trails or flying crystal shards. Other players see your animation. The animation choice leaves damage unchanged. **Potency** strengthens damage or extends Blink at the cost of slower recovery and higher mana use. **Haste** shortens cooldowns, raises mana cost and reduces damage. **Unbound** restores the base statistics. Watch the preview and the cost and cooldown values as you choose.

In solo and private parties after the Warden falls, **Keep Exploring** leaves the current world intact. **Next Journey** resets all encounters for the entire party. Clan banners and equipment carry over.

## Village Oaths

At the Sanctuary press **M** and travel to Rookhaven or Alderwick. Walk a few steps west of the main merchant and press **T** at the villager. Accept either or both oaths. Open **J** anywhere to see progress. Return to the same villager to claim the item and gold. Each quest pays once per mage, across journeys. If a trade gave you the reward first, collecting the quest pays 100 extra gold instead of a duplicate item.

| Villager and quest | Objective | Legendary ability |
| --- | --- | --- |
| Ysra in Rookhaven · The Lost Verse | Visit all three seal sites. Previously cleared sites count when revisited. | Moonbranch adds two Arc Bolt shards at 40% power each. |
| Ysra · Ink of the Fallen | Defeat a Hollow, Pale Hunter and Ash Knight. | Tideweave restores 15% of maximum health on Blink. |
| Tovan in Alderwick · A Second Sunrise | Defeat two different scheduled world bosses. | Dawnspike sends eight extra bolts from your mage on Tempest, each at half power. |
| Tovan · Marks of the Crown | Approach both castle thrones. Claiming is optional. | Sunward grants 1.5 seconds of protection when casting Frost Nova. |

## Trading with other players

Stay within six steps of another living mage and outside combat. Press **V**, choose a nearby player and send an invitation. The other mage opens **V** and accepts within 45 seconds. Both players choose gold, potions, scrolls or spare gear and click **Set offer**. Verify the items and the name on each side before **Confirm trade**. An empty side makes it a gift.

The server checks the two inventories again and saves both changes together. An edit clears both confirmations. Closing the trade, moving away, entering combat, joining a siege, disconnecting, or two minutes of inactivity cancels the exchange. Forge ranks travel with equipment. Starter items, equipped items and items already owned or waiting for the recipient on the ground cannot be exchanged. A quest never replaces a relic you traded away.

## Clan wars

Open **G** in multiplayer and either found a clan or join an existing one. The last member leaving dissolves the clan and releases its castles. Defeat the guards and stand by an unclaimed throne to claim it peacefully. Only a siege can take a rival’s castle.

1. Choose a castle beside an online rival’s name. It must be unclaimed or held by that rival. The defenders have 60 seconds to respond in **G**. The challenger and accepting mage must be out of combat and other visitors must leave the hall.
2. **Accept & defend** moves the challenger and accepting mage into the castle. Other members opt in with **G → Join siege**. Only participating rivals inside that castle can hurt one another. Each world runs one challenge or siege at a time. Clan changes for both sides are locked until it ends.
3. After four seconds of preparation, attackers have two minutes to hold the gate rune for four seconds and then the throne rune for five. Walk into the illuminated circle and stay there. Both sides inside means a contested capture. Defenders alone reverse progress. Defenders win when time runs out.
4. Use **1–5** to auto-aim at rivals. Fallen mages return after eight seconds unless revived first. If one side disconnects, they have 25 seconds to reconnect or send a replacement. A completely empty world preserves an active siege for the next session. The winning clan takes the banner and earns a recorded win.

## Controls

Use **Tab** and **Shift+Tab** to move through a menu. Activate a focused button with **Enter** or **Space**. **Escape** goes back where the menu allows it. After returning to play, move with **WASD** or the arrow keys to return Space to Blink and Enter to chat.

| Key or gesture | Action |
| --- | --- |
| WASD | Move relative to the camera |
| Right-drag, middle-drag or Shift-drag | Rotate and tilt |
| Arrows | Turn and tilt in landscape, move in overhead view |
| Home | Face north and reset tilt |
| U | Toggle the HUD outside combat |
| Hold left mouse | Arc Bolt toward the cursor |
| Right click | Fireball |
| Q | Frost Nova. Frozen enemies take double damage from the next Arc Bolt. |
| Z | Jump over a low shot or light strike |
| F2 | Open practice and field duels |
| Space | Blink in the direction of movement or toward the cursor |
| E | Tempest at the cursor, unlocked at level 2 |
| 1 through 5 | Trigger the five spells in order, with automatic targeting |
| Y / X | Preview or learn a school / cast its signature spell |
| F | Drink a healing potion |
| R | Collect nearby drops |
| C, I, K | Character, talents and mastery (C), equipment (I), spellbook (K) |
| M | World map, city guides, waystones or interior floor plan |
| T | Speak, use objects, trade, enter, leave or claim a throne |
| G | Clans, rival challenges and castle sieges |
| J | Elder Tales, City Stories, Village Oaths and legendary rewards |
| V | Invite a nearby mage to trade or answer an invitation |
| H | World clock, boss hunts, drop chances and solo rest |
| B | Travel scrolls |
| N | Rift locations, routes and spell marks |
| Enter | World or clan chat in the Ashen Vale |
| O | Friends and online players in the Ashen Vale |
| L | Player marketplace in the Ashen Vale |
| P | Switch between landscape and overhead |
| Wheel, trackpad, minus and equals or numpad −/+ | Zoom |
| Esc | Close a panel or open the game menu |

On a touchscreen, use the lower-left stick or tap ground to move. Swipe to turn and spread or pinch two fingers on the world to zoom. You can steer, rotate and cast together. Hold a spell tile for repeated casting. Tap enemies to aim, the portrait to spend points, the minimap to see the region, and the menu icon for settings. Landscape orientation offers more room for combat. To reset the view during a session, use **Menu → Restore camera and controls**.

## Host a party on a local network

1. On a trusted local network, double-click **Host Co-op.command** on one Mac, or run `npm run lan`. This intentionally listens on all network interfaces on port 4178. Keep the host running throughout the session.
2. On the host, choose **Private Party → Create Party**. Click the party code under the portrait to see the invitation link and player list.
3. Friends on the same network open that link, enter a mage name and choose **Join**. They can also open the host address printed in Terminal and type the five-letter code. Choose the address of the shared network if more than one appears.
4. To rescue someone, remain within 2.7 units of their fallen mage with a clear path for 2.5 seconds. They can also return to the sanctuary with gear and XP intact.

## Saves and reconnecting

- Solo campaigns save in this browser on this address. Existing 0.1 through 0.5 solo saves upgrade on load. Earlier mages receive the starter scrolls with their first upgrade to this version. Menus pause solo play. Use **Save & Exit** before closing a tab.
- Public accounts and new parties start at level 1. The server owns combat, equipment and rewards. Legacy co-op profiles stay in browser storage and do not transfer to the new worlds.
- **Private Party → Resume** reconnects to a saved mage at the same server address. The private mage file also works on another device connected to that world. Clearing site data without a backup loses the return key. A mage file cannot recover a deleted server world.
- The host saves every three seconds, at milestones, on disconnection and on normal shutdown. Co-op menus leave the world running. Offline mages cannot be attacked or receive rewards. The world calendar advances between logins. Unfinished trades are discarded.
- Existing server directories keep their historical names. The host accepts earlier `DARK_DANCE_*` environment names when the corresponding `VELTHRAIN_*` variable is absent.
- Local saves on 4177 use `~/.dark-dance/worlds`. LAN saves on 4178 use `~/.dark-dance/lan-worlds`. Friends sessions on 4180 use `~/.dark-dance/friends-worlds`. Development uses `~/.dark-dance/dev-worlds`. Override with `VELTHRAIN_DATA_DIR`. Run one writer per directory. Back up the directory with the host stopped.

## Host online

For a stable address, run the included server on your own always-on machine. The public realm stores up to 2,048 accounts and 64 clans. Set `VELTHRAIN_REALM_SIZE` to an integer from 1 to 1000 to limit concurrent public logins. The standalone server defaults to 1000. Docker Compose and the hosted realm default to 200. Reducing the limit preserves offline accounts and private party slots. The sign-in screen and `/realm-status` report the configured ceiling. Measure your hardware before relying on that number. Each private world allows eight simultaneous mages, 64 saved characters and eight clans. A host allows 24 active and 256 saved private worlds.

The public realm simulates combat at 20 Hz. Above 128 players the host combines two ticks into each network update. Above 64, each client receives a local selection of up to 12 mages, plus nearby friends, active trade partners and siege participants. The online count, chat, clans, market and encounter progress stay global. Hostile projectiles and nearby enemies are independent of the player display limit. New clients use the version 2 stream. A client on the old protocol must refresh to join a busy realm.

Allow enough file descriptors for active sockets, HTTP requests and private parties. The hosted service uses an 8,192 file descriptor limit and a 1 GiB memory ceiling. Measure CPU, memory and bandwidth on the target machine before planning an event. Client count alone does not determine server load.

Set `VELTHRAIN_PUBLIC_URL` to your HTTPS URL ending in a slash and leave `VELTHRAIN_HOST_KEY` unset to enable public accounts behind a proxy. Only use `VELTHRAIN_TRUST_PROXY=1` when a loopback proxy overwrites `X-Real-IP`, as on inspaired.tech. For development the local loopback server also accepts accounts. Local accounts are separate. A host key limits the server to private parties.

Optional diagnostic uploads default to off. Before enabling them, review the [private inbox procedure](vault/guide/diagnostic-reports.md) and [Play disclosures](mobile/play/data-safety.md). Exclude `diagnostics/` from world backups. Run `npm run diagnostics` on the host with the same data directory to inspect current reports.

Public saves use `ashen-vale.dd-world.json` in the same private state directory as the party saves. This file includes account records, friends, blocks, characters, clan ownership and the market. Passwords are processed with [Node's asynchronous scrypt](https://nodejs.org/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback) with a per-account 16-byte salt, N = 32768, r = 8, p = 3, following the [OWASP scrypt parameters](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#scrypt). Limiters allow six new accounts per address per hour and 12 account attempts per minute. Recovery attempts also have a six-per-minute budget by account name, cleared after valid proof. The server stores only a SHA-256 digest of each current 160-bit random code. Restoring an older backup can restore earlier credentials. Keep backups private and review password and code rotations before reopening after a rollback. The server has no email, payments or chat moderation staff.

1. Copy the extracted release folder to a machine with Docker Compose. The release includes the built client and WebSocket dependency. For a source checkout, first run `npm ci` and `npm run build`.
2. To limit world creation, set `VELTHRAIN_HOST_KEY` to a long randomly generated URL-safe value in the host’s private environment. Keep the same setting when recreating the container. Run `docker compose up -d --build` in the game directory. Check `docker compose ps` and [the local game](http://127.0.0.1:4179/). The container publishes only to the host loopback address. The named volume `campaigns` stores game data at `/worlds`.
3. Point your game domain at the host. Configure an HTTPS proxy on the host for both the website and `/party` WebSocket path. The included [Caddy example](Caddyfile.example) uses port 4179. Replace the example hostname with yours. Preserve the request Host and Origin. The game uses secure WebSockets automatically on HTTPS.
4. If you set a host key, open `https://your-domain.example/#host=YOUR_PRIVATE_KEY` yourself and create a party. Keep that URL private. Without a host key, visitors can create their own worlds. New HTTPS worlds require a complete invite or a returning mage key to join. Share only the link from the party panel. Old short-code worlds retain their original admission rules. Restrict access on the proxy if you want to limit access to the game client.
5. Update the release with `docker compose up -d --build` from the same directory. To stop it, use `docker compose down`. Adding `-v` deletes the campaign volume. Back up this volume separately from the program files.

## Project and checks

This project uses ES modules, Three.js, Vite, Web Audio, a Node server and WebSockets. The production client runs entirely from local assets. Development was tested with Node 26 and Chrome on macOS.

- Run `npm ci` after cloning the sources. For development, run `npm run dev` with the production server stopped or choose a free port, for example `PORT=4181 npm run dev`.
- Run `npm run build` after changing client sources. Then `npm start` serves the build in `dist/`.
- Run `npm test` for simulation and room tests. These cover every seal order, castle and dungeon battles, replay, collision, migration, customized spells, trading, co-op revival, clan ownership and world persistence.
- Run `npm run test:browser` for a production build and Playwright checks. Install Chromium through Playwright or have Chrome installed. The tests check the production build and the expanded development client on separate loopback ports. They use disposable browser profiles and worlds, with screenshots under `test-results/`.
- Run `npm run test:assets` to check mobile texture fallback, cache reuse, shadow changes, WebGL allocation limits and character visibility on loopback. For paired pixel checks, use [the release comparison commands](vault/evidence/textures-0342.md#reproduce).
- Run `node tests/city-party.mjs` to check simultaneous cathedral entry, co-presence and individual quest progress over two WebSocket connections.
- Run `node tests/account-scale.mjs` for 512 isolated account registrations, restored balances and sign-ins.
- Run `npm run test:capacity` to register 1,000 WebSocket clients on a temporary loopback host, check the full-realm response, travel, cast spells, exchange world chat and reload the saved roster. For a sustained run use `node tests/realm-capacity.mjs 1000 60 30` for 60 seconds at a target of 30 input packets per player per second. This CPU-intensive test never contacts the live deployment. By default it measures the application without TLS, proxy load, mobile rendering or internet latency.
- On Linux with Caddy and OpenSSL installed, use `node tests/realm-capacity.mjs 1000 60 30 --tls --stages` for an incremental encrypted test. It runs a temporary loopback proxy with its own local certificate, opens a different loopback source address for each player, and removes its files on exit. Allow time for gradual account creation. The simulation, proxy and clients all consume resources on the test machine. Use an isolated environment. The command exits unsuccessfully if any stage misses the target, after reporting the results and checking the saved roster.
- After changing dependencies, fonts or textures, review their licenses, update the credits in `tools/` and run `npm run notices`. The build checks that the notices match the lockfile, license texts and assets.
- Run `npm run package` on macOS to rebuild `Velthrain.zip`. The ZIP includes the server dependency and any [mobile test builds](mobile/README.md) you built in `mobile-builds/`. Install the development dependencies before rebuilding from the ZIP.

See [ARTWORK.md](ARTWORK.md) for asset provenance, generation prompts, texture links and licenses.

## Test scope

### The Brine Bride

Open the [Vaultbench project](vault/projects/velthrain.md). Run `npm run check:vault` and `npm run test:bdd` for the 69 requirements and 140 scenarios. Run `node --test tests/eirn.test.js tests/eirn-network.test.js tests/ascent.test.js` for solo, staged two-client and progression checks. After building, run `node tests/eirn-browser.mjs` and `node tests/ascent-browser.mjs`. See [verification scope](vault/evidence/brine-bride.md). Public admission stays at 200.

### Drowned Horizon · 0.16

Run `npm run check:vault` and `npm run test:bdd` for the ten requirements. Use `node tests/codex-browser.mjs` and `node tests/atlas-browser.mjs` for the two new interfaces. See the [test record](vault/evidence/drowned-horizon.md) and [survey procedure](vault/capacity.md) to reproduce the delivery measurements.

### Iron Vigil · 0.15

See the [previous test record](vault/evidence/iron-vigil.md) and [reproduction guide](vault/capacity.md). Run `node tests/realm-capacity.mjs 1000 60 30 --play` to sample at the browser cadence and send inputs with the same filtering as the client. A successful direct connection test alone cannot establish encrypted hosting capacity.

### Earlier host tests · 0.13 and 0.14

**The inspaired.tech deployment is limited to 200 simultaneous public players.** Its two-vCPU host could keep 1,000 sessions connected but failed the gameplay target. The last two measurements below requested 10 and 30 inputs per second respectively. All other stages requested 30. The generator itself slowed down under contention, so the table reports achieved input rates.

| Online | Seconds | Inputs/s per client | World speed | Fewest updates/s | 95th percentile update gap | Result |
| ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 100 | 15 | 29.9 | 100% | 19.9 | 65.2 ms | Pass |
| 150 | 15 | 29.7 | 99.3% | 9.9 | 120.5 ms | Pass |
| 200 | 60 | 29.5 | 97.3% | 9.7 | 130.3 ms | Pass |
| 250 | 15 | 28 | 86.5% | 8.6 | 160.3 ms | Fail |
| 350 | 15 | 25.2 | 68% | 6.7 | 202.7 ms | Fail |
| 500 | 15 | 18.9 | 52.6% | 5.3 | 263.7 ms | Fail |
| 750 | 15 | 10 | 35.9% | 3.6 | 419.1 ms | Fail |
| 1,000 | 20 | 7.2 | 26.7% | 2.7 | 538.2 ms | Fail |
| 1,000 | 60 | 7.8 | 27.1% | 2.7 | 551.9 ms | Fail |

The baseline used the deployed 0.13 game server and Node 22.23.2. A separate local Caddy instance terminated TLS for version 2 WebSockets. The clients registered gradually, requested travel across 12 destinations, moved, cast spells, received world chat and disconnected after the final checkpoint. There were no unexpected disconnects. All 1,000 account records reloaded. Peak resident memory for the game process was 236 MiB. A separate 60-second run without the proxy at 1,000 players reached 26% world speed, with a 494 ms 95th percentile update gap.

A pass requires the simulation to advance more than 90% of real time and the 95th percentile update gap to stay below 200 ms. Each client must receive at least 15 updates per second up to 128 players, then at least eight. The generator must sustain at least 90% of the requested input rate, every client must receive chat and at least 95% must move and cast.

These are isolated, lower-priority loopback tests on the actual host using disposable accounts. Both the generator and proxy shared its CPU with the simulation. The results exclude Internet latency, public bandwidth, actual mobile rendering and a single crowded boss battle. The 200-player limit is provisional. Test again with a separate generator and sustained busy encounters before increasing it. To test the release limit and rejection of the 201st connection on Linux, run `VELTHRAIN_REALM_SIZE=200 node tests/realm-capacity.mjs 200 60 30 --tls`.

With the limit set to 200 on the 0.14 release, the encrypted retest rejected the 201st client and passed a full minute of play. Every connected player moved, cast, received chat and got 572 updates. The simulation held 95.3% speed with a 136.5 ms 95th percentile update gap. All 200 characters reloaded. The server process peaked at 201 MiB and outgoing state data averaged 40.9 Mbps.

### Development machine and browser checks

In an earlier local Node 26.15.1 run, 1,000 real WebSocket connections sent an average of 29.7 inputs per second each for one minute. The host delivered 594 updates to each client, advanced 59.4 simulation seconds, peaked at 377 MiB of resident memory and sent about 271 Mbps of application data. The 95th percentile gap between updates was 110.3 ms. All 1,000 mages moved, cast, received chat and reloaded from disk. Admission was gradual. This test distributed players across 12 travel destinations. It does not certify performance on the public host or with 1,000 players in one boss arena.

`node tests/underking-browser.mjs` starts with a level 20 local mage, travels from Sanctuary, clears both seals in the Pearl Ossuary, defeats Vesper, descends to the Mirror Reservoir and reloads. Simulation tests exercise all six floors and persistent co-op bonuses.

`node tests/rifts-browser.mjs` walks a new mage from Sanctuary and fights through all three waves at Lantern Scar. `node tests/rifts-touch.mjs` uses prepared level 16 solo saves to check travel, hazards, Blink and spell combinations at both later gates in touch profiles. The rift simulation tests also cover each minimum level, multiplayer participation, reconnection, old saves and repeat rewards.

Chrome checks use two independent browser sessions and touch emulation. The throne claim, final dungeon hit and multi-item loot demonstration use prepared solo checkpoints. The loot demonstration fixes the random seed for repeatability. Simulation tests play the complete fights. Multiplayer checks restart the server, reconnect both mages, and verify shared boss time, spell animations, scroll counts, gold and gear upgrades. The Docker smoke test recreated a local container with its original save volume. The Frontiers checks run two browsers through a castle siege, trade upgraded items, restore a mage file in a fresh browser, and simulate five days away. The local HTTPS proxy test uses two secure WebSocket clients and a temporary certificate. The optional Mac tunnel test substitutes a local stand-in for cloudflared. The shared realm tests also cover name races, sign-in, offline friends, chat boundaries, blocking, escrow, offline seller payments, load, landscape view and entering the crypt together. The landscape checks cover a full rotation, aimed damage, changing the camera in combat, all three new waystones, eastward movement, stored preferences and touch controls. The street conversation check places the mage on Perrin’s route at a known time. The city checks walk from Sanctuary to the cathedral and observatory, complete both stories and reload the saved heroes. Touch emulation covers a recipe delivery from the inn to the Silk House across a screen rotation. Physical phones still need a field test.
