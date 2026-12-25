---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Texture delivery and GPU memory · 0.34.2

On 25 December 2026 UTC, the [mobile path](../design/texture-delivery.md) reduced encoded artwork by 30.6% on a fixed route. [Directional shadow storage](../design/shadow-target.md) saved 12 MiB of requested world texture storage on Ultra. Low already had shadows disabled and its steady texture footprint was unchanged. Keep the existing frame-rate targets and the public cap of 200 simultaneous players.

## What was measured

Compare 0.34.1 (`5e80a37`, bundle `DTHq_FMD`) with the final 0.34.2 build (`ojwXY2b0`) on an Apple M2 Pro MacBook using Chromium 159.0.8154.113 and ANGLE Metal. The Android profile uses a touch viewport, device scale and rendering settings. It cannot reproduce the Redmi Pad SE's GPU, WebView, available memory or heat. No production players or tester reports were part of the comparisons.

The [allocation observer](../../tests/asset-budget-browser.mjs) followed four street views and three Sanctuary views with six companions, including a turn away from an attack. Each revision ran its own Vite server and its own asset revisions. The test stops on budget violations or increases over the reference. All values below are bytes. Art counts encoded image bodies, excluding transport headers.

| Profile and release | Art | Peak textures | Peak geometry buffers | Draws | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low 0.34.1 | 13,331,915 | 61,623,244 | 36,785,598 | 686 | 2,612,027 |
| Low 0.34.2 | 9,249,800 | 61,623,244 | 36,785,598 | 686 | 2,612,027 |
| Ultra 0.34.1 | 13,331,915 | 169,545,060 | 46,654,780 | 1,196 | 9,436,132 |
| Ultra 0.34.2 | 13,331,915 | 156,962,148 | 46,654,780 | 1,196 | 9,436,132 |

The probe observes WebGL allocations and explicit deletions on the world canvas. It counts requested formats, levels, cube faces, vertex and index buffers, treating 24-bit depth as four bytes per texel. It excludes the separate portrait context, CPU copies, driver alignment and compression, renderbuffers, the default framebuffer, MSAA storage and garbage collection. It cannot measure physical GPU residency. The test intentionally queries bindings during allocation, so frame times come from a separate run.

## Image checks and fallback

* The [eight Low variants](../../tools/mobile-tiles.mjs) reduced 7,295,665 bytes to 3,213,550. A local sequential in-memory decode and filter pass took 179.4 ms for the JPEGs and 54.8 ms to decode the WebPs. These times include data URL overhead and exclude network, pixel readback and GPU rendering. The work overlaps other jobs in play. All 2,097,152 RGBA pixels read back identically. Other decoders can differ.
* Both routes still loaded 18 art files, including all three 1774 × 887 face sheets. The [paired scene check](../../tests/visibility-browser.mjs) retained head geometry, poses, label pixels, combat warnings, drawing sizes, multisampling and draw budgets. The most changed view had 47 changed pixels out of 406,068 on Low and 197 out of 5,184,000 on Ultra. All 14 views passed the existing 99.98% agreement and color-error limits. Small edge differences remain.
* [Recovery checks](../../tests/ground-tiles-browser.mjs) damaged one compact file and supplied another at the wrong size. Both original maps finished before the upload queue drained. With bitmap support disabled the eight originals remained full size. The [shared proxy simulation](../../tests/cache-browser.mjs) checks both extensions, including stale revisions. A new renderer after an interrupted Low launch must select its own quality and ignore late completions from the old attempt.
* In the [shadow override check](../../tests/shadow-target-browser.mjs) a tower shaded 0, 4,111, 0, 4,197 and 4,111 pixels as the setting went from Off to 1024, Off, 2048 and back to 1024. The restored image matched exactly. The [Three tests](../../tests/shadow-target.test.js) check depth parameters, shader refresh and release of the old target.
* The [Basis evaluation](basis-0342.md) found visible normal changes or additional transfer cost at the tested settings. No codec or experimental maps ship. The [rights inventory](../../tools/asset-rights.json) records the source and variant digests. The [credits](../../THIRD_PARTY_NOTICES.md) cover the 23 Poly Haven maps including the eight derivatives.

## Production client on loopback

The [production profile](../../tests/render-profile.mjs) uses a fresh browser, a disposable level-ten online character and a local game server. Cold and cached times measure account submission through the first playable frame. Cold transfer includes scripts, UI and all resources in the browser's timing list. The budget route above measures scene artwork only.

| Preset and drawing buffer | Cold bytes before → after | Cold ms before → after | Cached ms before → after |
| --- | ---: | ---: | ---: |
| Low 822 × 494 | 16,407,863 → 12,323,648 | 1,663 → 1,068 | 1,431 → 900 |
| Compact 658 × 395 | 16,407,863 → 12,323,648 | 1,599 → 1,200 | 1,450 → 1,401 |
| Ultra 2880 × 1800 | 17,967,530 → 17,965,430 | 1,652 → 1,619 | 1,450 → 1,468 |

The final pair saved 24.9% of cold transfer on mobile and 2,100 bytes on Ultra. Each cached visit transferred 3,945 bytes. Both builds reported about 60 fps in exploration and combat with successful hits. A single pair of short trials cannot establish a lasting change in frame rate or startup time.

An earlier candidate (`DQGypTwf`) had a longer Ultra school menu frame, so we repeated twice with the launch order reversed and then restored. Longest frame intervals were 33.3, 33.3 and 50.0 ms on 0.34.1 and 50.0, 33.3 and 33.3 ms on 0.34.2. Both versions recorded a menu p95 of at most 16.8 ms in each trial. The browser observed all eight school interactions per run. Longest click to next frame across those trials was 18.5 ms before and 18.1 ms after. Median Ultra cold launch was 1,635 ms on both versions. Median cached launch was 1,467 ms before and 1,481 ms after. The isolated 50 ms interval remains worth following. These samples show no consistent version-specific increase. The final build measured 33.4 ms for its longest menu interval and 17.1 ms for its longest click to next frame.

## Release checks

The Node suite passed 1,158 tests including 194 executable scenarios and four Vaultbench checks. The [source map](../guide/source-map.md) covers 781 entries. The notices check validated 186 asset paths and digests. The [browser checks](../../tests/asset-budget-browser.mjs) run locally via `npm run test:assets`.

All 19 selected browser scripts passed on the first candidate. They covered image fallback, tablet menus, local profiling, diagnostics, mobile startup, controls, proxy caching, Ultra clarity, trees, landscape, monster rendering, doors, weather, sky lighting, the Commons, the Cinder Ring, mobile safety, responsiveness and reconnects. Both Ultra clarity views retained a 64,016-triangle hero, 2048-pixel shadows, environment lighting and multisampling. The [indoor route](../../tests/doors-browser.mjs) completed the Cathedral and Observatory visits, conversations, quests and save recovery.

The first deployment check stopped before upload because a newly added developer command had changed the production JavaScript. The browser was importing the whole package manifest to read one version number. The [build](../../vite.config.js) now injects the version directly. The [startup check](../../tests/mobile-startup-browser.mjs) caught the extra script before the fix. We repeated it along with diagnostics, all three production profiles, the 14 visual comparisons and both allocation probes after the change. The release retained the same artwork, geometry and texture budgets.

## Live rollout

The [source revision](https://github.com/mirdadusi/velthrain/commit/b34cde84c07402701c6e0938de4abd6bf886c4d6) went live at [Relax → Velthrain](https://relax.inspaired.tech/velthrain/) on 25 December 2026 at 15:43 UTC. The hosting copy rebuilt the identical client and passed 1,158 game tests, 21 Relax tests and 10 integration and retention tests. The script checked for an idle service twice, verified the private backup and retained the previous release for rollback. All 100 web files matched the local build by SHA-256. A second backup verification passed after restart. The roster, marketplace and progress identifier matched the pre-switch checkpoint.

The public health endpoint reported 0.34.2. Three fresh readiness samples showed zero failures, warnings or critical alerts and a capacity of 200. A fresh Czech touch session reached the account form twice without HTTP errors or page exceptions. The start screen transferred 1,693,968 bytes cold and 2,463 bytes on reload. These measurements stop before login. The mobile forest texture and its original matched their local digests over HTTPS. Both received the origin texture header. The service worker stored the 397,502-byte WebP behind the shared proxy.

No player login, public load test, native release, paid runner or additional capacity was required. The existing hosting allowance covered the rollout. Reopen the [installed game](../../mobile/README.md) online to load 0.34.2. The native version remains separate.

## Reproduce

Use the installed dependencies and an isolated checkout of 0.34.1 as `$REFERENCE`. The two browser comparison tools accept a checkout without a build. Build each release separately for the production profiles. Run timing checks in isolation on the same machine and give each profile a new label.

```sh
df -h .
npm run clean:preview
npm run build
node tools/mobile-tiles.mjs
node tests/ground-tiles-browser.mjs
node tests/cache-browser.mjs
node tests/shadow-target-browser.mjs
node tests/asset-budget-browser.mjs "$REFERENCE"
node tests/visibility-browser.mjs "$REFERENCE"
for preset in redmi compact mac
do
  npm run profile:render -- "$preset" textures-trial
done
```

[Repeat on physical hardware](../guide/frame-time.md#measure-one-minute-on-a-tablet) using the same account, Low settings, landscape view and known route. Record first and returning visits, a school change, a city turn, a dungeon entrance, combat and heat after extended play. Keep player identifiers and raw reports private.
