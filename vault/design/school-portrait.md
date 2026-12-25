---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Keeping the school preview responsive

[DD-070](../requirements/DD-070-responsiveness.md) covers the time between input and feedback. The [school panel](../../src/main.js) keeps the canvas when changing tabs. The [portrait renderer](../../src/render/conversation.js) can also keep its unfinished mage when only the school dye, crest and staff colour change. Use the latest selection for the first visible frame. A different canvas, model, equipment or detail tier invalidates the old request. The world and portrait share decoded images and still need separate WebGL uploads.

During a focused 0.33.6 Mac Ultra run on an Apple M2 Pro, the second WebGL context opened in 4.3 ms. Three consecutive portrait texture uploads took 23.6, 25.2 and 35.1 ms. The next geometry buffer upload took 34.4 ms. This instrumented sample shows waits inside those calls and cannot identify the precise driver work responsible.

For a cold portrait, separate the three unmodified face uploads across browser frames and wait for the GPU queue using the existing bounded fence check. The controls remain available during that work. A disconnected surface or a lost context must not receive more uploads. A warm portrait must switch schools without repeating the startup sequence. The first portrait may take longer to appear. No spell, appearance or transaction rules change.

Check [rapid selection and cancellation](../../tests/school-portrait.test.js) and [the level-ten school route](../../tests/tablet-menus-browser.mjs). Record frame timing using [the browser profile](../../tests/render-profile.mjs) on the same display and graphics preset.

## Verification on 25 December 2026 UTC

The original four rapid selections queued four separate portrait jobs. The [regression](../../tests/school-portrait.test.js) now observes one scheduled build. New armour, a new detail tier, a different lineage or a new canvas each replace the pending job. Two more checks exercise separate paint opportunities, a single final fence and cancellation on a detached canvas or a lost context. All 14 portrait, menu budget and loading tests passed. The three existing DD-070 examples also passed.

A separate short trace used fresh Chromium 159.0.8154.113 contexts on the M2 Pro, 1440 × 900 CSS pixels, 2× display scale, fixed Ultra, 2880 × 1800 world buffer and a disposable level-ten online mage. Open the hero panel, begin recording, open Schools, then select tab indices 1, 4, 0, 5, 2, 1, 3 with 150 ms between interactions. Measure gaps between animation callbacks and elapsed time around the portrait canvas's WebGL calls. Record driver calls at or above 1.2 ms and the first context request. The trace ends 300 ms after the final tab. Use the standard browser profile for the broader route including the hero panel opening.

| Focused trace | 0.33.6 · BWcbdWP1 | 0.34.0 · CwYrl6eq |
| --- | ---: | ---: |
| WebGL context creation | 4.3 ms | 3.0 ms |
| Three atlas upload calls | 23.6 / 25.2 / 35.1 ms | 24.6 / 25.4 / 35.8 ms |
| Longest reported geometry upload | 34.4 ms | All below 1.2 ms |
| Longest animation callback gap | 66.6 ms | 33.3 ms |

Individual atlas calls still occupied up to 35.8 ms. The candidate spread that work across frames and the earlier wait inside the geometry upload did not recur. This is one instrumented trace per build. The automation waited for stable controls before clicking, so the first tab change came 66.2 ms after opening Schools in the first trace and 267.5 ms after opening Schools in the second. The job-count test covers overlapping requests independently. The traces cannot establish a typical latency, show that all hitches are gone or predict performance on a physical Redmi Pad SE.
