# Dark Dance mobile clients 0.11.0

The [0.30.0 game release](https://github.com/mirdadusi/dark-dance/releases/tag/v0.30.0) includes the 0.11.0 Android test APK and iOS Simulator archive. Both clients carry the [MIT license](../LICENSE), the [M.I.R.D.A. philosophy](../PHILOSOPHY.md) and third-party notices for their build. The [current notices](../THIRD_PARTY_NOTICES.md) cover the game they load. Local builds go to `mobile-builds/`.

In the local 0.31.0 game, diagnostics show the game and client versions separately. For example, an existing iPhone launcher identifies as **Game 0.31.0 · Client iOS 0.11.0** when connected to that build. The Android and iOS package versions remain 0.11.0, build 1100. No new native binary is included in this development milestone.

Both app targets load the same live [Ashen Vale](https://relax.inspaired.tech/dark-dance/) as the browser. The Android app uses Android System WebView. The iPhone and iPad app uses WKWebView. The game downloads from the server at launch, so gameplay updates reach all three clients together. Each native app needs internet access and WebGL 2.

Sign out before switching devices, then sign in with the original public mage name and password. Characters, progress, friends, clans and marketplace listings follow the account. Each app has its own persistent web storage for solo mages and private party return keys. Export a private party mage before removing the app. A solo save stays in the app on its original device.

The clients support portrait and landscape, safe areas and a retry screen for failed loads. A broken game socket returns the player to the game's sign-in flow. The clients do not collect credentials or request storage, camera, contact or location permissions. The Android back action opens the pause menu or backs out of the active panel.

**0.30.0 · Words of the Vale** adds English and Czech in the remote game. Choose a language at sign-in or in Settings. Each web view keeps its own preference. The game still uses the original high-detail assets, adjustable graphics and touch controls. The app package version is unchanged.

**0.29.0 · The Cinder Ring** adds a jump button to the right of the play area. Use a second finger to jump while steering. Choose **Menu → First steps** for an optional guide. The ring and roster work through the same HTTPS client. Use an account’s original name to sign in, then choose a character. Scene resolution and shadows are saved in that device’s web view. The service worker can reuse fingerprinted textures where supported. The clients still require a network connection to load the game.

**0.28.0 · Steady Stride** changes the game delivered to the existing web views. Pinch or spread two fingers over the world to zoom. Try steering with one thumb and orbiting or casting with the other. Compare the recent frame readout in Settings after rotating the display. See the [device budget and test plan](../vault/guide/frame-time.md). The native launcher version remains separate from the game version.

In **0.27.0 · A Nail for the Sky**, tap Othrys on the Mireth map and board the cliff railway in Yewbridge. In Chalkhaven tap the radar to see the railway chart. Touch a weighing stone to add it or touch it again to remove it. In Redwatch choose the tracing with both gold stars inside the rings. Rehearse either warden in the Vale under **World Map → Atlas → New Horizons → Othrys**. The hosted web update uses the existing native clients.

In **0.23.0 · An Hour Without Stars**, take the icebreaker to Norrveil, choose Lethra on the map and board the ice skiff in Skallvik. Tap the belfry numerals and meridian controls in the Lunar Charts.

In **0.22.0 · The Unstruck Bell**, travel to Orsava via the Red Scar, then choose Dhoram on the map in Veyra. Both dungeons use the same timed interactions on tap and keyboard.

The 0.11.0 clients also load the 0.21.0 Against the River update. Choose **World Map → Eirn**, board the ferry, then choose **Selka** on the Eirn map and take the cutter in Gullwatch. Drag upwards to see the sky. Use the compass to reset. To see the spells on your equipped mage, select your portrait in **Combat Codex**. Choose a human, dark elf or dwarf in **Character → Appearance**. At a waystone tap **World Map → Norrveil**, then board the icebreaker to Hushwater. To return to the Vale’s dungeons, use the southern pier, travel to Ashen Crypt or Embervault, reopen the map and select a lower floor. Tap **Rifts** below the minimap or choose **Rifts & Spell Marks** in the game menu. Use the same public sign-in to keep your earned marks across devices.

## Settings and safety

The [native settings guide](native.md) covers the loading screen, device controls and combat feedback. **Settings → Controller guide** explains standard controller mappings. Touch profiles start at Balanced. Adaptive resolution reduces scene detail below 27 frames per second over a sustained interval. Text and touch targets retain their layout.

**Friends → Privacy & safety** controls incoming chat, new friend requests and trades. Reports can include a message that the server delivered to the reporting player. The [moderation guide](../src/server/MODERATION.md) covers private review and sanctions. The [web deletion page](https://relax.inspaired.tech/dark-dance/?delete=1) also works without installing an app.

## Android

Use Android 8 or later with an up-to-date System WebView and OpenGL ES 3. From the game directory, a developer with a connected test phone can install the test APK with `adb install mobile-builds/Dark-Dance-Android-debug.apk`. This APK has a local development signature. It has no production signing identity.

### Google Play candidate

The Android wrapper is **0.11.0 (1100)**, with package ID `tech.inspaired.darkdance`. It targets Android 16 (API 36), supports API 26 and later, and loads the live web game. The older 0.10.0 APK on GitHub remains a development build. See the [Play checklist](play/README.md) for signing, testing and store materials.

Build from the game directory with JDK 17, Android SDK platform 36, build-tools 36, Node.js, Python 3, ZIP and unzip. Set `ANDROID_HOME` to your SDK directory and optionally `BUILD_TOOLS` to the build-tools folder. The script also supports the Xamarin.Android tools on macOS and the [Android 16 public API stubs](https://android.googlesource.com/platform/prebuilts/sdk/+/refs/tags/android-16.0.0_r1/36/public/android.jar) using `ANDROID_JAR`. Provide the decoded jar file. The tested stubs have SHA-256 `738e68485655e955b2703adfdd838f27b62a2f5fc4f95b2ad1be82ca3d7a9f46`.

For a bundle, set `BUNDLETOOL_JAR` to the standalone [Google bundletool 1.18.3](https://github.com/google/bundletool/releases/tag/1.18.3) JAR. The tested binary has SHA-256 `a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29`. Build tools and platform stubs stay outside the project.

```sh
mobile/android/build.sh --bundle
```

This creates `mobile-builds/Dark-Dance-unsigned.aab`. The build verifies the base module, Android version, permissions, endpoint, notices and integrity. It leaves the signed test APK untouched. Use `mobile/android/build.sh --apk` for a development APK. Set `DD_BUILD_DIR` to an absolute path to isolate test artifacts.

By default, APK builds create and discard a temporary test key. A rebuild with a different signature cannot update an installed APK in place. To keep the same development signature across your own rebuilds, set `DD_DEBUG_KEYSTORE` to a test keystore path outside the repository before your first build. Keep production uploads separate.

## iOS and iPadOS

Use iOS or iPadOS 16 or later. Open `mobile/ios/DarkDance.xcodeproj` in Xcode. For a physical device choose your Apple development team under Signing & Capabilities, select a connected device, and run. The project uses `tech.inspaired.darkdance`. Set a different bundle identifier if your team requires one. The supplied archive is for Apple Silicon Simulator only. Device installation needs signing by the owner.

Run `mobile/ios/build.sh --check-device` on a Mac with Xcode to build the simulator bundle and separately compile an unsigned arm64 iPhone/iPad target. With no simulator runtime available the script bundles PNG icons directly, so both SDK builds can complete. To run the archive on a Mac with a booted iOS simulator, use a fresh directory.

```sh
dir="$(mktemp -d)"
ditto -x -k mobile-builds/Dark-Dance-iOS-Simulator.zip "$dir"
xcrun simctl install booted "$dir/DarkDance.app"
xcrun simctl launch booted tech.inspaired.darkdance
```

## Verification

Run `node tests/mobile-safety-browser.mjs` after building to exercise the page with a simulated native callback, including combat feedback, privacy, reports, both account deletion routes and remote sign-out. Run `node tests/gamepad-browser.mjs` for standard controller input using a synthetic gamepad.

Run `npm run build` then `node mobile/checks/cross-platform.mjs` from the game directory with Playwright Chromium and WebKit available. Set `WEBKIT_BIN` to an alternative installed WebKit Playwright executable if needed. The test starts a disposable loopback server and creates two temporary accounts. It checks WebGL 2, world chat, rotation, touch travel, accepting an elder quest and reopening the same mage on a different engine.

The APK signature, resource alignment and launch activity were checked. Both Apple SDK targets compiled and the simulator archive passed signature and integrity checks. The browser test passed with WebKit and Chromium touch profiles. Native app launch, file pickers, graphics performance, suspension and resume still need hands-on testing on phones. Neither app has been submitted to a store.

## Artwork

`mobile/crest.swift` draws a new star and crescent with the game’s gold and ice-blue colors. Run `swift crest.swift` inside `mobile/` to regenerate the PNG icons on macOS. Run `swift crest.swift --play` there to export just the 512 × 512 RGBA Play icon to `mobile-builds/store-drafts/` without changing the app icons.
