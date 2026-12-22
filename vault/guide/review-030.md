---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Architecture and game design review · 0.30.0

Reviewed commit `18e035e`. The most consequential issue is a clan change that can appear successful after a failed save. The most visible rendering risk is the first frame with an unfamiliar face, outfit or building. The checks below used local code and in-memory fixtures. No production players or saves were involved. For subsequent implementation and open items see the [0.31 test record](../evidence/safe-return.md).

## Keep the shared rules

Solo and multiplayer both use [step](../../src/core/sim.js#L1912). Online, the [host](../../src/rooms.js#L536) owns the clock, accepts actions and sends each player a limited view. An animation can show a hit without deciding who receives loot. Keep this boundary when extending combat. The [region catalog](../../src/expeditions/regions.js#L35) and [encounter strategies](../../src/expeditions/expedition-combat.js#L186) already separate geography from boss behaviour.

## P1 · Make acknowledgements trustworthy

**Reproduced.** [The clan handler](../../src/rooms.js#L508) calls [changeClan](../../src/server/party-store.js#L275), which mutates the hero, membership list and potentially castle ownership. The handler ignores the return value of [checkpoint](../../src/rooms.js#L217) and sends the success message. A later retry can persist the change. A restart before that retry can reverse it.

1. In Node 26.15.1 with `--experimental-test-module-mocks`, attach the real `attachRooms` to an event emitter. Replace the WebSocket transport with emitters and the store with a memory copy made by `structuredClone(world)`. Retain the real `enterParty` and `changeClan`.
2. Join a private party, create Ravens, assign the clan a crown and save the fixture. Make the next store write throw `ENOSPC`. Send a clan leave action from its only member.
3. Before retry, the socket received “Server save failed. Retrying shortly.” followed by “Left Ravens.” The live world lost both clan and crown. The stored copy retained both. This exercised the shared handler with a simulated write failure. It did not simulate an operating system crash.

**Fix and verify.** Stage the affected records or restore all touched fields on failure, following [market settlement](../../src/server/market.js#L101). Acknowledge only after a successful save. Cover creation, joining and last-member departure in both room types. Inject a failed write, verify that both players see unchanged ownership, then reload from an isolated store. On a successful retry, expect one change and one success notice.

## P1 · Budget saved progress separately from active players

The [50 ms clock](../../src/server/realm-clock.js#L4) shares a thread with [timer and reward saves](../../src/rooms.js#L563). Each save [serializes dormant and active characters](../../src/server/party-store.js#L55), checks a [32 MiB realm limit](../../src/server/party-store.js#L40), then [writes, flushes and renames synchronously](../../src/server/party-store.js#L209). Replacement protects the previous file. A large save can delay every room, and a file over the limit will keep failing until its contents shrink or storage changes.

**Synthetic size check.** The [account test](../../tests/account-scale.mjs#L20) populates 512 single-character accounts. The configured limits allow [2,048 accounts](../../src/server/citizens.js#L12) with [four characters each](../../src/server/characters.js#L6). In memory, those heroes and their scroll drops alone summed to **35,536,039 UTF-8 bytes (33.89 MiB)**.

To reproduce, use a starter hero from `join`, fill all three [scroll stacks](../../src/core/rewards.js#L4) to nine, and vary the name as `Traveler<account>_<slot>` with zero-based indices. Use an account ID of `p` followed by 16 hexadecimal digits. For each hero, count nine [unclaimed drops per scroll kind](../../src/core/sim.js#L842) at (20, 20) with sequential IDs starting at `drop1`, the catalog name, owner, slot and tier. Validate each with `validDrop`. Sum `Buffer.byteLength(JSON.stringify(record))` for each hero and drop separately. This deliberately full case excludes profiles, market, world and array punctuation. It demonstrates conflicting limits. It cannot predict average usage, latency or current server occupancy.

**Fix and verify.** Measure bytes, remaining headroom, save duration and tick delay at p95 and p99. Keep one ordered writer. Separate infrequent full snapshots from durable transaction records if measurements justify the change. Test full inventories, escrow, dormant heroes, simultaneous rewards, storage failure and restart. Compare every balance and owned item. Preserve the approved **200 concurrent players**. The [earlier one-minute capacity survey](../evidence/drowned-horizon.md) does not establish sustained capacity on this release.

## P2 · Preserve detail through sign-in and character switches

| Observation and scope | Proposed change and acceptance test |
| --- | --- |
| [Online sign-in](../../src/main.js#L1295) waits for renderer setup before contacting the server. [Terrain preparation](../../src/render/realm.js#L747) defaults to (0, 0). A reused view [skips initialization](../../src/main.js#L1188). [Arrival](../../src/render/view.js#L1566) explicitly primes caves, while a cold hall can [finish construction synchronously](../../src/render/world/architecture.js#L1068) through [prepare](../../src/render/world/architecture.js#L1007). This is a code path, with no measured stall duration. | Load shared assets alongside sign-in. Prime the selected destination on every change and cancel obsolete work. Test a failed sign-in, a distant returning mage and a second slot inside a cold hall. Check first input, protection during loading and the longest frame. |
| [Actor preparation](../../src/render/actors/actors.js#L2279) builds starter gear and the default head. An unfamiliar [outfit and face](../../src/render/actors/actors.js#L2654) can finish synchronously before [the next yield](../../src/render/view.js#L1384). | Prepare the selected appearance in slices before swapping meshes. Switch between starter and geared characters twice. Check for wrong faces, missing gear, stale work after cancellation and long frames. |
| [Texture jobs](../../src/render/loading.js#L34) mark textures submitted before success and chain each job from the previous promise. With a fake renderer throwing on texture A, B and C never uploaded and subsequent drains kept rejecting with A. | Track pending and completed uploads separately. Report the failed upload, allow retry and keep later jobs running. Inject one failure, verify B and C complete once, then retry A and drain successfully. |

**Actor timing probe.** In five fresh Node processes, run `finishNow(prepareActor('mage'))`, then time the first `animate(1, 1/60, {weapon:7, armor:7, appearance:'woman', darkElf:true})`. The rendering review measured **31.8–37.5 ms** (median 35.1 ms), 0.15–0.36 ms for the default and about 0.012 ms for warmed geared calls. This isolates CPU work. It excludes browser layout, GPU work and network delivery. The [release profiles](../evidence/words.md) used the same Mac GPU for phone, tablet and desktop viewports. Repeat on physical Android, iPhone and iPad hardware through sustained play.

## P2 · Make combat feedback reliable across languages and regions

**Czech gameplay.** In a fresh world, join as `me`, select Czech and feed events from `step` through the [notice renderer](../../src/main.js#L1772). A [claim away from the throne](../../src/core/sim.js#L1296) produced “Stoupni si blíž · the throne to claim it” because [a person template](../../src/i18n/en/labels.json#L172) matched the whole instruction. With `combat = 4`, [scroll:1:0](../../src/core/sim.js#L1283) returned its English cooldown warning. Of 38 distinct literal `notice('…')` calls scanned in the simulation, 32 passed through the [Czech resolver](../../src/i18n/index.js#L48) unchanged. This sample covers only that call form.

Send a stable message ID and named values alongside legacy text. Replay both actions with English and Czech clients. Expect a complete instruction in each language, an unchanged scroll count and untouched player names and chat. The six [language](../../tests/languages.test.js) and [mobile runtime](../../tests/mobile-runtime.test.js) tests passed locally despite these examples.

**Boss rewards and cues.** [Rewards](../../src/core/rewards.js#L113), [HUD prompts](../../src/main.js#L1778), [boss bars](../../src/main.js#L1932) and [rendering](../../src/render/view.js#L1220) repeat different lists of boss flags. Adding a regional warden can accidentally give it the Spire classification. Share boss identity and explicit per-boss display rules. Test every existing boss, including Vessa, against expected rewards, cue visibility and bar distance. Replay a cooperative victory and reconnect to verify each eligible character receives credit once.

## Design a return journey around the player

A support player may be in the wrong character slot, several zones away or reading a different language from the team leader. Test one uninterrupted return journey. Choose the second character, travel to Karstwatch, locate [Sada’s prism](../../src/expeditions/dhoram/dhoram.js#L37), follow the cable and join the Hanging Choir. Compare two clients at different quest stages. Check the [station markers](../../src/expeditions/expedition-art.js#L69) against the interaction that each player can perform. Record time to first useful input, missed turns, wrong control attempts, and whether both players understand the next note without another player translating.

Preserve the solo rehearsal and the cooperative timing challenge. For a wrong note, show which control to try next using shape, direction and localised text alongside colour and sound. Keep nonessential effects from covering this cue. Verify that a reconnect does not restart the player's quest or repeat the payout. These are proposed playtests. No player usability study was performed.

## Why 0.30.0 included 0.11.0 mobile test builds

For the Velthrain 0.31 clients, see the [current platform guide](platforms.md#5-follow-the-native-loading-screens). The findings below describe the earlier packaging.

The [0.30.0 release](https://github.com/mirdadusi/velthrain/releases/tag/v0.30.0) included a test APK and iOS Simulator archive. Both loaded the hosted game and retained their own package version, **0.11.0, build 1100**, in the [Android manifest](https://github.com/mirdadusi/velthrain/blob/v0.30.0/mobile/android/AndroidManifest.xml) and [iOS metadata](https://github.com/mirdadusi/velthrain/blob/v0.30.0/mobile/ios/Info.plist). Running `git diff 3ca44fe 18e035e -- mobile/android mobile/ios` returned no source changes. The web bridge at that revision recognised 0.11 and later, then checked for the native callback.

[Packaging](../../tools/package.mjs) copies existing mobile builds if present. A web update changes the downloaded game. A new endpoint, bridge, permission, SDK, signing or native UI change requires a new native build.

Show game and shell versions separately in diagnostics. When native behaviour or packaging changes, rebuild and test the new packages alongside the prior shell. Verify sign-in, recovery after interruption, haptics, saved settings and touch controls. Before selling persistent progression, address the [absence of password recovery](../../README.md#L434). Test optional recovery on a second device and confirm that all four characters and their market receipts stay with the same account.

## Structure changes around ownership

Keep the existing single server and shared simulation while measuring the cost of persistence. A small transaction helper can coordinate a reversible state change, save attempt and player notification. Start with clans and compare its failure handling to [trades](../../src/server/trade.js#L95). Keep network message parsing in the room handler and save file formats in the store. A queue alone cannot make a synchronous disk flush nonblocking.

On the client, let a session controller own the transition from account choice through loading to input. Give each transition a generation number so that a late callback cannot mount the previous character. Keep visual resource ownership in the renderer, domain decisions in the simulation and translation at the display boundary. Assert these dependencies with the existing [source graph checks](../../tests/dhoram-steps.js). This gives developers a place to add a model without coupling a server tick to Three.js or a language change to a save schema.

## Proposed 0.31 · Safe return to the Vale

Prioritise a player who comes back to the same character, clan and gear after a failure. Add the executable examples to [Vaultbench](../workflow.md) as the work begins. These are proposed outcomes, outside the 63 implemented requirements.

| Order | Acceptance example | Evidence before release |
| --- | --- | --- |
| 1 · Save and recover | With one clan member and a crown, a failed leave yields no success. After restart the hero and crown still belong to that clan. A successful retry changes both exactly once. | Start with the failing case above. Test all four slots, market trades and interrupted writes. Report snapshot bytes, headroom and tick delays at the configured population limits. |
| 2 · Resume smoothly | A returning geared mage can enter a cold hall or switch slots during a load. An upload fails once. Only the selected character appears and the remaining resources finish. | Compare first controllable frame, longest frame and p95 on the same route at high detail. Include Mac and physical mobile results. Leave the live admission cap unchanged. |
| 3 · Rejoin the party | An English speaker and a Czech speaker can finish the Choir encounter, reconnect and verify one reward apiece. | Test actual notices and the complete route with touch and keyboard. Replay it with the optional artwork missing. |
| Parallel release decision | The owner resolves the [game name and asset policy](commercial-readiness.md) and chooses a route to market. | Pilot the [art workshop](art-workshop.md) with one owned prop and one motion study. Require clearance and a file-level rights manifest before public distribution of new content. |

Defer new continents and broad changes to rendering until this path is reliable. Keep fixes local to the transaction, loading and presentation boundaries. Extract a reusable component after proving a second use with tests.
