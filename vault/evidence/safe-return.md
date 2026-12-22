---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Safe Return · local test record

22 December 2026 · Velthrain 0.31.0 on macOS 26.7.3 arm64, Node 26.15.1. All worlds in the experiments were synthetic. The measurements below used isolated test worlds. The separate release builds include Android and iOS 0.31.0 (3100), both with identifier `tech.inspaired.velthrain`. The [privacy policy](../../public/privacy.html) is available in English and Czech. See the [implementation and rollback procedure](../guide/safe-return.md), [name study](names.md) and [original priorities](../guide/review-030.md).

All 840 tests passed, including 140 executable scenarios. In VS Code, Vaultbench 0.5.1 opened the project view with 69 requirements and links to all six new requirements, the implementation guide, this test record and the title study. The source map checked 655 entries. The production web build passed. Only the targeted browser journeys below were run.

## What survives a failure

- [Clan writes](../../tests/clan-save.test.js) and [room tests](../../tests/rooms.test.js) exercise failed persistence, restored membership and castle ownership, restart and retry. A failed leave cannot be announced as successful.
- [Recovery](../../tests/recovery.test.js) exercises concurrent attempts, failed rotation, an already active account and replay of a used code. The four-slot case includes a dormant seller, one market receipt and the correct eight-gold credit after reload. A separate case discards the reply to a committed reset and reissues the code using the new password. [Browser recovery](../../tests/recovery-browser.mjs) issues a code on English desktop and redeems it on a second Czech touch profile without entering a world.
- [Two WebSocket clients](../../tests/dhoram-network.test.js) resume the Hanging Choir between notes, verify English and Czech prompts and defeat the boss together. Reopening the save and replaying a stale action preserves the exact gold, XP, level, kills and quest stage. Each client gets one reward. This scripted test uses staged positions.

## Roster size and time spent saving

Run `node tests/roster-scale.mjs` separately from the other tests. The [fixture](../../tests/roster-scale.mjs) creates 2,048 accounts, four characters each and 27 unclaimed scrolls per character, for 8,192 characters and 221,184 drops. It includes a friend per account, marketplace data and 200 heroes in the simulation. Each cycle advances the world and changes gold on live, inactive and benched characters. The final reload checks every character and drop.

The file occupied 14,753,553 of 33,554,432 bytes, leaving 18,800,879 bytes. Cold save took 235.9 ms. Reload took 301.3 ms. This represents one specified inventory mix. Larger profiles and other item types can change the result.

| 24 successive checkpoints | Median | 95th percentile | Worst sample |
| --- | ---: | ---: | ---: |
| Synchronous save | 30.1 ms | 39.2 ms | 84.1 ms |
| Delay beyond a 50 ms timer | 1.0 ms | 1.8 ms | 38.4 ms |

The timer includes the simulation step, save and scheduling delay. At 24 samples, the reported 99th percentile is the maximum. Synchronous writes can still miss a tick. The experiment excluded sockets, broadcasts and real hosting conditions. Keep the public cap at **200**. Before raising it, measure a longer session including checkpoint spikes, reconnects and network delivery on comparable hardware.

## First draw on a Mac

Three fresh runs of `node tests/return-browser.mjs` used Chrome 159.0.8154.113 with ANGLE Metal on M2 Pro, quality 2, 1280 × 800 viewport and drawing buffer. Preparation took 724–988 ms, median 802 ms. The table measures the separate arrival phase after preparation. The [probe](../../tests/return-browser.mjs) uses a local development server and reports frame counts, 95th percentile and maximum callback interval for each visit.

| Visit | Median time to finish arrival | Range | Longest frame interval seen |
| --- | ---: | ---: | ---: |
| First Vale | 199 ms | 188–213 ms | 33 ms |
| First crypt, equipped dark elf | 119 ms | 109–130 ms | 17 ms |
| Cancel outdoor arrival, enter cathedral as a dwarf | 105 ms | 105–108 ms | 17 ms |
| Return to crypt | 19 ms | 19 ms | 17 ms |

The earlier first-draw probe saw worst gaps of 83–150 ms. In the repeated runs after shader changes the worst gap per Vale visit ranged from 17 to 33 ms. The probe checked one drawn mage with the intended head, armor and inlay, and zero WebGL errors. Frame intervals have few samples during short visits. These measurements exclude real sign-in latency, downloading the game, human input and long exploration. They cannot guarantee smoothness on other GPUs.

## Browser and art checks

After `npm run build`, use the following targeted checks. The browser runs use temporary profiles. Emulation covers viewport sizes and input behaviour. Physical phone temperatures, app switching and performance still need real-device testing.

| Run | Observed coverage |
| --- | --- |
| `node tests/dhoram-browser.mjs` | Desktop and touch journey, model response and MIME type, quest, reload, two dungeons, tuning and timed wards |
| `DD_MISSING_PRISM=1 node tests/dhoram-browser.mjs` | Same desktop and touch route passed with HTTP 503 for the model on every request |
| `node --test tests/prism.test.js` | Actual Blender file, shared animation phase, unchanged cast point, retry and detachment |
| `node tests/roster-browser.mjs` and `node tests/languages-browser.mjs` | Character selection, sign-out and return, mixed-language chat, names, map and training |
| `node tests/cache-browser.mjs` | Module reuse, release change and texture atlas replacement |
| `node tests/controls-browser.mjs` | Four desktop sizes and 15 phone/tablet sizes in WebKit, rotated screens, crowded HUD and spell input |
| `node tests/mobile-safety-browser.mjs` | Shell and game labels, safety menu and account deletion |
| `node mobile/checks/cross-platform.mjs` | Simulated iPhone 13 in WebKit and Pixel 5 in Chromium on one local realm. Chat, quest and resuming a character at the same waterfall on the other client |
| `npm run notices:check` | 178 asset paths and digests, seven shipped packages and 43 tool packages. Open rights decisions remain visible in the [inventory](../../tools/asset-rights.json) |

Set `WEBKIT_BIN` to an installed Playwright WebKit launcher for tests offering a WebKit option. The 81,592-byte GLB and the 45.49 kB loader are separate build artifacts. The loader is requested on a visit to Dhoram. No new character model or external art pack was introduced.

Before release, rehearse migration and rollback on a protected copy, repeat mobile journeys on physical devices, observe two people finding their way without scripted assistance, and resolve the outstanding brand and asset decisions.
