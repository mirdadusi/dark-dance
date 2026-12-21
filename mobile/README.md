# Dark Dance mobile clients 0.10

The [GitHub release](https://github.com/mirdadusi/dark-dance/releases/tag/v0.10.0) includes an Android test APK and an iOS Simulator archive. Both clients carry the [MIT license](../LICENSE), the [M.I.R.D.A. philosophy](../PHILOSOPHY.md) and [third-party notices](../THIRD_PARTY_NOTICES.md). Save individual downloads under `mobile-builds/` to use the commands below.

Both app targets load the same live [Ashen Vale](https://relax.inspaired.tech/dark-dance/) as the browser. The Android app uses Android System WebView. The iPhone and iPad app uses WKWebView. The game downloads from the server at launch, so gameplay updates reach all three clients together. Each native app needs internet access and WebGL 2.

Sign out before switching devices, then sign in with the same public mage name and password. Characters, progress, friends, clans and marketplace listings follow the account. Each app has its own persistent web storage for solo mages and private party return keys. Export a private party mage before removing the app. A solo save stays in the app on its original device.

The clients support portrait and landscape, safe areas and a retry screen for failed loads. A broken game socket returns the player to the game's sign-in flow. The clients do not collect credentials or request storage, camera, contact or location permissions. The Android back action opens the pause menu or backs out of the active panel.

## Android

Use Android 8 or later with an up-to-date System WebView and OpenGL ES 3. From the game directory, a developer with a connected test phone can install the test APK with `adb install mobile-builds/Dark-Dance-Android-debug.apk`. This APK has a local development signature. It has no production signing identity.

Rebuild using JDK 17, Android SDK platform 35, build-tools 35, Python 3 and zip. Set `ANDROID_HOME` to the SDK root and run `mobile/android/build.sh`. Set `BUILD_TOOLS` if your build-tools folder has a different version. The script also supports the Xamarin.Android tools on macOS and the [public API 35 Android stubs](https://android.googlesource.com/platform/prebuilts/sdk/+/refs/heads/main/35/public/android.jar) using `ANDROID_JAR`. Provide the decoded jar file. The tested stubs have SHA-256 `ee568219aa3754977207a8fd849fdbf3a299658dd26dd0907d39ca830587f8aa`.

By default the build creates and discards a temporary test key. A rebuild with a different signature cannot update an installed APK in place. To keep the same development signature across your own rebuilds, set `DD_DEBUG_KEYSTORE` to a test keystore path outside the repository before your first build. Use a separate production signing workflow for distribution.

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

Run `npm run build` then `node mobile/checks/cross-platform.mjs` from the game directory with Playwright Chromium and WebKit available. Set `WEBKIT_BIN` to an alternative installed WebKit Playwright executable if needed. The test starts a disposable loopback server and creates two temporary accounts. It checks WebGL 2, world chat, rotation, touch travel, accepting an elder quest and reopening the same mage on a different engine.

The APK signature, resource alignment and launch activity were checked. Both Apple SDK targets compiled and the simulator archive passed signature and integrity checks. The browser test passed with WebKit and Chromium touch profiles. Native app launch, file pickers, graphics performance, suspension and resume still need hands-on testing on phones. Neither app has been submitted to a store.

## Artwork

`mobile/crest.swift` draws a new star and crescent with the game’s gold and ice-blue colors. Run `swift crest.swift` inside `mobile/` to regenerate the PNG icons on macOS.
