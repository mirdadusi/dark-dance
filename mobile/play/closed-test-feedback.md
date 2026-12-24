# Velthrain Android closed test

## 23 December 2026 · Redmi Pad SE

**Status — first device measurements received. Playability remains a release blocker.** One tester reported two issues directly to the developer. The original report described landscape use. There was no matching entry in Play Console's **Testing feedback** inbox when checked.

| Report | Response in the hosted game | Evidence still needed |
|---|---|---|
| Freezing made play impossible even on Low. Treat as a release blocker. | Reduced the work for scenery, lights, outfits and labels. Staged distant actors and prepared common impact, loot and camera fade shaders before play. Added local session timing to Settings. | Repeat the original route on the Redmi Pad SE. Record any freeze, its location, duration, and whether input and sound kept working. |
| Reaching the centre spell bar was difficult while holding the tablet horizontally. | Put Arc Bolt and Fireball beside Jump. Added compact, tall and classic layouts with six swappable slots and a reset. | Test movement, casting and jumping with both hands on the tablet. Confirm thumb reach, accidental taps and whether the chosen order survives a restart. |

**Delivered on 23 December 2026 at 11:15 UTC.** [The hosted game](https://relax.inspaired.tech/velthrain/) served web revision `DnSovcCx` to the existing Android client. The public page and all 13 changed assets matched the tested build. No new Android version code was issued. Use the eight-character web revision in Settings to distinguish runs on the same installed version.

### Developer checks

- On a Mac running Chromium with a 1280 × 800 touch viewport and 1.5× density, fixed Low and a 960 × 600 game buffer, the move, turn and cast run averaged 441,658 submitted triangles per frame before the changes and 311,418 after. The separate label surface fell from 1920 × 1200 to 1280 × 800. The host GPU was an Apple M2 Pro. These measurements describe rendering work only.
- An early forced jump to Rookhaven stalled for 417 ms on the host. The final two passes through ten stops included Rookhaven, the cathedral, the observatory and two dungeons. The longest interval in those passes was 33 ms. The route bypasses normal map previews. It does not model Android memory, thermal limits or network delays.
- Chromium and WebKit checked 20 touch and four desktop viewport sizes. The test swapped Fireball with the potion, cast by tapping the old potion position, checked mana use, rotated, reloaded and reset the layout. [Reproduction commands and sampling limits](../../vault/guide/frame-time.md).
- All 853 game tests and 31 hosting checks passed. Browser checks also covered the English and Czech interfaces, cache updates, launch recovery and a shared session across two simulated mobile clients. These are developer checks. The original tablet report remains open.

### 0.32.0 follow-up

**Developer checks.** The game now adapts to recurring stalls on Low, prepares terrain and paths in a worker and keeps movement active during a touch Ultimate. The local spell cue preceded server confirmation in all 60 measured taps in Mac Chromium and WebKit. [Timing, load tests and limitations](../../vault/evidence/responsiveness-032.md) describe this update. Earlier hosted revision `DnSovcCx` cannot be used to verify these changes.

**Update delivered to the web on 23 December 2026.** [The hosted game](https://relax.inspaired.tech/velthrain/) first served game 0.32.0 as web revision `D2On--69`. A fresh online launch picks up the changes in the existing Android app. Two browser checks verified the game and client labels after a reload. [Deployment verification](../../vault/evidence/responsiveness-032.md#deployment-verification).

**Android submission on 23 December 2026.** Build 3200 passed signing checks against the previous upload certificate. Play Console showed zero newly excluded phones or tablets. The bundle uses D8 without obfuscation, so there is no mapping file for the optional deobfuscation warning. Google Play reported the update available to existing internal testers and accepted the Alpha update for review at 100% of that test track. The release notes credit tester feedback. Tester lists, countries and production distribution were unchanged. This submission record does not confirm individual installations.

For the Android launch fixes, update in place from [Google Play](https://play.google.com/store/apps/details?id=tech.inspaired.velthrain) when offered on the current track. Check for **Client Android 0.32.0**. Keep the installed app, saved data and test enrollment intact.

On a device with this update, repeat the original failure first. For the sustained check, spend twenty minutes walking through a city, approaching a crowd, entering a dungeon and alternating casts with camera turns. Compare a session launched on Low, one switched to Low during play and one with adaptive resolution. Keep the eight-character revision, active seconds, p95 and p99 frame intervals, number of intervals ≥250 ms and worst gap. If either the launcher or gameplay freezes, record which screen was visible. Keep this item open until the physical tester confirms playability.

### Redmi Pad SE follow-up · web revision `CsOYr1v1`

**Device report, online on Low.** The player reported poor image quality and asked for independent control of weather and detail. The most recent window showed 15 fps, a 150 ms worst frame and a 658 × 395 game buffer. Across 59 seconds of active play the 95th percentile was 117 ms and the 99th approximately 134 ms. Two intervals reached 250 ms, with a maximum of 251 ms. This indicates sustained slow frames as well as intermittent stalls. The route, web revision, app build, Android and WebView versions and other graphics choices are unknown.

**Changes made in response.** Mobile Low automatically softens weather effects. Under sustained load, the client can drop cosmetic precipitation, simplify terrain, trees, masonry and character meshes, and keep the sharper Low resolution while it checks whether the scene now runs smoothly. Players can override weather, terrain, characters and the priority between sharpness and frame rate. Settings reports the active weather tier, triangle and draw counts and game loop time locally. The world clock and danger cues remain active.

**Developer measurements on the Mac.** Chromium 159, Apple M2 Pro, isolated online account, touch viewport 1097 × 659 at 1.75×. This is one way to reproduce the reported buffer size. Each row samples the movement, turn and cast sequence. Actual frame counts and camera paths vary slightly.

| Web revision and configuration | Game buffer | Mean triangles per frame | Mean draws per frame |
|---|---:|---:|---:|
| `D2On--69` at fixed 0.60 | 658 × 395 | 315,297 | 95 |
| `CsOYr1v1` at fixed 0.60 | 658 × 395 | 169,083 | 86 |
| `CsOYr1v1` at 0.75 with reduced scenery and characters, minimal weather | 822 × 494 | 168,419 | 89 |

The matched run submitted 46% fewer triangles. The larger buffer contained 56% more pixels and costs additional shading work. Neither comparison establishes a new Redmi frame rate. Two local passes through ten travel stops covered Rookhaven, the cathedral, the observatory and two dungeons. Chromium and WebKit checked touch controls and saved choices across reloads. [Reproduction steps and measurement limits](../../vault/guide/frame-time.md).

**Hosted update verified on 23 December 2026 at 13:40 UTC.** [Game commit 0c76052](https://github.com/mirdadusi/velthrain/commit/0c76052c565857f169463eb2b4ce96ea34a35d1b) passed 899 game tests and 31 hosting checks. The public page, launcher, worker, scripts and stylesheet matched the local build across 21 files. A Chromium session with a Czech locale and Android 0.32.0 user agent loaded `D2On--69` before deployment, picked up `CsOYr1v1` on reload and retained the new graphics choices through another reload. No Android app update or test track change was needed for this web revision. A physical Redmi retest remains outstanding.

### Tablet menus and combat · 23 December 2026

**Direct tester feedback on `6vyNwM-n`**. The player reported slow or missed menu taps, difficulty activating a school after reaching level 10 and ordinary same-level enemies dying to one spell. The Redmi Pad SE trace identified the hosted game as 0.32.0 and the Android app as 0.31.0. Play Console separately marked Alpha build 3200 and the optional Diagnostics declaration published.

**Physical device evidence**. Online, Low, adaptive quality 0.60, shadows off, minimal weather, 658 × 395. Over 211 seconds of active play the p95 frame time was 67 ms, p99 was 84 ms and the longest frame took 551 ms. Three frames lasted at least 250 ms. The last 60.8 seconds averaged 25.1 fps. The client saw 59 world update gaps of at least 250 ms, the longest 608 ms. Client processing can delay updates too. The old recorder excluded menu time, so it cannot establish the cause of the missed taps. No raw correspondence or report is included here.

**Changes in `KqaO8wkI`**. The game prepares audio at sign-in, builds the portrait in steps, and draws the covered online world at a lower rate while keeping the network live. The spellbook and school buttons stay in place. The school panel explains combat restrictions, free activation, retained equipment and gift levels. Fast repeated free selections cannot turn into a paid change. Optional diagnostics now include aggregate menu timings. Elite health scales with level and saved enemies retain their injury percentage.

**Developer checks**. The [tablet test](../../tests/tablet-menus-browser.mjs) used a disposable online level 10 character with zero gold, Czech controls, a 1097 × 659 touch viewport and Low graphics. In a Chromium run the first click to the next animation frame fell from 212 ms to 14 ms. All eight clicks in the revised run took 14–20 ms by that measure. The controls can paint while the portrait is still loading. Chromium and WebKit both confirmed enrolment through the server and a saved school. At 100 spell power an elite level 10 wraith or archer now takes two ordinary Fireballs. The Stormcaller signature can still kill both in one cast. [Combat regression tests](../../tests/elite-combat.test.js).

**Hosted verification, 23 December 2026 at 17:07 UTC**. [The deployed revision](https://github.com/mirdadusi/velthrain/commit/be3f7a876004966b9af09ffabd8c9f80aff8160a) passed 933 game tests and 31 hosting checks. The public scripts, stylesheets, entry page, privacy policy, worker and manifest matched the tested build across 22 files. A clean Chromium session with a Czech locale and Android 0.31.0 user agent loaded `KqaO8wkI` after a service worker reload. Opening and dismissing the report sent no submission. A separate synthetic report with menu timings was accepted over HTTPS, inspected privately and deleted using its receipt.

**Physical retest pending**. Ask the tester to switch schools rapidly in preview, activate a first school outside combat if still eligible, check the sigil and fight an enemy of their own level. Avoid buying a switch just to retest. Record spell, rune, player power and enemy type when comparing kills. Use the voluntary report immediately after a slowdown.

### Visibility, combat and pacing · 23 December 2026

**Direct follow-up**. The tester said the menu now felt fine. They reported a hard-to-recognize mage, overactive puddles and enemies still dying to one spell. A camera observation also identified the oval through trees. The new voluntary report was solo on Low at 658 × 395. Across 124 active seconds there were no gameplay frames lasting 250 ms or longer. The last minute averaged 22.2 fps. The 36 measured menu responses were below 250 ms, although 19 menu frame intervals exceeded or reached that threshold. The [evidence note](../../vault/evidence/field-feedback.md) explains the limits of comparing this with the earlier online run.

**Changes in `DMWmx3jl`**. We improved mobile framing, lighting and cape detail, softened still water, changed how foreground trees and granite fade and gave veterans and elite patrols more health and different tactics. A separate progression update adjusts rewards and preserves existing levels and relative bar progress.

**Hosted verification, 23 December 2026**. [The developer check](../../vault/evidence/field-feedback.md#hosted-verification--23-december-2026) matched 22 public files, confirmed the new version after a Czech tablet browser reload and carried an older level 10 solo save through two entries. Diagnostics stayed opt-in. The host passed 965 game tests and 31 hosting checks.

**Device retest pending**. Check the mage while moving, the camera behind a tree, a puddle beside the road and a fight with a same-level patrol. Note spells, equipment, player and enemy level, and the number of hits. Repeat a familiar route separately online and solo. A browser check cannot close the device issue.

### Intermittent dots and softness · 23 December 2026

The tester reported improvement alongside intermittent black dots and blur. The latest online report on Low showed 23.1 fps and a 658 × 395 drawing buffer throughout the last minute. It contains no image of the fault.

For web revision `CR17pifP` we changed how obstructing trees, rocks, buildings and ruins fade, added an intermediate resolution on Automatic, and improved shading on distant monsters when reflections are disabled. The [visual checks](../../vault/evidence/clarity.md) cover Low and Ultra. The tester was unsure where the dots appeared. A controlled camera rotation showed a dense pattern at one waterfall viewpoint and smaller artifacts on partially visible walls. The [monster checks](../../vault/evidence/monster-coverage.md) extend the earlier one-spell report to levels 1–100. The two measured openings no longer remove a full health bar in the tested level 3–100 encounters. Opening enemies and summons remain easier. Stronger builds and party combinations can still kill quickly. A physical tablet retest remains open.

**Hosted verification, 23 December 2026 at 18:44 UTC.** [The published build](../../vault/evidence/clarity.md#hosted-verification--23-december-2026) matched 22 files. After a service worker reload, a Czech tablet browser in Android wrapper emulation read revision `CR17pifP`. Two solo entries preserved the upgraded XP bar and the half-wounded seal guard. The diagnostics preview sent nothing. These are developer checks. We still need the tester’s assessment on the physical tablet.

### Realm reliability and local measurements · 0.33.0

Freezes on the Redmi Pad SE remain a physical-device check. [Developer checks](../../vault/evidence/production-033.md) cover browser behavior and interrupted server saves. The new **Local performance test** separates time spent preparing the scene, issuing WebGL commands, handling game logic and waiting between network updates. Some WebViews also supply GPU timings. Players can stop or restart measurement. It ends automatically after 60 seconds of play. Results stay in memory and disappear on leaving the world. The separate optional report continues to use its existing preview and consent.

**Hosted verification on 23 December 2026 at 20:30 UTC.** [The release checks](../../vault/evidence/production-033.md#hosted-verification--23-december-2026-at-2030-utc) confirmed the same browser profile changed from `CR17pifP` to `DzOnCSGz` after closing and reopening. The Czech profiler worked with consent off and no report sent. The browser probes used Android user agents. Keep the physical Redmi Pad SE retest open. No new Play bundle was submitted for this hosted change.

### Checkpoint timing · 0.33.1

The [developer measurements](../../vault/evidence/checkpoints-0331.md) separate local rendering, server timing and message delivery. Gameplay checkpoints on large rosters can reuse unchanged offline records. Account changes still rebuild them. The 200-player tests measure network and server performance. Keep the physical Redmi Pad SE retest open. The report preview and consent flow are unchanged.

**Hosted verification on 23 December 2026 at 20:51 UTC.** A Czech tablet browser profile using the Android 0.32.0 user agent picked up web revision `CH5TLCTo` after closing and reopening online. Another browser using the 0.31.0 user agent restored a level 10 solo save twice and ran the local performance test without submitting a report. The physical tablet retest remains open. This update did not require a new Play bundle.

### Crowded cities · 0.33.2

The server spends less time preparing nearby players for a crowded scene. [The packet replay](../../vault/evidence/nearby-0332.md) checked that characters and their order remain unchanged. The [siege trials](../../vault/evidence/realm-0332.md) exposed an occasional long wait for an update. A server timing improvement by itself cannot establish a frame rate on the Redmi Pad SE.

**Hosted verification on 24 December 2026 at 00:10 UTC.** The [browser checks](../../vault/evidence/realm-0332.md#hosted-verification-on-24-december-2026-at-0010-utc) covered the cached update to `CCR0Q1cN`, touch menus and spell input. The existing Android client loads the hosted game when reopened online. No new Play bundle was submitted. Keep the physical Redmi Pad SE check open.

### Saving character progress · 0.33.3

The [previous endurance test](../../vault/evidence/endurance-0332.md) identified a pause across all 200 clients. We reduced the work needed for online saves and removed redundant writes for repeated puzzle hints. Accepted talent and mastery choices now save immediately. The [test record](../../vault/evidence/checkpoints-0333.md) distinguishes server delays from tablet frame times. The Redmi Pad SE retest remains open.

**Hosted verification on 24 December 2026 at 10:59 UTC.** A Czech tablet browser profile using the Android 0.32.0 user agent picked up `B-V8SN8I` on reopening. A second check with the 0.31.0 user agent preserved a level 10 solo save across two entries. See the [hosted checks](../../vault/evidence/checkpoints-0333.md#hosted-verification-on-24-december-2026-at-1059-utc). No new Google Play bundle was submitted.

### Realm delivery · 0.33.4 candidate

We reduced the amount of data sent after rewards and the work the host does for unseen enemies. [Individual delivery checks](../../vault/evidence/delivery-0334.md) now detect a stalled player even if the group average looks healthy. This addresses server delivery. The Redmi Pad SE still needs a physical retest. No new Play bundle is required for these changes.

### Public saves · 0.33.6 candidate

The [public delay test](../../vault/evidence/public-0336.md) checks whether an isolated slow save interrupts delivery to players in the same world. After deployment, repeat a quest or purchase, wait for the reward and verify it once after reconnecting. Record the web revision. A server delivery result cannot establish Android frame rate or resolve the pending Redmi Pad SE retest.

### Saving progress · 0.33.5 candidate

A slow reward save in one party previously delayed every room. [The new tests](../../vault/evidence/isolation-0335.md) hold one room's disk flush while another plays and saves. This is a server change. The public deployment and physical tablet retest remain separate checks.

### Tester follow-up for the hosted version

1. Select **Low**, **100%** resolution, **Automatic** shadows and adaptive resolution. Leave the new controls on **Automatic**. Fully close Velthrain and reopen it online. Keep the existing installation and saved data. Check for game 0.33.3 and web revision `B-V8SN8I`. Turn past the trees and braziers near Sanctuary, then fight an enemy of your level. Note the in-game time and weather if spots appear.
2. Repeat the original route for a minute. Before leaving the world, open **Menu → Settings → Game diagnostics**. Review the report and copy it if needed. If sending is available, choose whether to send one report and save its code. Record whether movement and image quality improved. If blurry, repeat with **Sharp image**. If still slow, try **Minimal** weather and **Reduced** terrain and character detail, keeping adaptive priority automatic. Start a fresh session to compare percentiles.
3. Under **Touch controls**, try Compact and Tall. Swap a spell with the potion. Move and cast simultaneously, jump, rotate and relaunch. Check that the player can reach each control comfortably.
4. If you have an unspent talent point or an unlocked mastery, choose one online. Wait for the changed stats, reconnect and check that the choice still appears and the point was spent only once. Report any delay when a clue repeats or a reward arrives.
5. Record the follow-up date, model, Android and WebView versions, mode, route, time played, measurements and the tester's assessment. Keep personal details and private messages out of this record. A failed retest keeps the issue open.

**Czech retest request**

> Ahoj, díky za zpětnou vazbu. Zavři prosím Velthrain úplně, znovu ho otevři online a v nastavení ověř verzi 0.33.3 (B-V8SN8I). Ve světě otevři Nastavení → Diagnostika hry a zvol Spustit měření. Po minutě hraní si tam můžeš prohlédnout výsledky. Měření se nikam neodesílá. Na nízké kvalitě zkus otočit kameru za stromem a u ohniště v Sanctuary. Jsou ještě vidět černé tečky nebo rozmazaný obraz? Pokud ano, napiš prosím, kde se to stalo, kolik bylo ve hře hodin a jaké bylo počasí. Pomůže i snímek bez jmen a chatu. Zkus také souboj s příšerou na stejné úrovni a napiš, jakou máš zbraň a kolik kouzel bylo potřeba. Pokud máš volný bod talentu, zkus ho ve hře online využít. Po dalším přihlášení ověř, že se volba uložila a bod se odečetl jen jednou. Diagnostiku můžeš poslat přímo z nastavení.

## Draft wording for the Google Play production access application

Use the [Google Play guidance](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) when eligible. Include subsequent feedback and verified retests before submitting. Private reports made through Google Play can be answered in **Monitor and improve → Ratings and reviews → Testing feedback**. Record direct reports separately.

**About your closed test — feedback and collection**

> A tester contacted us directly about a Redmi Pad SE. The game froze even on Low graphics, making it unplayable. In landscape, reaching the central spell bar was difficult. The tester suggested placing configurable spell buttons beside Jump. Follow-up feedback described slow menu navigation, unclear school activation and enemies dying too quickly. A later report said menu navigation had improved and highlighted character visibility, puddles and combat difficulty.

**About your production readiness — changes following feedback**

> We moved spells beside Jump and added three layouts with swappable slots. A Redmi Pad SE run on Low still showed 15 fps. We reduced scene geometry and weather effects, added separate detail and sharpness controls and expanded local diagnostics. We also reduced work behind menus, made school activation clearer, added menu timings to optional reports and adjusted elite health. A physical retest is pending.

> We then improved the mage’s visibility, reduced motion in shallow water and changed patrol health and tactics. We still need another device check to assess playability.

**Readiness decision** remains open. Update it from real tester outcomes and unresolved issues before applying. Automated checks are developer evidence and must be kept separate from participant feedback.
