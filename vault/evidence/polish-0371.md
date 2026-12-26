---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Characters, combat and weather · 0.37.1 candidate

Compared locally on 26 December 2026 against [06d9572](https://github.com/mirdadusi/velthrain/commit/06d957254a52caee7404cb2541269bbdcd6b0241). The [system map](../guide/stability.md#follow-the-0371-changes) tracks each change from the model or the authoritative simulation to the screen. All six existing mage appearances, creature identities and the level 100 XP table remain available. No new character, asset pack, service or store build was added.

## Looks and contact

| Comparison | Previous | Candidate |
|---|---:|---:|
| Compact armor trim samples below the plate, out of 1,440 | 16 | 0 |
| First thaw frame, Mirror Hound muzzle movement at 60 Hz | 52.5 cm | 0.93 cm |
| First thaw frame, Hadrun muzzle movement at 60 Hz | 86.0 cm | 1.49 cm |
| Maximum planted lead boot slip during a sideways Tempest cast | 26.9 cm | 1.81 cm |

The [portrait checks](../design/ADR-002-rigs.md#mage-portraits-and-armor-in-0371) covered both body choices for humans, dark elves and dwarves on both detail presets. The softer brow, shaded iris and view-dependent highlights removed 720 triangles per close head and kept the draw count. Compact plate trim cleared its surface by at least 0.51 mm in the sampled rig. Hair can still show fine edge shimmer on reduced detail. Review at the intended screen size.

The [animation replay](../design/ADR-002-rigs.md#replaying-the-change) checked frozen poses, recoil, a fresh warning, falls, slope contact and sidesteps. A settled paw reuses its last ground sample at the same coordinates. The [first encounter](../design/rig-construction.md#replaying-a-first-encounter) remains a separate test. Running a slope test first used to warm Hadrun's skin and invalidate the cold-start assumption.

## Northern weather

The [WebGL comparison](../../tests/weather-browser.mjs) fixes the realm at second 103 with X = −59 and crosses from Z = −97.99 to −98.01. It measures the largest change among the three mean color channels sampled from the framebuffer, on a 0–255 scale. The underlying localized label still changes from rain to snow.

| Browser | Previous | Candidate |
|---|---:|---:|
| Chromium desktop | 63.24 | 0.11 |
| Chromium touch | 65.56 | 0.11 |
| WebKit desktop | Unmeasured | 0.11 |
| WebKit touch | Unmeasured | 0.11 |

At the midpoint the [single field](../design/moving-sky.md#the-northern-snow-line) drew 4,185 instances on each side under full weather. The old field switched from 4,000 to 4,370 instantly. [Unit checks](../../tests/weather-quality.test.js) cover the other approach, the corner, warm and cold sides, Minimal, Light, Full and switching back. Mean color detects a large discontinuity. It cannot prove the absence of individual particle artifacts.

## Public defense and progression

In the [Rookhaven comparison](../design/field-combat.md#matched-fights-on-26-december-2026), a saved level 10 build used to lose with 19 spectators and no kills. Its opening damage fell from 810 to 74. With participation checks it now matches the solo result with those same onlookers, 810 opening damage and victory after 13 casts in 3.75 simulation seconds. More active defenders still affect difficulty. An overlevelled mage can still clear the level 4 caravan in one cast.

The [comparison of saved characters](../../tests/defense-credit.test.js) replays levels 1 through 100 with three loadouts, including honed and legendary equipment. For each of 300 pairs, adding bystanders kept the opening damage, earned progress, item drops and subsequent random seed identical. This covers the last archer in each fixture. The three complete defense encounters use a separate level 10 build. No change was made to XP thresholds or loot probabilities.

In the [three-socket test](../../tests/defense-network.test.js) the first character cast Frost Nova on the four caravan raiders. The server shut down, saved the world and reopened. A second character finished the attack. Both received four kills and one completion payment. A third, nearby mage saw the rescue and received no reward. Reopening the host again preserved balances and did not repeat the payment. The separate [character switch test](../../tests/characters.test.js) keeps credit attached to its owner. See the [storage and network rules](../guide/realm-architecture.md) before changing this field.

## Browser travel and rendering budgets

On an M2 Pro on battery, Chromium 159 used ANGLE Metal. The [same harness](../../tests/travel-profile.mjs) served the previous production bundle `index-DzAw5NGt.js` and the candidate `index-wwK8IkeD.js`. Each 60-second run used 24 casts and two circuits through Rookhaven, the Crypt, Veilfall and Sanctuary. The harness forces travel on receipt of the next packet. Each build had a fresh browser process. The table follows the actual run order.

| Layout and version | Draw buffer | Frame p95 / p99 | Longest frame | Longest draw gap | Press to send p95 |
|---|---|---:|---:|---:|---:|
| Redmi layout Low 0.37.0 | 822 × 494 | 16.8 / 16.8 ms | 50.0 ms | 73.4 ms | 31.0 ms |
| Redmi layout Low 0.37.1 | 822 × 494 | 16.7 / 16.8 ms | 50.0 ms | 68.8 ms | 30.2 ms |
| Mac Ultra 0.37.1 | 2880 × 1800 | 16.7 / 16.8 ms | 66.7 ms | 78.2 ms | 31.9 ms |
| Mac Ultra 0.37.0 | 2880 × 1800 | 16.8 / 16.8 ms | 66.6 ms | 87.4 ms | 32.3 ms |

No frame reached 250 ms on these routes. The two Low arrivals at Veilfall took 58.2 and 18.2 ms previously and 59.3 and 26.0 ms on the candidate. Their Ultra counterparts took 86.4 and 37.4 ms previously and 63.2 and 21.1 ms on the candidate. These short runs cannot establish a lasting speed improvement or exclude [earlier intermittent stalls](stability-0370.md#browser-and-device-matrix).

The [art budget check](../../tests/asset-budget-browser.mjs) used both source trees with their matching Vite configuration and identical public assets. Omitting the reference configuration caused its first Low test to load 15 full tiles. That comparison was discarded. With the configuration present, both revisions chose eight compact tiles and seven full tiles on Low and all 15 full tiles on Ultra. Peak requested texture and geometry storage and encoded art bytes matched between revisions.

| Budget check | Peak texture bytes | Peak geometry bytes | Encoded art bytes | Street draws | Sanctuary draws |
|---|---:|---:|---:|---:|---:|
| Low | 61,623,244 | 35,523,018 | 9,249,800 | 409 | 284 |
| Ultra | 156,962,148 | 45,392,200 | 13,331,915 | 673 | 530 |

The [mirror replay](../../tests/inspection-browser.mjs) measured 80 buffers and ten vertex arrays on reduced detail and 56 buffers and seven arrays on full detail after both 24 and 48 inspections. The [monster check](../../tests/monster-render-browser.mjs) found no isolated black pixels in 1,085,948 opaque samples from 268 poses. Memory figures cover instrumented WebGL allocations and exclude driver overhead. These tests do not reproduce the thermal limits or GPU of a physical Redmi Pad SE or iPad.

## Investigating a longer first entry

During the paired route the outer automation measured 2,340 ms to enter on Mac Ultra on the candidate and 1,140 ms previously. On Low the same measurements were 1,131 and 1,120 ms respectively. The older harness did not record the browser's internal timestamp. The 2,340 ms sample remains unexplained.

The [entry probe](../design/sustained-play.md#repeat-a-slow-entry) now measures the click and the final hidden transition in the page, independently of Playwright's selector waits. Four fresh Chromium sessions per build ran on the same Mac at Ultra in the order A B B A B A A B, with A denoting the previous build. All eight presentations had 93 program links and 561 live buffers on the initial sample.

| Build | In-page range | In-page median | Outer wait median |
|---|---:|---:|---:|
| 0.37.0 | 1,051–1,151 ms | 1,100 ms | 1,193 ms |
| 0.37.1 | 1,041–1,096 ms | 1,053 ms | 1,113 ms |

The outlier did not repeat. These local runs omit the public network, account storage and a physical mobile GPU. Use a longer session and the same controls on physical devices before drawing conclusions about cold starts, battery or thermal throttling.

## Checks and release limits

The web production build passed the asset, package notice and localization checks. The repository suite passed 1,326 tests, including 235 Vaultbench scenarios. The source index covers 851 files. The [runtime graph](../guide/stability.md#architecture-review-and-change-discipline) still has 464 source entries with no cycles or unreachable modules.

The 22 Chromium checks covered art budgets, monsters, inspection, the mirror, weather, the light probe, the sky, landscape cameras, Ultra clarity, obstacle contact, trees, hunts, progression, public play, languages, controls, viewport recovery, tablet menus, mobile startup, responsiveness, reconnect and cache replacement. The seven WebKit checks covered weather, viewport recovery, controls, languages, tablet menus, mobile startup and cache replacement. With 150 ms of injected round-trip latency the [responsiveness check](../../tests/responsiveness-browser.mjs) showed a local pose before confirmation on ten of ten presses. Median local pose delay was 17.3 ms and median confirmation delay was 197.7 ms.

The [two-hour pass and interrupted day](stability-0370.md#two-hour-result-and-interrupted-day) apply to 0.37.0. On battery the updated guard recorded `off-ac-power` before launching a workload. A fresh [continuous sequence](../design/day-observation.md) on external power and physical phone and tablet checks remain open for the release revision. No change was made to the 200-player limit, native packages or live hosting. The development checks used existing hardware and software with no paid service.
