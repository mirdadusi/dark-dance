---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Words of the Vale verification

[Development guide](../guide/languages.md) · [Vaultbench project](../projects/dark-dance.md)

## Loading and motion

One local Chrome 159 run per viewport on Apple M2 Pro, ANGLE Metal. The client received real snapshots from a disposable loopback account. High at 1.25, default shadows, 100% scene resolution and adaptive scaling disabled for the three new runs. Touch rows use the same Mac GPU. The phone and tablet rows tell us the rendering workload at these display sizes. They cannot establish thermal behavior or real device frame rates.

| Display in CSS pixels | Drawing buffer | Click to HUD | Longest browser gap through arrival | Visible arrival p95 | Longest moving frame |
| --- | --- | ---: | ---: | ---: | ---: |
| Mac 1440 × 900 | 1800 × 1125 | 1,367 ms | 66.7 ms | 16.8 ms | 16.8 ms |
| Tablet 1194 × 834 | 1492 × 1042 | 1,370 ms | 50.0 ms | 16.7 ms | 16.8 ms |
| Phone 390 × 844 | 487 × 1055 | 1,901 ms | 66.6 ms | 16.7 ms | 16.8 ms |

The baseline on 0.29.0 on this Mac took 1,416 ms to enter, with a 283.4 ms worst animation interval. Its automatic preset also rendered at 1800 × 1125. Cold-start timings vary across runs. The largest improvement is in frame continuity. There are still browser gaps while loading.

[The frame probe](../../tests/frame-profile.mjs) samples requestAnimationFrame from just before submitting the form through the first six seconds of play, including time behind the loading screen. The draw measurement separately checks the actual named character has arrived and samples the visible canvas. The movement column takes the greater of the walking and turn-and-cast maxima. Use a fresh browser context for each run.

```sh
npm run build
FIXED_QUALITY=1.25 node tests/frame-profile.mjs mac
FIXED_QUALITY=1.25 node tests/frame-profile.mjs tablet
FIXED_QUALITY=1.25 node tests/frame-profile.mjs phone
ROUNDS=3 node tests/travel-profile.mjs
```

## Abrupt changes of location

The [travel probe](../../tests/travel-profile.mjs) uses a real renderer, a loopback site and a controlled WebSocket replay. It moves the same hero to each location for 1.15 seconds at a time. This bypasses map and walking previews. The table gives peak intervals in milliseconds, rounded. Scores include CPU work, rendering, browser scheduling and GPU stalls.

| Stop | First | Second | Third |
| --- | ---: | ---: | ---: |
| Rookhaven | 50 | 17 | 17 |
| Cathedral door | 17 | 17 | 17 |
| Cathedral | 17 | 17 | 17 |
| Rookhaven return | 17 | 17 | 17 |
| Alderwick | 33 | 17 | 17 |
| Observatory | 17 | 17 | 17 |
| Crypt door | 33 | 17 | 17 |
| Crypt | 17 | 17 | 17 |
| Embervault | 17 | 17 | 17 |
| Sanctuary | 17 | 33 | 33 |

There were 0 intervals longer than 50.5 ms in 30 stops. The [walking test](../../tests/doors-browser.mjs) separately completed both cities, indoor conversations and quests, route handover and saving. A sudden jump into an entirely cold cave can still require the unfinished portion of its geometry. A short sample cannot rule out memory pressure or sustained heat on mobile.

## Play and language

* [The browser test](../../tests/languages-browser.mjs) checks en-GB and cs-CZ on separate clients, display names that resemble UI labels, chat containing both languages, the guide, HUD, map, duel instructions, trading and switching languages. Access to a saved account uses its original name.
* The two languages have 3,125 matching IDs in 11 domains. [Catalog checks](../../tests/languages.test.js) check missing keys, named fields and Czech plural selection. [Quest checks](../../tests/journey-locale.test.js) cover the nine continents. Legacy system strings fall back to their original wording. Some art, older compound text, the connection fallback page and legal notices retain English.
* [Combat checks](../../tests/frost-ward.test.js) exercise swept contacts, duplicate hits, side shots, counter consumption, visibility, private parties and public replication. [Pose checks](../../tests/duel-motion.test.js) test the existing rigs. The public practice test uses a desktop and a touch participant with disposable accounts.
* The [architecture inventory](../guide/source-map.md) includes the data files. Run `npm run check:vault` and `npm run test:bdd` for the 63 requirements and 131 scenarios, then `npm test`. The two-language catalog has no additional runtime package. Existing mobile wrappers load the remote game. The realm limit stays at 200.
