# Velthrain device settings

In the 0.32.0 (3200) Android and iOS apps, open **Device settings & haptics** from the game menu. Choose **Low**, **Balanced**, **High** or **Ultra** graphics, set game volume and switch combat haptics on or off. Tap **Apply** to save on this device. **Cancel** discards edits. The defaults are Balanced, 45% and haptics on. Feedback depends on device support and system settings.

The loading screen shows web page progress. **Reconnect** retries failed loads. The [live game](https://relax.inspaired.tech/velthrain/) must also serve the matching web code for the native menu and feedback to work.

## Launch and recovery

The Android and iOS clients check `document.documentElement.dataset.startup` after navigation finishes. During `loading`, they repeat the check every 200 ms within the original 35-second deadline. A `ready` message enables device settings and reveals the game. An `error` message reveals the web page’s **Reload** action with the settings bridge inactive. A failed navigation or timeout gives the player a native retry screen. Each reload or language change starts a fresh navigation and invalidates earlier callbacks.

Older web pages without an explicit state use a visible game or menu button as a fallback. After a web build, run `node tests/mobile-startup-browser.mjs` with Chromium and repeat with `WEBKIT_BIN` set to the Playwright WebKit executable. This checks both launcher expressions, delayed Czech loading, the English menu and a failed download followed by a retry. Also verify the actual covers, timeouts and haptics on devices.

## Integration

Both clients restrict the settings bridge to the main game document. Android transfers a dedicated message port to the game origin. iOS checks the sending frame and URL in WebKit. Neither client exposes general native method calls. The interface accepts one string of at most 48 characters.

Tapping the [privacy policy](https://relax.inspaired.tech/velthrain/privacy.html) opens the system browser. The contact link opens a mail composer addressed to the published support address. These actions leave the game loaded and give neither destination a settings bridge. The launchers accept only those exact addresses, with optional English or Czech fragment on the policy.

| Call to `window.VelthrainNative` | Action |
| --- | --- |
| `settings` | Open the native sheet or dialog |
| `sync` | Request saved device preferences |
| `prefs:1.25:0.45` | Update graphics and volume from game controls |
| `cast`, `hit`, `hurt`, `level` | Request foreground feedback, limited to once every 120 ms |

The game listens for `dd-native-settings` on `window` at startup. Startup, sync and Apply send a custom event with numeric `detail.quality` (0.75, 1, 1.25 or 2), numeric `detail.volume` (0–1) and boolean `detail.haptics`. Only the native controls can change haptics. The bridge carries no player names, credentials, chat or world data. Android uses private preferences and the iOS privacy manifest declares [app-only UserDefaults access](https://developer.apple.com/documentation/technotes/tn3183-adding-required-reason-api-entries-to-your-privacy-manifest).

## Device checks before release

1. Launch offline in landscape. Reconnect after restoring the network and verify the loading cover clears.
2. Open the sheet during play, rotate, change all three settings and cancel. Confirm the original values remain.
3. Apply changes, toggle sound in the game and relaunch. Check both menus reflect the saved values.
4. On supported hardware, cast, land a hit, take damage and level up. Disable haptics and repeat. Check that backgrounding suspends feedback.
5. Export a private party mage with the system picker, then reopen settings. Check the two operations remain independent.
6. Under **Privacy & safety**, open the policy in English and Czech. Return to the game. Open the support composer and cancel without sending. Confirm other outside links are blocked.

See [mobile builds and verification](README.md) for SDK requirements and test artifacts.
