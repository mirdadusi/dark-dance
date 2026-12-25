---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Crowds, combat and first visits · 0.34.4

On 25 December 2026 UTC we compared [0.34.3](https://github.com/mirdadusi/velthrain/commit/c4210d9cc560f935e7ef2d38e1915f773a3f2c72) with the 0.34.4 client. Production entry bundles were `index-CTfUXYFb.js` and `index-DTJzravE.js`. All game sessions in these comparisons used local worlds. The browser was Chrome 159.0.8154.113 using ANGLE Metal on an Apple M2 Pro. Node replays used 26.15.1. See the [reproduction guide](../guide/frame-time.md#check-combat-and-crowd-animation).

The most consistent gains concern individual construction steps, repeated joint updates and the number of spell draws. Frame rates in these short sessions often reached the display limit. First visits and high-resolution camera turns can still hitch. **The Redmi Pad SE remains unverified.** Matching its screen layout on the Mac does not emulate its processor, GPU, WebView or thermal limits.

## Reproduced failures

* [DD-050](../requirements/DD-050-displays.md) admitted just one of six ready arrivals before the change. A second request at 0.7 ms went unused. The [queue](../design/crowd-animation.md) now uses the remainder of the same 1 ms allowance for up to four distant actors, with immediate priority for a nearby attacker.
* [DD-071](../requirements/DD-071-hero-detail.md) could complete an entire cold Hadrun without yielding once. The [construction checks](../../tests/rig-construction.test.js) now require a chance to pause, resume, share completed geometry, cancel, recover after errors and keep skeletons independent.
* [DD-070](../requirements/DD-070-responsiveness.md) originally submitted 24 separate ice meshes and built a clock with 25 children. The new [spell tests](../../tests/spell-work.test.js) check terrain contact, growth, expiry, independent concurrent effects and cleanup. The local anticipation of a rejected cast still ends without a confirmed ritual.
* [DD-060](../requirements/DD-060-crossings.md) rebuilt the plane grid 23 times at Veilfall. [Both sites](../design/travel-preparation.md) now reuse one grid per build and keep the original surface positions, cutaway masks, vegetation and rock shapes.

## Joint motion and construction

[Frame replay](../../tests/animation-profile.mjs) ran nine rigs through four seconds of movement, a spell, recoil, freeze, recovery, death and return. It included three mages with different equipment and proportions, a knight, archer, wraith, warden, Hadrun and a mirror hound. Every frame contributed its skeleton palette and attachment transform to a digest. **All five pairs matched byte for byte.** The instrumented counts measure conversions between angles and quaternions. They do not measure CPU time.

| Timing | Frames per actor | Conversions in 0.34.3 | Conversions in 0.34.4 |
| --- | ---: | ---: | ---: |
| 15 Hz | 60 | 41,235 | 33,438 |
| 30 Hz | 120 | 81,062 | 65,561 |
| 60 Hz | 240 | 162,409 | 131,332 |
| 120 Hz | 480 | 324,788 | 262,520 |
| Uneven steps of 16–100 ms | 110 | 74,222 | 60,115 |

The [cold rig comparison](../design/rig-construction.md) matched the cloth texture and 10 model digests. In five alternating runs per revision, Hadrun's median longest uninterrupted construction step fell from 16.01 to 1.05 ms, the mirror hound from 3.89 to 0.80 ms and the mage portrait from 13.37 to 4.05 ms. Total time varied across runs. Hadrun still took 16.35 ms of total construction in the first series. Immediate combat can drain all those steps at once.

## What appeared on screen

The [combat comparison](../../tests/visibility-browser.mjs) centres the landscape camera on the starter mage at Sanctuary with six allies. Both equipment indices are zero. The radius is 3.2 metres. The release captures in `test-results/combat-low.png` and `test-results/combat-ultra.png` show the ice spell 0.20 seconds after confirmation. The time dial is sampled at 0.50 seconds. Separate frames cover expiry at 1.80 and 3.03 seconds. Regenerate the images locally with `VELTHRAIN_COMBAT=1`. No player data or generated images are committed.

| Fixed scene | Draws before → after | Triangles in both | Changed pixels in the recorded pair |
| --- | ---: | ---: | ---: |
| Low ice | 122 → 99 | 332,705 | 1,147 / 406,068 |
| Low time | 122 → 99 | 332,959 | 17 / 406,068 |
| Ultra ice | 205 → 182 | 1,476,704 | 11,229 / 5,184,000 |
| Ultra time | 204 → 181 | 1,476,956 | 23 / 5,184,000 |

Three consumes random numbers for object IDs. An initial run with a shared seed still placed the ice differently. The test now supplies the same irregular radii to both versions. Live cosmetic scatter can vary. Instancing also sorts transparent ice as a group. The original 0.02% scene tolerance failed on active ice. We compared the two Low captures and measured about 0.28% changed pixels on Low and 0.22% on Ultra. Peak channel differences reached 136 and 198 out of 255. These can be visible at overlaps. Only active ice against the original 0.34.3 renderer uses a separate 0.5% changed-pixel allowance and a mean maximum channel difference of at most 0.1 out of 255. Both signature checks against that revision require the same triangle count and 23 fewer draws. Both expiry frames passed the original strict comparison on both presets. Labels, the 22,666-triangle local head and animation counts matched.

For a second, local-only camera check at the edge of Veilfall, we moved the combat fixture centre and signature origin together from (0, 0) to (24, −146), keeping the equipment, camera and times unchanged. Ice changed eight pixels on Low and 28 on Ultra. The dial changed 17 and 40. Draws again fell by 23 for each active ritual, with equal triangle counts. The bright parts of the crown can still obscure the water or another mage. Evaluate spell brightness against water and dark stone during the next lighting pass.

In the [CPU-only spell replay](../design/spell-work.md), eight ice and eight time signatures retained 5,120 triangles and used 24 meshes instead of 392. Median CPU time for that whole 60-update replay fell from 2.275 to 0.332 ms. Sixteen high-detail lightning strikes dropped from 2.469 to 0.872 ms with matching seeded geometry. GPU submission, the shared spray and host simulation are outside these numbers.

## Camera turns and short gameplay

After one warmup, two 180-frame Rookhaven turns with six other mages and the town residents submitted the same calls and triangles per lap in both versions. Neither linked a new shader during the measured turns. Low callback p95 was 16.8 / 16.8 ms before and 16.7 / 16.7 ms after. Ultra p95 was 33.3 / 33.3 ms before and 33.3 / 33.4 ms after. The worst Ultra interval was 50 ms on both builds. JavaScript work p95 was slightly higher on both profiles in this pair. There is no demonstrated gain in sustained camera-turn speed.

[Production play](../../tests/render-profile.mjs) covered a fresh login, a cached login, standing, walking roughly 14 metres, eight accepted casts, three hits and eight menu interactions per profile. Adaptive resolution was off.

| 0.34.4 profile | Fresh / cached submit to play | Combat p95 / p99 | Longest menu interval |
| --- | ---: | ---: | ---: |
| Mac Ultra at 2880 × 1800 | 1,650 / 1,485 ms | 16.7 / 16.8 ms | 49.9 ms |
| Tablet Low at 822 × 494 | 1,265 / 2,501 ms | 16.7 / 16.8 ms | 33.3 ms |
| Compact tablet at 658 × 395 | 1,565 / 1,414 ms | 16.7 / 16.8 ms | 16.8 ms |

All three short runs reported 60 fps in combat with no active interval of 250 ms or longer. The slow cached Low login transferred just 3,945 bytes in resource entries. Transfer size alone cannot explain time to first play.

A fresh repeat on the tablet layout took 1,549 ms from submit to play, then 1,032 ms from cache. Combat again recorded 60 fps. The 2,501 ms delay did not recur. Keep both samples and collect more startup traces before drawing a conclusion about cached startup.

## First arrival at water

The [geometry comparison](../../tests/falls-profile.mjs) matched both sites on every trial. Median cold CPU work over five fresh process pairs fell from 32.61 to 28.86 ms at Veilfall and 45.74 to 33.92 ms at Wyrmwater. See the [construction details](../design/travel-preparation.md).

The [browser comparison](../../tests/travel-profile.mjs) used two different routes per profile. The map route ran the old client first and held focus on the waystone for 350 ms before the command. The direct route ran the new client first and delivered 16 abrupt destination changes, including two cities, their interiors, dungeons and one waterfall. Each cell gives 0.34.3 → 0.34.4 in milliseconds. One run per build and route is a spot check.

| Route | Veilfall first draw | Wyrmwater first draw | Worst callback gap over route | Worst draw gap over route |
| --- | ---: | ---: | ---: | ---: |
| Mac Ultra via map | 38.7 → 42.7 | 39.3 → 44.7 | 33.3 → 33.3 | 67.7 → 67.2 |
| Tablet Low via map | 52.8 → 54.3 | 36.3 → 40.0 | 33.3 → 50.0 | 117.5 → 118.7 |
| Mac Ultra direct | 77.3 → 70.6 | — | 66.7 → 66.6 | 81.8 → 76.4 |
| Tablet Low direct | 70.3 → 77.7 | — | 50.0 → 66.7 | 76.5 → 81.7 |

Map arrivals were 1.5–5.4 ms later on this run. The two direct comparisons moved in opposite directions. Each client linked ten programs during the map route and finished with 679 live buffers on Ultra and 473 on Low. A first draw is the first submission after a packet. Draw gaps include skipped submissions while a menu is open. None of these intervals measure physical display latency. First-visit performance remains open, especially at Veilfall on Low.

## Graphics checks

The [ordinary camera comparison](../../tests/visibility-browser.mjs) passed on all 14 views with the original 99.98% identical-pixel requirement. The largest changed counts were 27 pixels on Low and 189 on Ultra. Labels matched, all active rigs advanced and an enemy behind the camera retained its attack cue. The [asset observer](../../tests/asset-budget-browser.mjs) saw unchanged requested texture storage, geometry storage and encoded asset bytes on the city and Sanctuary route. The measurements exclude driver overhead and dynamic allocations outside this route.

[Monster rendering](../../tests/monster-render-browser.mjs) sampled 134 detail cases across 268 poses. It found no isolated black pixels in 1,085,948 opaque samples. [Ultra clarity](../../tests/ultra-clarity-browser.mjs) retained the 64,016-triangle hero, 2048 shadow map, environment and multisampling on both desktop and touch at 1920 × 1080. This coverage cannot rule out every camera angle, driver or thermal condition.

## Release checks

All 1,206 Node tests passed with no skips, including the 202 [behaviour scenarios](../../tests/behaviour.test.js) and four [Vaultbench checks](../../tests/vault.test.js). The [code atlas](../guide/source-map.md) covers 802 files. The notices check verified the existing dependency and asset inventory. No runtime dependency changed.

Fourteen functional browser scripts passed. To repeat after building, use the following loop from the game root.

```sh
for check in monster-render ultra-clarity hunts echoes ring responsiveness tablet-menus controls cache mobile-startup shadow-target weather commons reconnect
do
  node "tests/$check-browser.mjs" || exit 1
done
```

* Both pilgrimage quests, both caves, a save and reload, a scheduled hunt, upgrades and a two-player public practice match passed in isolated sessions.
* [Touch response](../../tests/responsiveness-browser.mjs) showed the preparation state before confirmation on all 30 casts. At 0, 80 and 150 ms of added round-trip delay, median time to the preparation marker was 16.4, 14.3 and 16.6 ms. Median times to confirmation were 47.3, 122.2 and 211.8 ms. The marker is a DOM change. The display can present that frame later.
* Eight [tablet menu](../../tests/tablet-menus-browser.mjs) interactions reached the following animation callback in 11–21 ms. Controls passed four desktop and 20 phone or tablet sizes. Delayed Czech loading, English, mobile recovery after a failed download, cache behavior, shadows and weather passed. Two local accounts exercised friends, world and clan chat, a cooperative crypt, restart and sign-in. Both party and public sessions recovered from simulated network cuts.
* Follow the [physical tablet route](../guide/frame-time.md#measure-one-minute-on-a-tablet) before claiming a device improvement. Compare the same camera and equipment on mobile Low and the preferred higher preset. Repeat cold and warm starts and a sustained session. Watch for heat, first arrival at Veilfall, transparent spell edges, attack warnings and disappearance of expired effects.

## Live rollout

[Revision 182d81c](https://github.com/mirdadusi/velthrain/commit/182d81c5bf2fe564c2bfa89579927a90f10d1c8b) went live at [Relax → Velthrain](https://relax.inspaired.tech/velthrain/) on 25 December 2026 at 18:09 UTC. The hosting checkout rebuilt the tested entry point and passed 1,206 game tests and 31 Relax and integration tests. The release verified the private save snapshot before switching. After startup, the snapshot verified again and the saved roster, market and progress records matched. Keep the prior runtime and private rollback snapshot under the existing retention policy.

All 100 published files matched the local production build by SHA-256. The public menu linked to the game and the service reported 0.34.4. A fresh Czech mobile browser context reached sign-in with the expected bundle and service worker. Cold and reload resource transfers were 1,694,205 and 2,463 bytes. There were no page exceptions or HTTP failures. Both ground texture sizes matched the build, and the worker cached and served the 397,502-byte mobile texture on repeat.

Three consecutive idle dashboard samples were ready, with no failures, alerts or warnings. The limit remains 200 simultaneous players. No live load test ran. This deployment used existing local hardware and the confirmed hosting allowance. No paid services, new runners or extra capacity were requested. Close and reopen the [installed game](../../mobile/README.md) online for 0.34.4. The native clients remain at 0.32.0 and there is no new store binary.
