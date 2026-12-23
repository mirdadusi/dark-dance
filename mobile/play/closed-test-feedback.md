# Velthrain Android closed test

## 23 December 2026 · Redmi Pad SE

**Status — awaiting a physical retest.** One tester reported two issues directly to the developer. The exact Android version, WebView version, installed package build, game location and session length were not supplied. The tester described landscape use. There was no matching entry in Play Console's **Testing feedback** inbox when checked.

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

**Update delivered to the web on 23 December 2026.** [The hosted game](https://relax.inspaired.tech/velthrain/) now serves game 0.32.0, web revision `D2On--69`. A fresh online launch picks up the changes in the existing Android app. Two browser checks verified the game and client labels after a reload. [Deployment verification](../../vault/evidence/responsiveness-032.md#deployment-verification).

**Android submission on 23 December 2026.** Build 3200 passed signing checks against the previous upload certificate. Play Console showed zero newly excluded phones or tablets. The bundle uses D8 without obfuscation, so there is no mapping file for the optional deobfuscation warning. Google Play reported the update available to existing internal testers and accepted the Alpha update for review at 100% of that test track. The release notes credit tester feedback. Tester lists, countries and production distribution were unchanged. This submission record does not confirm individual installations.

For the Android launch fixes, update in place from [Google Play](https://play.google.com/store/apps/details?id=tech.inspaired.velthrain) when offered on the current track. Check for **Client Android 0.32.0**. Keep the installed app, saved data and test enrollment intact.

On a device with this update, repeat the original failure first. For the sustained check, spend twenty minutes walking through a city, approaching a crowd, entering a dungeon and alternating casts with camera turns. Compare a session launched on Low, one switched to Low during play and one with adaptive resolution. Keep the eight-character revision, active seconds, p95 and p99 frame intervals, number of intervals ≥250 ms and worst gap. If either the launcher or gameplay freezes, record which screen was visible. Keep this item open until the physical tester confirms playability.

### Tester follow-up for the hosted version

1. Select **Low**, **100%** resolution, **Automatic** shadows and adaptive resolution. Fully close Velthrain and reopen it online. Keep the existing installation and saved data.
2. Repeat the original activity first. Then walk and rotate near Sanctuary, cast, enter Rookhaven and return. If possible, play for ten minutes. Open **Menu → Settings** after a slowdown. Record the recent FPS, session count of frames at least 250 ms, longest frame and web revision. A screenshot cropped to these lines is sufficient.
3. Under **Touch controls**, try Compact and Tall. Swap a spell with the potion. Move and cast simultaneously, jump, rotate and relaunch. Check that the player can reach each control comfortably.
4. Record the follow-up date, model, Android and WebView versions, mode, route, time played, measurements and the tester's assessment. Keep personal details and private messages out of this record. A failed retest keeps the issue open.

**Czech retest request**

> Ahoj, díky za první zpětnou vazbu. Můžeš prosím na Redmi Pad SE úplně zavřít Velthrain, znovu ho otevřít s nízkou kvalitou grafiky a zopakovat, při čem se hra zasekávala? V nastavení najdeš Dotykové ovládání. Zkus dvěma klepnutími prohodit kouzlo s lektvarem a při chůzi kouzlit i skákat. Dej mi prosím vědět, jak se ti na tlačítka dosáhne. Pokud se hra zasekne, napiš mi, kde a po jaké době, a pošli prosím výřez z nastavení s údaji o snímcích a verzí hry. Díky!

## Draft wording for the Google Play production access application

Use the [Google Play guidance](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) when eligible. Include subsequent feedback and verified retests before submitting. Private reports made through Google Play can be answered in **Monitor and improve → Ratings and reviews → Testing feedback**. Record direct reports separately.

**About your closed test — feedback and collection**

> A tester contacted us directly about a Redmi Pad SE. The game froze even on Low graphics, making it unplayable. In landscape, reaching the central spell bar was difficult. The tester suggested placing configurable spell buttons beside Jump.

**About your production readiness — changes following feedback**

> We reduced graphics work on mobile Low, prepared combat effects before play and added a local frame timing report. We moved spells beside Jump and added three layouts with swappable spell and potion slots. The Redmi Pad SE retest is pending.

**Readiness decision** remains open. Update it from real tester outcomes and unresolved issues before applying. Automated checks are developer evidence and must be kept separate from participant feedback.
