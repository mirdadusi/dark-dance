---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Velthrain 0.33.0 · Reliability checks

The [requirements](../projects/velthrain.md) cover progress, operator health, local profiling and isolated endurance. Measurements below are from 23 December 2026 on the development Mac, Node 26.15.1, with disposable worlds. Public admission stays at 200.

## Reward order

A two-socket failure fixture exposed an uncommitted victory on 0.32. A checkpoint read at that point still had a live wave and zero marks. After the [change](../design/progress-commit.md), both sockets received the pause notice, neither saw a victory, and a late login was refused. Once storage recovered, the contributor received exactly one mark. The observer saw the cooldown and no personal reward. Reloaded gold and XP matched the delivered hero. A separate process killed on either side of a potion save restored the prior or new inventory respectively.

## Storage at the account limit

The [roster fixture](../../tests/roster-scale.mjs) represents 2,048 accounts, 8,192 heroes, 200 online and 221,184 drops in approximately 14.85 MB. Both runs loaded the result with matching profiles, gold, slots, market and drops. Each measured 24 writes on local storage.

| Command | p95 on the calling thread | p95 completion | p95 tick overrun |
| --- | ---: | ---: | ---: |
| `node tests/roster-scale.mjs` | 64.3 ms | 64.4 ms | 17.3 ms |
| `node tests/roster-scale.mjs --assert-budget` | 7.2 ms | 40.8 ms | 1.7 ms |

A synchronous reward save at this size can exceed the 50 ms simulation tick. The background writer reduces routine stalls. It does not remove that blocking cost. Measure an incremental transaction path against the same workload before qualifying a large persistent population.

## Browser coverage

The English and Czech [local performance test](../guide/frame-time.md) ran in desktop Chromium with touch emulation at 1097 × 659. Each short walk collected 103 intervals. Both versions worked at 320 pixels wide. English exercised the fallback with GPU timing disabled, Czech obtained timer results. No report was sent and the consent setting and preview were unchanged. The tablet menu test observed eight taps reaching a frame in 13–18 ms on this computer. The other browser checks covered diagnostic consent and deletion, recovery from lost connections, native startup probes, the three-wave rift and mark reload, cache replacement and two-party trading.

A desktop browser cannot measure the Redmi Pad SE's GPU, thermals or WebView. Repeat the same Low, online travel route on that hardware before concluding that freezes improved. A long run and an external encrypted capacity trial are separate checks. Follow [the endurance procedure](../capacity.md#local-endurance).

## Multiplayer and recovery

Two [120-second local trials](../design/realm-endurance.md) exercised 200 clients, switching between separate locations and one crowded city every 30 seconds. The first run failed the arrival check twice. A deterministic test reproduced a travel lock during repeated casting. The first log could not identify the cause for every delayed mage. With combat-aware travel, all 200 clients moved and cast in all 12 windows. The lowest arrival sample was 199. The clock kept 100% speed. The slowest receiver had p95 106.2 ms and p99 110.7 ms. The longest single gap was 269.8 ms. There were 52 saves, zero save errors, zero disconnects and zero skipped deliveries. All 200 hero IDs reloaded.

The optional [two-hour workflow](../../.github/workflows/endurance.yml) needs a separate manual run. These figures cannot certify 1,000 players or establish performance across the public network. Keep the 200-player limit.

The pre-upgrade backup on inspaired.tech passed a checksum check and a fresh process loaded the saved world through the candidate reader. The original files remained in place. The command keeps up to three restricted upgrade backups in its separate directory and excludes diagnostic submissions. It does not configure a recurring job or protect against loss of the host. See [the operating procedure](../design/realm-ops.md).

## Release checks

[The 0.33.0 game commit](https://github.com/mirdadusi/velthrain/commit/c2292c195f172d9896a27dd6d385ada9f768370c) passed 1,016 automated tests, including 167 executable examples for 76 requirements. The [source map](../guide/source-map.md) covers 744 entries. The import review found 442 runtime files with no cycles or unreachable modules. The operator dashboard and backup reader have independent command entry points.

Ten browser scripts passed. In addition to the eight checks above, the [mobile safety check](../../tests/mobile-safety-browser.mjs) exercised rotation, resolution, reporting, both account deletion routes and cross-device sign-out against disposable players. The [roster check](../../tests/roster-browser.mjs) restored the original character after switching slots and tested the name retry flow in both orientations. The hosted web update uses existing mobile launchers. No native package, Play release or tester invitation is required to fetch new web assets.

## Hosted verification · 23 December 2026 at 20:30 UTC

The first deployment correctly stopped on an established connection. A test client was polling the old build. After that connection closed, the idle check passed. The deployment reran 1,016 game tests, 21 Relax tests and 10 hosting checks. The [live game](https://relax.inspaired.tech/velthrain/) reported 0.33.0, revision `DzOnCSGz`. All 22 public files compared, including the entry document, privacy page, worker, manifest, JavaScript and CSS, matched the tested output byte for byte.

A browser using the Android 0.32.0 user agent first loaded `CR17pifP` under the service worker. It closed that tab, kept its storage and reopened into `DzOnCSGz`. Another browser using the Android 0.31.0 user agent checked the Czech interface after a worker reload. A synthetic legacy level-10 solo mage converted to 11,458 / 22,973 XP, and the half-health enemy retained 133 / 266 HP across two entries. Local measurement showed scene timings. Consent remained off and no diagnostic POST occurred.

A five-second interval shortly after restart reached 174.8 ms maximum lateness with zero online players. The monitor logged a tick-budget warning and recovery. Each of three subsequent five-second samples showed readiness, 100% clock speed, no missed deadline and no warnings. The cause of the spike is unresolved. The deployed backup command verified the pre-upgrade recovery point again. No production players or account data were used to generate load.
