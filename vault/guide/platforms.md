---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Clients, controls and packaging

[Start here](start.md) · [Character rendering](characters.md) · [Source map](source-map.md)

The browser, Android and iOS run the same web game. A native app supplies a **web view**, a browser surface managed by the app. It adds a loading screen, device settings, haptics and file handling. The page handles movement, menus, sound and WebGL rendering. The real-time server steps online worlds. The page itself steps a solo world.

This division is useful when fixing a bug. If Fireball misbehaves on every platform, inspect the shared game code. If only Android's Back button misbehaves, follow `gameBack()` from the activity into the page.

## 1. Start locally and trace the page load

The macOS launchers set the working directory to the project, extend the executable search path and replace their shell with [server.js](../../server.js). They need Node. The server stays alive while its process runs. Closing the terminal can end the local game session.

| Entry point | Default listener | What it serves | Default folder under `~/.dark-dance/` |
|---|---|---|---|
| `npm run dev` | `127.0.0.1:4177` | Vite middleware serving development source | `dev-worlds` |
| `npm start` or [Play Velthrain.command](../../Play%20Velthrain.command) | `127.0.0.1:4177` | The built game in `dist/` | `worlds` |
| `npm run lan` or [Host Co-op.command](../../Host%20Co-op.command) | `0.0.0.0:4178` | The built game on the host's network interfaces | `lan-worlds` |
| `npm run friends` or [Host Friends Online.command](../../Host%20Friends%20Online.command) | `127.0.0.1:4180` | The built game through a temporary tunnel | `friends-worlds` |

Start with the first row in a development checkout with dependencies installed. Use the URL printed by the server. In a separate terminal, check the following local routes while it runs.

```sh
curl -fsS http://127.0.0.1:4177/health
curl -fsS http://127.0.0.1:4177/realm-status
```

`/health` gives the running server's game name, version and online flag. `/realm-status` gives realm information. Both bypass the Vite middleware and return responses marked `no-store`. Neither check exercises graphics, sign-in or a complete multiplayer session. Stop the local process with Ctrl+C. The shutdown handler stops rooms, closes listeners and closes any development middleware or tunnel.

**When a page refuses to connect**, first identify the device. `127.0.0.1` points to the device running the browser. A phone using that address looks for a server on the phone. For an intentional trusted-network test, use the LAN command and the printed private network address in the phone's browser. The installed native apps load their configured HTTPS endpoint. They do not automatically follow the development server.

If another process has the port, inspect its terminal before opening the game again. On macOS `--open` can recognize an existing Velthrain page and reopen it. The original process may still be serving an earlier build. Use a separate port for an isolated development session.

```sh
HOST=127.0.0.1 PORT=4277 npm run dev
```

`VELTHRAIN_DATA_DIR` overrides the default room directory. Use a disposable directory and a separate browser profile for experiments. Keeping only the server directory separate still leaves browser saves on the same origin. Avoid sharing the development server. Friends mode uses [tunnel.js](../../src/server/tunnel.js) and prints a private host link. Share only the intended in-game party invitation. The launcher can also offer to install the tunnel tool when missing.

### Follow one request to the first frame

1. [index.html](../../index.html) supplies the document, manifest link, canvases and controls. `#realm` is the WebGL surface, `#labels` carries the overlay and ordinary HTML holds the menus.
2. [main.js](../../src/main.js) reads `dd.settings`, detects the device, prepares controls and opens the interface. In development the Node server disables hot module replacement. Reload the page after an edit.
3. On entry, `initialize()` imports [view.js](../../src/render/view.js) dynamically, creates the renderer and waits for assets. A failure opens a WebGL help panel. The same catch block covers failed module imports. Check the first console error and failed network request before blaming graphics hardware.
4. For an online session, `connect()` builds a URL relative to the page, changes the protocol to `ws` or `wss` and connects to `party`. Account sessions request `stream=2`. New private [party clients](../../src/net/party-stream.js) request `partyStream: 3` on join, receive a full baseline and then changed fields. A missed send requires a new baseline. Older clients keep receiving full party snapshots. The page expects a reply within eight seconds. [rooms.js](../../src/rooms.js) accepts the WebSocket upgrade at `/party`.
5. The frame loop polls input and draws the scene. The solo branch also calls `step`. On a shared realm the client sends intent and receives state. After an unexpected socket close [reconnect](../../src/net/reconnect.js) allows up to seven attempts within 36 seconds. Public sessions can use a [single-use ticket](../../src/server/return-tickets.js) held in memory for 40 seconds after disconnection. Private parties reuse their saved party key. The host checks admission again. A new baseline replaces the old world. Inputs and purchases are never replayed. A normal sign-out invalidates the ticket and a host restart requires a fresh public login.

[Vite configuration](../../vite.config.js) uses a relative base and separates Three.js into a reusable chunk. A page at `https://relax.inspaired.tech/velthrain/` therefore resolves `party` to `/velthrain/party`. A subdirectory deployment must route both HTTP assets and the upgraded connection to the server's root-relative paths. Preserve the final slash when generating URLs. `VELTHRAIN_PUBLIC_URL` validates a published HTTPS address, including that slash. It does not configure a reverse proxy.

The [Dockerfile](../../Dockerfile) copies an already built `dist/`, the server, source and `ws` runtime. It runs as the Node user with a writable `/worlds` volume. [Compose](../../compose.yaml) binds the container's 4177 to host loopback port 4179 by default and stores worlds in the `campaigns` volume. [Caddyfile.example](../../Caddyfile.example) shows a dedicated hostname. It contains no prefix rewrite for a path-mounted deployment. These files describe the example topology. Confirm a running deployment separately.

## 2. Follow a finger, keyboard or gamepad

[controls.js](../../src/client/controls.js) combines input methods into one object. Movement is a direction in the ground plane. `cast` is a spell index from 0 to 4, with `-1` for no spell. `action` carries a one-off command such as `potion`. `auto` selects automatic aim. `ax` and `az` contain an explicit point when needed.

| Physical action | How the game interprets it |
|---|---|
| WASD, virtual stick or left gamepad stick | Rotate the input by camera yaw and limit the vector length to one. Manual movement cancels a guided route. |
| Touch the ground then release | Choose a destination. An aim point tagged as sky cannot become a walking destination. |
| Drag on the canvas | Rotate the camera horizontally and vertically. A six-pixel threshold keeps minor finger jitter from turning a tap into a drag. |
| Hold the right mouse button | A 230 ms timer starts repeated casting. A deliberate sweep can transfer control back to camera movement. |
| Press a spell button | Save a pending press and track the held pointer. A brief press can survive between simulation updates. |
| Blink with movement | Use the movement direction to supply a target ten units ahead. Gameplay rules determine the final destination. |

Pointer capture keeps an active gesture associated with its originating surface as the finger moves. Watch `pointerup`, `pointercancel` and `lostpointercapture` as well as `pointerdown`. A stuck spell after rotating a device often starts with a missing release path.

[gamepad.js](../../src/client/gamepad.js) accepts connected devices with the standard mapping, four or more axes and at least sixteen buttons. It filters stick drift using a circular **dead zone**. For a left stick pushed halfway along one axis the output magnitude is `(0.50 - 0.18) / (1 - 0.18)`, about 0.39. The camera stick has a 0.22 threshold. The reader distinguishes a button's first press from holding it. Release the controls after changing focus or menus so the next intentional press can be detected.

### Rearranging spells for a tablet

Open **Menu → Settings → Touch controls**. Compact puts three columns and two rows next to Jump, Tall uses two columns and three rows, and Classic centres a single row. The main attack starts beside Jump. Tap two icons to swap them, including the potion. Each tap pair saves immediately on this device. Reset restores the defaults. On viewports below 720 CSS pixels wide or 480 high, the bar uses one row and preserves any explicit order. The preview follows rotation.

[The editor](../../src/client/touch-layout.js) stores the chosen mode and a permutation of six action indices in `dd.touchLayout`. A null permutation follows the active layout's defaults. [The stylesheet](../../src/client/touch-layout.css) moves the original buttons using CSS order. Keep the underlying nodes in binding order so that cooldowns, tooltips, keyboard, controller, held casts and potion use keep targeting the same action. [The browser test](../../tests/controls-browser.mjs) taps the old potion position after a swap and checks that casting actually costs mana.

### Why short taps survive a slow frame

The online sender wakes at 30 Hz when the socket is open and its queued bytes are below 64,000. [control-channel.js](../../src/net/control-channel.js) suppresses unchanged idle samples and most small direction changes within 160 ms. A new cast, action, start, stop or sharp turn can be sent immediately on the next poll. [realm-input.js](../../src/server/realm-input.js) holds the latest pending cast, preserves up to eight accepted actions in order and expires movement after 300 ms without a fresh movement sample. A button-only action preserves the direction and original expiry. Sending explicit zero axes stops movement.

Try this in a development checkout to see how movement and a tap differ.

```sh
node --input-type=module <<'JS'
import { controlChannel } from './src/net/control-channel.js'
import { acceptInput, inputForStep } from './src/server/realm-input.js'

const send = controlChannel()
const peer = { input: {}, actions: [], lastInput: 0 }
for (const [ms, cast] of [[0, -1], [34, -1], [67, 1]]) {
  const sample = { x: 1, z: 0, cast, auto: true }
  const sent = send(sample, ms)
  if (sent) acceptInput(peer, sample, ms)
  console.log(ms, sent)
}
for (const ms of [100, 150, 400]) {
  const { x, cast } = inputForStep(peer, ms)
  console.log(ms, x, cast)
}
JS
```

The three transmission decisions are true, false and true. At 100 ms the input contains movement and Fireball. At 150 ms it contains movement alone. At 400 ms even movement has expired. This is a local unit exercise. No account or running server is involved.

## 3. Separate display size, rendering cost and audio

**CSS pixels** control layout. **Drawing-buffer pixels** are the samples the renderer shades. Increasing both dimensions by a factor of two creates four times as many pixels. Resizing the drawing buffer can make a scene cheaper without shrinking the buttons.

- [base.css](../../src/client/styles/base.css) sets document defaults and blocks browser touch gestures over the game. [hud.css](../../src/client/styles/hud.css) adjusts controls for coarse pointers and narrow portrait displays. [panels.css](../../src/client/styles/panels.css) restores vertical panning inside scrollable dialogs. Inspect import order in `main.js` and the feature stylesheet when one rule overrides another.
- A safe area is the part of the display unobstructed by system cutouts and controls. The page uses `viewport-fit=cover`. [grimoire.css](../../src/client/grimoire.css) reads inset values at the spell controls. Android applies window insets and iOS constrains the game view to its safe area. Check portrait, landscape and the on-screen keyboard before adding another fixed offset.
- [mobile-runtime.js](../../src/client/mobile-runtime.js) limits render scale by selected quality, device pixel ratio and a mobile pixel budget. At High quality the budget is 2.1 million pixels. For a 1366 by 1024 viewport the budget limit is `sqrt(2100000 / (1366 × 1024))`, about 1.23. The UI can still use the full viewport.
- [Frame timing and display budgets](frame-time.md) cover desktop, phone and tablet. Adaptive resolution watches two-second windows outside menus, responds to repeated stalls as well as low throughput and holds steady 30 Hz output at Balanced. Four smooth windows permit recovery. The [Settings report](../../src/client/frame-report.js) shows recent play time on the device.

[sound.js](../../src/audio/sound.js) creates a Web Audio context on demand. A click on a `data-do` control calls `audio.start()`. Oscillators, noise, envelopes and a stereo hall response generate the sound. A master gain controls overall game volume. [rift-sound.js](../../src/audio/rift-sound.js) handles nearby rifts and warning swells. For a silent cue, check the triggering event, distance, current game volume, page visibility and audio-context state. Keep device volume and mute settings unchanged during diagnosis.

## 4. Handle backgrounding, failed launches and stale pages

The frame loop uses `requestAnimationFrame`, converts elapsed milliseconds to seconds and limits simulation delta to 0.001…0.1 seconds. It returns early for a hidden document. When a running world becomes hidden, the page saves eligible state, resets adaptive sampling and clears held input. Solo opens pause if no panel is already visible. The server continues an online world while the device is away. Sound stops active rift effects and suspends the audio context, then attempts to resume it when visible.

`persist()` runs at checkpoints roughly 2.5 seconds apart during play and on page exit events. It handles different kinds of data.

| Session | What the local browser stores |
|---|---|
| Solo | A serialized world in `dd.solo` |
| Private party | A rejoin token and character summary under the party code in `dd.realms` |
| Shared account realm | This function skips the account save. The server owns the character. |

A browser profile, a web view and another device can hold separate local data. Clearing a site's storage to investigate caching can also lose a solo world or private rejoin token. Reproduce in a separate test profile first. A local save failure produces the **Saving unavailable** message. Keep private mage files, invitation links, host keys, cookies and passwords out of screenshots and logs.

The title change to Velthrain retains the `dd.*` browser keys and the server's `~/.dark-dance/` directory. The host checks `VELTHRAIN_*` environment variables first and falls back to the older `DARK_DANCE_*` names. When checking the new path, keep the same browser profile, protocol, host and port. Use the same server data directory and one writer for the realm. Verify the selected character, private party and solo save separately before changing any old launch links.

[manifest.webmanifest](../../public/manifest.webmanifest) defines a standalone launch with a relative start URL and scope. On a production HTTPS page with service-worker support, `main.js` registers [vale-worker.js](../../public/vale-worker.js) in the game directory. Navigation uses the network with a retry page if the request fails. An active worker also reuses fingerprinted public bundles that the [origin](../../src/server/static-site.js) marks immutable but a shared proxy asks to revalidate. Up to 32 entries of at most 1 MiB each are retained under the game scope. A full or disabled storage area falls back to the network.

The only query accepted for caching is `?tile=<SHA-256 in base64url>` on a signed-off terrain filename. The server verifies the content digest before sending `X-Velthrain-Asset: texture`. The [worker test](../../tests/cache-browser.mjs) exercises both 1K JPEGs and mobile 512 × 512 WebPs behind the proxy. Its separate tile cache keeps up to 16 entries. The two tiers share seven files and have 23 possible files in total, so switching tiers across launches can evict older entries. Accounts, game state, invitations, other queries and mutable artwork stay outside both caches.

The [Vite build](../../vite.config.js) injects the game version into [version diagnostics](../../src/client/mobile-runtime.js). Node reads the manifest directly. Keeping developer scripts out of the web bundle prevents a test command from changing the camera chunk and every chunk importing it. Run the [startup check](../../tests/mobile-startup-browser.mjs) on the final build and compare its files with the deployment copy.

When a release looks stale, compare the running `/health` version with [package.json](../../package.json). Inspect HTML asset names and the first missing response. The production server marks the root page, manifest, worker and mutable artwork `no-cache` with weak content validators. Fingerprinted bundles can stay immutable on a direct host. New builds use new names. Close existing tabs to let a waiting worker activate. A release must include the newly built `dist` directory.

## 5. Follow the native loading screens

[GameActivity.java](../../mobile/android/GameActivity.java) and [Velthrain.swift](../../mobile/ios/Velthrain.swift) load the same configured endpoint, `https://relax.inspaired.tech/velthrain/`. A test in a phone browser against a local checkout exercises different server content from an installed app pointed at this address.

Both projects use `tech.inspaired.velthrain`. The current Android and iOS sources declare **0.32.0 (3200)**. An in-place native update from 3100 must use the matching signing identity and distribution channel. Keep the installation and its data when the hosted game changes. Once a new version is deployed, fully close the app, reopen it online and check the game, launcher and web revision in Settings. On a replacement device sign in to the same realm to reach the online characters. Keep the original device for solo saves and export private party keys separately.

1. The native view shows a cover, starts a 35-second timeout and opens the endpoint. Android uses a WebView with DOM storage and JavaScript enabled. iOS uses WKWebView with a persistent data store and the domain declared in [Info.plist](../../mobile/ios/Info.plist).
2. The native navigation handlers check the game URL. The shipped 0.31.0 clients look for `#panel button, #play:not([hidden])` once at the end of navigation. Chromium can reach that point while the [Czech dictionary](../../src/i18n/index.js) is still downloading. Keep a working loading panel in [index.html](../../index.html) until [main.js](../../src/main.js) opens the initial route. Its [reload handler](../../public/launch.js) runs independently of the game so a failed bundle can be retried under the site's script policy.
3. The `VelthrainNative` bridge exchanges device preferences. Android transfers a dedicated message port. iOS installs a main-frame script at document start and validates the sending frame. The current clients identify themselves as `VelthrainAndroid/0.32.0` and `VelthrainiOS/0.32.0`. The page has its own release version. A player on build 3100 should still see 0.31.0 as their client.
4. The page listens for `dd-native-settings`. It accepts a quality value of 0.75, 1, 1.25 or 2, a volume from zero through one and a boolean haptics flag. The page can request `sync` or `settings`, save `prefs:1.25:0.45` and request feedback for `cast`, `hit`, `hurt` or `level`. Missing or late bridge support is tolerated. Keep this interface limited to device functions.
5. [DeviceSettings.java](../../mobile/android/DeviceSettings.java) and [DeviceSettings.swift](../../mobile/ios/DeviceSettings.swift) maintain the native preferences. [Device checks](../../mobile/native.md) describe Apply, Cancel and physical feedback. Hidden pages and unrelated players' events should not trigger vibration.
6. Android Back dispatches an Escape key event during gameplay. The activity forwards pause and resume, closes the message ports and destroys the web view during teardown. The iOS navigation delegate also handles web content termination. Check each system's actual background and relaunch behavior on hardware.

Private mage file transfer uses a separate path. Android uses a document chooser and a one-use export port for an eligible game blob. iOS checks the download source and expected file name, stages a temporary file and presents a document picker. A new export uses `Velthrain-ABCDE.mage.json` with a five-letter party code. The [importer](../../src/net/online.js) also accepts an earlier `Dark-Dance-ABCDE.mage.json` backup. Keep the export private. A private party token is separate from shared-account sign-in.

The updated Android source checks `document.documentElement.dataset.startup` every 200 ms during startup. The page starts in `loading`. Only `ready` enables the settings port. An `error` reveals the web retry screen without that port. The old selector is a fallback for pages without the attribute. A new navigation, timeout, failure or teardown cancels the previous check. The original 35-second deadline still applies.

Run [the mobile startup test](../../tests/mobile-startup-browser.mjs) with `node tests/mobile-startup-browser.mjs` after building. It holds the Czech file back and samples the original selector at the load event, checks the new Android probe, then releases the file and tests sign-in controls. Repeat with `WEBKIT_BIN` to cover WebKit. Waiting for the account form before testing the old selector would hide the timing bug.

## 6. Run checks at the right level

Start with the following fast checks. They use the installed checkout and require no live account, simulator or public endpoint.

```sh
node --test tests/client-build.test.js tests/client-archives.test.js
node --test --test-concurrency=2 tests/gamepad.test.js tests/mobile-runtime.test.js tests/traffic.test.js tests/rift-sound.test.js tests/housekeeping.test.js
npm run notices:check
npm run clean:preview
```

The archive tests use Python 3 and tiny local fixtures. They leave any real builds alone. The other tests exercise application identity, privacy links, controller state, device settings, pixel budgets, input expiry, scheduled audio events and capture selection. They do not execute Java or Swift. A sound test can check timing without proving how a warning sounds through a small speaker.

For a **browser integration** run, use a checkout with the project Playwright engines available. Each script below starts its own loopback server and uses temporary world data. Check the indicated port is free. The first, second and fourth examples use development mode to inspect the current sources. The safety script exercises deletion flows with disposable accounts.

| Command from the repository root | Default port | What to watch |
|---|---|---|
| `node tests/gamepad-browser.mjs --dev` | 4968 | A simulated standard controller drives real game frames. Check release, menu navigation and focus changes. |
| `node tests/dhoram-browser.mjs --dev` | 4986 | The Dhoram journey, touch interaction and visual checks. Supplying `WEBKIT_BIN` selects the WebKit branch on 4997. |
| `node tests/mobile-safety-browser.mjs` | 4973 | The web contract for device settings and the disposable account deletion paths. Use a current web build. |
| `node mobile/checks/cross-platform.mjs --dev` | 4982 | Chromium and WebKit share a local realm, exchange chat, rotate, accept a quest and sign back in through a different engine. |

Run [the cross-platform check](../../mobile/checks/cross-platform.mjs) without `--dev` for the production bundle. It reads the actual WebView identifiers from Java and Swift, checks the Settings display against each platform manifest and compares the hosted version against `package.json`. Taking both version numbers from the web package would hide differences between the installed client and downloaded game. The check uses browser engines and simulated viewports. It cannot certify hardware feedback, native file dialogs, OS Back gestures, signed app installation or store submission. After changing the bridge or layout, repeat the offline launch, rotation, settings round trip, held cast, backgrounding and reconnect on the affected device.

## 7. Build, inspect and package

Before producing artifacts, inspect free space and the proposed capture cleanup. [housekeeping.mjs](../../tools/housekeeping.mjs) scans matching single-link image and video files directly under `test-results/`. Captures over seven days old are eligible. After the newest captures fill 32 MiB, further captures older than six hours are eligible too. The script checks identity and modification time again before removal. The same commands inspect Vite's timestamped config files in `node_modules/.vite-temp` and temporary `deps_temp_XXXXXXXX` folders in `node_modules/.vite`. Only recognised outputs older than 24 hours qualify. Unknown files, nested directories, links and changes after inspection prevent cleanup. Keep `deps` for the next run. A build checks a 512 MiB reserve. Native SDK tools can need considerably more working space than this lower bound.

```sh
df -h .
npm run clean:preview
```

| Command | Result | What the script verifies |
|---|---|---|
| `npm run build` | Production web files under `dist/` | The npm prebuild applies eligible capture cleanup and checks free space. Then notices are checked and Vite bundles the game. |
| `mobile/android/build.sh --apk` | `mobile-builds/Velthrain-Android-debug.apk` | Android SDK tools compile the launcher, sign with a development identity and verify the resulting APK. |
| `mobile/android/build.sh --bundle` | `mobile-builds/Velthrain-unsigned.aab` | Bundletool builds and validates the unsigned bundle. [verify.py](../../mobile/android/verify.py) checks packaged data and manifest expectations. |
| `mobile/ios/build.sh` | `mobile-builds/Velthrain-iOS-Simulator.zip` | Xcode builds an arm64 simulator app. The script checks its resources, metadata and ad-hoc signature, then verifies the extracted archive. |
| `mobile/ios/build.sh --check-device` | Simulator archive plus a temporary unsigned device compilation | Checks the device SDK target separately. An installable signed device release remains separate work. |
| `npm run package` | `Velthrain.zip` | Rebuilds the web client and stages the project through [package.mjs](../../tools/package.mjs). |

The [Android script](../../mobile/android/build.sh) uses SDK platform 36 and direct build tools. [AndroidManifest.xml](../../mobile/android/AndroidManifest.xml) declares minimum SDK 26, target 36 and the Internet permission. For a bundle supply the configured `BUNDLETOOL_JAR`. The [iOS script](../../mobile/ios/build.sh) uses Xcode, verifies the app-bound domain and checks [PrivacyInfo.xcprivacy](../../mobile/ios/PrivacyInfo.xcprivacy). Both scripts use temporary build trees and support an absolute `DD_BUILD_DIR`. Read [mobile setup](../../mobile/README.md) for the expected tools.

The game ZIP contains an explicit list of files including the built game, editable sources, documentation, tests, selected screenshots, launchers and `node_modules/ws`. The filter excludes common credential, save and build formats. Inspect the archive contents before distribution and keep private files outside the project.

Run `node tools/package.mjs --check-clients` to inspect the optional Android debug APK and iOS simulator ZIP under `mobile-builds/` without building or writing an archive. An absent file is omitted. For a web release, `node tools/package.mjs --check-clients --web-only` skips both, and `npm run package -- --web-only` builds the project ZIP with neither binary. The Play upload AAB is always excluded.

During normal packaging the [archive check](../../mobile/checks/archives.py) examines the staged files again. It uses Python 3, plus Android SDK `aapt2` when an APK is present. It compares identifiers, native versions, build numbers, WebView markers, privacy settings and the three notice files with the checkout. If a binary is stale, rebuild that test launcher or choose a web-only package. The check covers metadata and content. Use each native build script and its signing checks for new artifacts, then test on real hardware before distribution.

### Credits and dependency changes

[credits.js](../../src/client/credits.js) displays [the project license](../../LICENSE), [M.I.R.D.A.](../../PHILOSOPHY.md) and [third-party notices](../../THIRD_PARTY_NOTICES.md) in the running client. The philosophy file states that it adds no license conditions. Both native builds carry copies of the three documents.

[notices.mjs](../../tools/notices.mjs) reads the lockfile, compares shipped packages with installed versions, collects license texts and lists texture credits. The list of shipped packages is explicit. A new runtime dependency needs a human review of its role in the bundle. When changing a dependency or asset, check its provenance, update the generator's classifications and credits, regenerate with `npm run notices` and review the resulting diff. Run `npm run notices:check` again. Vite also emits `dist/licenses.md`. These checks detect inconsistencies in the recorded inventory. They do not decide whether a newly proposed redistribution is permitted.
