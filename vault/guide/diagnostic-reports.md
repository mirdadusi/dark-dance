---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Investigating a tester’s performance report

Ask the tester to open **Settings → Game diagnostics** during the affected session. In Czech the path is **Nastavení → Diagnostika hry**. The report is available to solo and online players. **How to play** also offers diagnostics from the menu, where there are no active-play samples. The tester can inspect the complete data, copy a snapshot or close the panel. Where submissions are enabled the tester can choose a problem category, check the one-time consent box and press **Send to developer**. Changing the category clears consent. Keep the receipt code if follow-up or early deletion is needed.

## What is in memory

[The recorder](../../src/client/frame-report.js) overwrites the oldest of 60 summaries. Each covers roughly a second of active frame intervals. The newest can be partial. A long frame belongs to one interval and can extend it. For each interval, the client combines frame count, elapsed time, worst frame, frames taking at least 250 ms, mean game loop time, mean draw and triangle counts, last buffer dimensions and the weather effects tier. The chart caps each bar at 60 fps. The raw counters preserve higher rates. Session percentiles at 1023 mean at least 1023 ms. Individual timeline durations saturate at 60,000 ms.

The [snapshot](../../src/client/diagnostic-report.js) adds startup, renderer preparation, current graphics settings, public build versions, session totals and the longest gap and count of gaps of at least 250 ms between world updates. Menus and hidden tabs break active-play timing continuity. Loading a new world, reconnecting with a fresh baseline or returning home clears play and menu statistics. Startup and first renderer preparation describe the current page. Zero can mean no measurement yet. Closing the page clears the entire buffer. A hard crash before opening the panel leaves no saved report.

## Investigating slow menus

Open the affected panel, switch tabs several times and let the view settle before opening diagnostics. Play FPS excludes time in a panel. Look for the optional `session.menu` block in solo or online reports. Older reports and the title screen lack these measurements.

- `longestFrameMs` and `stalls` measure the longest gap between consecutive browser animation frames with a panel open and the number of gaps of at least 250 ms. A deliberate limit on the background world's rendering rate leaves these callbacks running.
- `responses`, `slowResponses` and `longestResponseMs` summarize estimated menu response times. The clock starts at the browser click timestamp, including time queued before the handler, and ends in a task after the next animation frame. Multiple clicks during that wait contribute one sample starting at the first click. A slow response takes at least 250 ms.

Both maxima saturate at 60,000 ms. Hiding the game or returning to gameplay interrupts a pending measurement. The report contains no menu names, button identities, event timestamps or input text. The estimate measures a chance to repaint. It cannot confirm that pixels reached the display, that a server action succeeded or that a tap generated a click. Compare a cold opening against repeated visits in separate sessions to distinguish initial setup from sustained delays.

## What crosses the network

The [preview](../../src/client/diagnostic-ui.js) checks the existing realm status endpoint without including report data. The local preview is available with uploads disabled. Copying is a separate manual action. Uploads require an explicit choice each time. The body of the single same-origin POST is the displayed JSON. The client omits cookies, sends at most an origin referrer, refuses redirects and does not retry. The server sees ordinary connection metadata. The hosting access log, including IP and browser information, is separate from the report. Keep request bodies out of logs.

The [schema](../../src/net/diagnostics.js) admits only enumerated or bounded values. Do not pass account, chat, input, inventory, device fingerprint or world objects to a report. A receipt identifies one submission and is unrelated to account identity. Reports are untrusted observations. Never authorize a game action or issue a sanction from one.

## Verify and operate

1. Run the tests below against disposable data. Verify that cancelling sends nothing, consent resets when the issue changes, the submitted JSON matches the preview, the receipt can be reviewed and then deleted, and a rate limit causes no background retry.
2. Before enabling uploads, check the [Play worksheet](../../mobile/play/data-safety.md), public policy and provider roles. The same hosted code serves the Android WebView. Keep the intake off while the relevant disclosures are unconfirmed.
3. Set `VELTHRAIN_DIAGNOSTICS=1` in the game service environment and restart during an idle window. The production endpoint requires a matching `VELTHRAIN_PUBLIC_URL` over HTTPS, `VELTHRAIN_TRUST_PROXY=1`, and a loopback proxy that overwrites X-Real-IP and X-Forwarded-Proto. Use the official Velthrain URL or a direct loopback development server. Friends and LAN modes do not accept reports.
4. Check for `diagnostics: true` in the realm status JSON, then use a disposable client with consent. Remove the environment flag and restart to disable intake. Old reports still expire. A queued upload can fail if the operator switches the feature off after the preview loaded.
5. Protect the server's data directory. Exclude its `diagnostics/` subdirectory from backups, deployment archives, static serving and version control. The [inbox](../../src/server/diagnostic-store.js) expires records at 14 days. The service sweeps at startup and once per minute and evicts the oldest first over 256 reports. If a service stays stopped, arrange expiry on the host. A [request](../../src/server/diagnostic-intake.js) can contain at most 24 KiB. Eight simultaneous bodies, six attempts per address and sixty overall per minute bound the intake.

```sh
df -h .
npm run build
node --test tests/diagnostic-*.test.js
node tests/diagnostics-browser.mjs
```

Run the following on the host as an authorized operator with access to the private data directory. Use the same `VELTHRAIN_DATA_DIR` as the game. Replace the sample receipt. The final command removes that one record permanently and is only for a deletion request or disposable test.

```sh
node src/server/diagnostic-review.js
node src/server/diagnostic-review.js show 0123456789abcdef
node src/server/diagnostic-review.js json 0123456789abcdef
node src/server/diagnostic-review.js delete 0123456789abcdef
```

## Reading a report

Compare the same route, build, client, preset and screen size. The private summary groups matching configurations. Its FPS uses total frames divided by total time, so a short last interval cannot skew the result. The interval rows in **show** run from oldest to newest. A sustained 15 fps corresponds to about 67 ms between pictures. Compare loop time, rendering load, resolution and weather at the slowdown. A large loop cost points to work or driver waits on the client. A large gap between displayed frames with little measured loop work deserves GPU, scheduler and power-mode checks. World updates can arrive late because the client was busy, the network was delayed or the server was overloaded. Compare with server timings before assigning a cause. See [frame timing](frame-time.md) for controlled experiments.
