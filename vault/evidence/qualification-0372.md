---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Velthrain 0.37.2 release decision

**Hold public rollout.** On 26 December 2026 the candidate passed local upgrade, rollback and gameplay checks. Keep the public ceiling at **200 simultaneous players**. This stage establishes no new hosted capacity. [0.36.0](reliability-0360.md#live-rollout) is the last recorded deployment. No deployment, GitHub release, native distribution, store submission or public load test is part of this decision.

## Tested build

The [procedure](../design/release-checks.md) used the existing Mac with Apple M2 Pro, Node 26.15.1, Chromium 159 and Playwright WebKit. It used the existing dependency installation for the candidate and the [0.36.0 reference](https://github.com/mirdadusi/velthrain/commit/a80fed5676027bac47e1fad9b0c5dedbc466f7cc). The reference recreates the source revision locally. The deployed bytes were not fetched.

| Identity | Value |
|---|---|
| Web entry | `assets/index-mKc4t13t.js` |
| Source and checks, SHA-256 | `21292264c3fda561c1fd8aa986ec06ab4ad5ec72efbd25407f7466cf319a4ad4` |
| Production directory, SHA-256 | `4ed2234240ba63ab425b299fcca80eddec2248db3cdba9cdf9d2e619b0509061` |
| Native source versions | Android and iOS 0.32.0, build 3200 |

The repository suite passed 1,337 tests with zero skips, including 238 Vaultbench scenarios. Separate vault and language checks passed four tests each. The regenerated source map contains 859 entries. The [architecture audit](../guide/stability.md#architecture-review-and-change-discipline) found no cycles or unreachable modules. The new [release scenarios](../requirements/DD-081-release.md) showed that the previous check missed an edited server entry and a replaced browser module. Both now reject the changed candidate.

## Save and rollback evidence

The [three upgrade drills](../../tests/recovery-drill.test.js) started from real earlier code, disposable accounts, an open listing and an invitation world. After terminating the candidate before admission, the old host reopened its own verified snapshot. On a separate copy the new program processed deletion, recovery, a sale and direct trade before an abrupt stop. A stale restore was rejected. The latest copy preserved both balances, item counts and the invitation. Old credentials, a consumed recovery code and stale tickets failed. Each row below is one local run in milliseconds. Post-crash columns measure elapsed time from interruption.

| Previous game | Pre-admission rollback | Backup | Staged | Listening | First sign-in | Reconciled |
|---|---:|---:|---:|---:|---:|---:|
| 0.35.0 | 608 | 192 | 388 | 699 | 1,416 | 1,606 |
| 0.36.0 | 629 | 200 | 406 | 618 | 1,322 | 1,502 |
| 0.37.1 | 618 | 196 | 433 | 642 | 1,371 | 1,551 |

Both browser engines ran the [staged switch](../../tests/release-browser.mjs). An old service worker and the same profile survived the route change, rollback before play and forward switch. The level-20 mage retained appearance, weapon 7, armor 6 and talents 8/5/6. Cached entries stayed within the assets path. Health, availability, 200 seats and two fresh private dashboard samples were checked. One Chromium run logged a transient clock warning during startup and recovery before the final clean sample. Neither host had public players. Review the clock under sustained load before promotion.

The [account exercise](../../tests/commons.test.js) restored a private backup, processed moderation, changed credentials, reopened twice, retained privacy settings and allowed deletion during suspension. The related report disappeared while the other account remained usable. [Expired decisions](../requirements/DD-066-offline-recovery.md) now lose authority at 30 days even between cleanup passes. The source archive still verified. These tests assume surviving storage. An independent protected copy, host replacement and reconciliation after site loss remain unverified.

## Platform decisions

| Path | Observed locally | Remaining evidence |
|---|---|---|
| Desktop web | 20 selected Chromium suites and nine WebKit suites passed. Both covered update, focus, diagnostics, viewport, controls, languages, tablet menus, mobile startup and caching. | Longer interactive MacBook sessions, Safari with VoiceOver and a hardware controller. |
| Android | Pixel 5 browser profile shared play with WebKit. The Android launch probe handled delayed loading and retry. The installed JDK and Xamarin tools lacked Android 36 platform stubs, so the APK build stopped before compilation. | Build with a verified API 36 SDK, install through the existing channel, verify launcher and game versions, check saves, permissions, TalkBack and real devices. |
| iOS and iPadOS | Xcode 26.1 compiled arm64 simulator and unsigned device targets. The temporary simulator archive passed ad-hoc signature and [archive checks](../../mobile/checks/archives.py). iPhone 13 browser profile joined the shared game. | No simulator runtime was installed. Native launch, device signing, installation, VoiceOver and testing on iPhone and iPad remain open. |
| Local multiplayer | Browser profiles exchanged chat, rotated and took an elder quest. The WebKit player signed back in on Chromium at the waterfall. Connection interruption tests covered public and private return. | No encrypted public path measurement, live upgrade, hosted restore or endurance claim. |

The browser profiles used the real launcher identifiers from Java and Swift after the [cross-platform test](../../mobile/checks/cross-platform.mjs) previously passed the game version as a client version. Both now report game 0.37.2 and client 0.32.0 separately. Tests use synthetic inputs and profiles. They do not execute the mobile web views.

## Player feedback and controls

* **Tablet performance** remains open. The [Redmi Pad SE feedback](../../mobile/play/closed-test-feedback.md) includes freezes, difficulty reaching spells, and earlier 15 fps gameplay. The tester later reported better menus and remaining character and motion issues. Repeat the [tablet minute](../guide/frame-time.md#measure-one-minute-on-a-tablet) followed by a 20-minute city, dungeon and combat route on the tablet. Record frame tails, blur, dots, thumb reach and clarity at Low and the preferred setting.
* **Graphics** passed the [paired budget check](../../tests/asset-budget-browser.mjs) against 0.36.0. Sampled texture, geometry and encoded art bytes matched on Low at 822 × 494 and Ultra at 2880 × 1800. Draw calls in the street and sanctuary matched at 409/284 and 673/530 respectively. This measures resource use on the Mac. It cannot predict tablet frame rates.
* **Camera and movement** need another physical check of solid trees, rocks and buildings. The [contact suite](../../tests/contact-browser.mjs) passed on Chromium. The earlier iPad zoom recovery was confirmed by the player. Both engines passed the simulated zoom, rotation and return checks on this candidate. Both covered four desktop and 20 mobile layouts.
* **Keyboard, touch and language** checks reproduced lost Settings focus and a missing sound state. The [fix](../design/menu-focus.md) keeps navigation in the dialog and expands core touch close buttons to 44 CSS pixels. English and Czech navigation passed. The two corrected map and victory strings still need in-context inspection. The gamepad replay now samples neutral after synthetic page hiding, which disarms the pad. Real assistive technology coverage remains open.
* **Combat response** used ten local taps per added round trip of 0, 80 and 150 ms. In [Chromium](../../tests/responsiveness-browser.mjs) all 30 entered the preparing state before confirmation. Median local times were 17.5, 16.4 and 16.5 ms. Median confirmations were 53.0, 133.2 and 195.1 ms. These timings describe a DOM cue and server acknowledgement. They exclude hardware display latency.

## Distribution and privacy

* The [notice check](../../THIRD_PARTY_NOTICES.md) verified seven shipped packages, 43 tool packages, 23 texture maps and 186 asset digests. The [rights inventory](../../tools/asset-rights.json) still marks 163 entries for review for both commercial use and redistribution. These comprise 125 previews, 18 illustrations, ten crests, six portraits, three captures and one model. Review the selected files against provenance and permissions before distributing. A digest alone establishes no rights.
* The [package guard](../../tools/package.mjs) correctly rejected local 0.31.0 APK and simulator archives against 0.32.0 sources. A temporary web-only package passed ZIP integrity, license and exclusion checks. All 100 built web files matched byte for byte. The archive contained no mobile packages, private test tree, world saves or files matching the checked key extensions. Older optional client archives remain unusable for this candidate.
* Both engines exercised diagnostic preview, consent, sending to a disposable server, failure handling and deletion. Reconcile deployed practices and provider retention with [the data worksheet](../../mobile/play/data-safety.md) and [policy](../../public/privacy.html) before release. Verify the in-app and [web deletion path](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en) against the intended deployment.
* **Google Play remains on hold.** Refresh the listing images, check the actual track and obtain current tester evidence. The [personal account testing requirement](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) involves at least 12 testers continuously opted in for 14 days before applying for production access. Browser simulations supply no enrollment evidence.
* **Apple distribution remains on hold.** Review account controls against [Apple's deletion guidance](https://developer.apple.com/support/offering-account-deletion-in-your-app/) and assess player content moderation and native functionality against [App Review sections 1.2 and 4.2](https://developer.apple.com/app-store/review/guidelines/). No store account, review or approval was checked.

## Endurance and next decision

The [old two-hour pass and interrupted day](stability-0370.md#two-hour-result-and-interrupted-day) belong to 0.37.0. The candidate check rejected that incomplete sequence. The Mac was on battery during the short tests. A cancellation while waiting for power created no workload or passing report. A full, uninterrupted [observation](../design/day-observation.md) for this candidate is outstanding. Audit the three original journals with the frozen source, account restores and timings. Keep raw reports private.

Before reconsidering a rollout, record the missing device results and sustained observation, resolve distribution checks for the chosen channel, review remaining warnings and confirm the authorized deployment and cost scope. Rehearse the [operator procedure](../design/release-checks.md#decide-and-operate) before opening admission.
