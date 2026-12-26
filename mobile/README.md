# Velthrain mobile clients 0.32.0

Android, iPhone and iPad build **3200** retain the application identifier `tech.inspaired.velthrain` from build 3100. Update in place through the same distribution channel to preserve local saves and preferences. Removing the app can erase solo progress. The app’s settings show the downloaded game version and the installed native client version separately.

The hosted game updates independently. **0.37.2 is a web candidate**. Once it is deployed, fully close the app and reopen it online. In **Settings**, check for **Game 0.37.2** beside the installed client version and the web revision. Keep the existing installation and local data. Try [switching apps and travelling](../vault/evidence/exploration-0346.md) on your usual graphics preset. If a browser zoom or changing tabs interrupts movement, lift your fingers and press the stick again. **Menu → Restore camera and controls** restores the view without signing out. The native version can stay at 0.32.0.

For a tablet check, open **Settings → Game diagnostics → Local performance test**, start measuring and return to the world. Follow the [one-minute route](../vault/guide/frame-time.md#measure-one-minute-on-a-tablet). The [city and combat results](../vault/evidence/visibility-0341.md) were measured on a Mac. A physical Redmi Pad SE check is still pending.

Both clients carry the [MIT license](../LICENSE), the [M.I.R.D.A. philosophy](../PHILOSOPHY.md) and [third-party notices](../THIRD_PARTY_NOTICES.md) for their build. Local outputs go to `mobile-builds/`. Before including the test launchers in a project archive, run `node tools/package.mjs --check-clients`. It checks any local debug APK and simulator ZIP against the corresponding native source and notices. A web release can use `npm run package -- --web-only` to omit both. See the [packaging guide](../vault/guide/platforms.md#7-build-inspect-and-package).

Both app targets load the same live [Ashen Vale](https://relax.inspaired.tech/velthrain/) as the browser. The Android app uses Android System WebView. The iPhone and iPad app uses WKWebView. The game downloads from the server at launch, so gameplay updates reach all three clients together. Each native app needs internet access and WebGL 2.

Sign out before switching devices, then sign in with the original public mage name and password. Characters, progress, friends, clans and marketplace listings follow the account. Each app has its own persistent web storage for solo mages and private party return keys. Export a private party mage before removing the app. A solo save stays in the app on its original device.

The clients support portrait and landscape, safe areas and a retry screen for failed loads. After a brief interruption the game tries to reconnect to the current session. If recovery fails, sign in again. Online credentials go from the game to the server over WSS. Native controls receive no credentials and request no storage, camera, contact or location permissions. The Android back action opens the pause menu or backs out of the active panel.

**0.32.0 · Performance and responsiveness** gives both launchers the same readiness checks. A partially loaded translation can display a Reload button before the game menu is ready. Both clients wait for the page to report its state and expose the web recovery controls if the game download fails. See [startup and hardware checks](native.md). These version numbers describe the source builds. Store availability depends on separate signing and distribution.

**0.31.0 · Safe Return to the Vale** adds optional account recovery. Sign out on all devices. At sign-in choose **Account recovery**, create a code with the original name and current password and keep it offline. Each reset replaces the code. See the [privacy policy](https://relax.inspaired.tech/velthrain/privacy.html) for how the server handles account data.

**0.30.0 · Words of the Vale** adds English and Czech in the remote game. Choose a language at sign-in or in Settings. Each web view keeps its own preference. The game still uses the original high-detail assets, adjustable graphics and touch controls. These settings live in the game.

**0.29.0 · The Cinder Ring** adds a jump button to the right of the play area. Use a second finger to jump while steering. Choose **Menu → First steps** for an optional guide. The ring and roster work through the same HTTPS client. Use an account’s original name to sign in, then choose a character. Scene resolution and shadows are saved in that device’s web view. The service worker can reuse fingerprinted textures where supported. The clients still require a network connection to load the game.

**0.28.0 · Steady Stride** changes the game delivered to the existing web views. Pinch or spread two fingers over the world to zoom. Try steering with one thumb and orbiting or casting with the other. Compare the recent frame readout in Settings after rotating the display. See the [device budget and test plan](../vault/guide/frame-time.md). The native launcher version remains separate from the game version.

In **0.27.0 · A Nail for the Sky**, tap Othrys on the Mireth map and board the cliff railway in Yewbridge. In Chalkhaven tap the radar to see the railway chart. Touch a weighing stone to add it or touch it again to remove it. In Redwatch choose the tracing with both gold stars inside the rings. Rehearse either warden in the Vale under **World Map → Atlas → New Horizons → Othrys**. The hosted web update uses the existing native clients.

In **0.23.0 · An Hour Without Stars**, take the icebreaker to Norrveil, choose Lethra on the map and board the ice skiff in Skallvik. Tap the belfry numerals and meridian controls in the Lunar Charts.

In **0.22.0 · The Unstruck Bell**, travel to Orsava via the Red Scar, then choose Dhoram on the map in Veyra. Both dungeons use the same timed interactions on tap and keyboard.

To explore the regions from **0.21.0 · Against the River**, start at the world map. Choose **World Map → Eirn**, board the ferry, then choose **Selka** on the Eirn map and take the cutter in Gullwatch. Drag upwards to see the sky. Use the compass to reset. To see the spells on your equipped mage, select your portrait in **Combat Codex**. Choose a human, dark elf or dwarf in **Character → Appearance**. At a waystone tap **World Map → Norrveil**, then board the icebreaker to Hushwater. To return to the Vale’s dungeons, use the southern pier, travel to Ashen Crypt or Embervault, reopen the map and select a lower floor. Tap **Rifts** below the minimap or choose **Rifts & Spell Marks** in the game menu. Use the same public sign-in to keep your earned marks across devices.

## Settings and safety

The [native settings guide](native.md) covers the loading screen, device controls and combat feedback. **Settings → Controller guide** explains standard controller mappings. Touch profiles start at Balanced. Adaptive resolution reacts to sustained slow frames and repeated stalls, including on Low. Text and touch targets retain their layout.

**Friends → Privacy & safety** controls incoming chat, new friend requests and trades. Reports can include a message that the server delivered to the reporting player. The [moderation guide](../src/server/MODERATION.md) covers private review and sanctions. The [web deletion page](https://relax.inspaired.tech/velthrain/?delete=1) also works without installing an app.

## Android

Use Android 8 or later with an up-to-date System WebView and OpenGL ES 3. From the game directory, a developer with a connected test phone can install the test APK with `adb install mobile-builds/Velthrain-Android-debug.apk`. This APK has a local development signature. It has no production signing identity.

### Google Play candidate

The Android wrapper is **0.32.0 (3200)**, with package ID `tech.inspaired.velthrain`. It targets Android 16 (API 36), supports API 26 and later, and loads the live web game. See the [Play checklist](play/README.md) for signing, testing and store materials.

Build from the game directory with JDK 17, Android SDK platform 36, build-tools 36, Node.js, Python 3, ZIP and unzip. Set `ANDROID_HOME` to your SDK directory and optionally `BUILD_TOOLS` to the build-tools folder. The script also supports the Xamarin.Android tools on macOS and the [Android 16 public API stubs](https://android.googlesource.com/platform/prebuilts/sdk/+/refs/tags/android-16.0.0_r1/36/public/android.jar) using `ANDROID_JAR`. Provide the decoded jar file. The tested stubs have SHA-256 `738e68485655e955b2703adfdd838f27b62a2f5fc4f95b2ad1be82ca3d7a9f46`.

For a bundle, set `BUNDLETOOL_JAR` to the standalone [Google bundletool 1.18.3](https://github.com/google/bundletool/releases/tag/1.18.3) JAR. The tested binary has SHA-256 `a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29`. Build tools and platform stubs stay outside the project.

```sh
mobile/android/build.sh --bundle
```

This creates `mobile-builds/Velthrain-unsigned.aab`. The build verifies the base module, Android version, permissions, endpoint, notices and integrity. It leaves the signed test APK untouched. Use `mobile/android/build.sh --apk` for a development APK. Set `DD_BUILD_DIR` to an absolute path to isolate test artifacts.

By default, APK builds create and discard a temporary test key. A rebuild with a different signature cannot update an installed APK in place. To keep the same development signature across your own rebuilds, set `DD_DEBUG_KEYSTORE` to a test keystore path outside the repository before your first build. Keep production uploads separate.

## iOS and iPadOS

Use iOS or iPadOS 16 or later. Open `mobile/ios/Velthrain.xcodeproj` in Xcode. For a physical device choose your Apple development team under Signing & Capabilities, select a connected device, and run. The project uses `tech.inspaired.velthrain`. The supplied archive is for Apple Silicon Simulator only. Device installation needs signing by the owner. For App Store Connect use a signed device archive and check [Apple's current SDK requirements](https://developer.apple.com/news/upcoming-requirements/).

Run `mobile/ios/build.sh --check-device` on a Mac with Xcode to build the simulator bundle and separately compile an unsigned arm64 iPhone/iPad target. With no simulator runtime available the script bundles PNG icons directly, so both SDK builds can complete. To run the archive on a Mac with a booted iOS simulator, use a fresh directory.

```sh
dir="$(mktemp -d)"
ditto -x -k mobile-builds/Velthrain-iOS-Simulator.zip "$dir"
xcrun simctl install booted "$dir/Velthrain.app"
xcrun simctl launch booted tech.inspaired.velthrain
```

## Verification

Run `node tests/mobile-safety-browser.mjs` after building to exercise the page with a simulated native callback, including combat feedback, privacy, reports, both account deletion routes and remote sign-out. Run `node tests/gamepad-browser.mjs` for standard controller input using a synthetic gamepad.

Run `npm run build` then `node mobile/checks/cross-platform.mjs` from the game directory with Playwright Chromium and WebKit available. Set `WEBKIT_BIN` to an alternative installed WebKit Playwright executable if needed. The test starts a disposable loopback server and creates two temporary accounts. It checks WebGL 2, world chat, rotation, touch travel, accepting an elder quest and reopening the same mage on a different engine.

Native app launch, file pickers, graphics performance, suspension and resume need hands-on testing on phones. Browser emulation and SDK compilation do not cover those checks. Local builds perform no store uploads.

## Artwork

`mobile/crest.swift` draws a new star and crescent with the game’s gold and ice-blue colors. Run `swift crest.swift` inside `mobile/` to regenerate the PNG icons on macOS. Run `swift crest.swift --play` there to export just the 512 × 512 RGBA Play icon to `mobile-builds/store-drafts/` without changing the app icons.
