---
type: note
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Saving a reward while other parties keep playing · 0.33.5

On 24 December 2026 UTC, the [earlier two-hour run](endurance-0333.md) showed a 4,373.5 ms flush in the shared server loop. [DD-075](../requirements/DD-075-progress.md) now holds one room's unconfirmed result while its file is written, flushed and closed asynchronously. The initial failing examples treated an unfinished operation as confirmation. The new implementation publishes only a successful result. Capture, publication by rename, explicit account and economic transactions and final shutdown still involve synchronous work.

## What was exercised

* The [storage tests](../../tests/gameplay-storage.test.js) hold a real file flush, change live objects after capture, race older movement saves, simulate errors and start a newer writer. The last published file must stay readable. An old generation cannot publish after shutdown.
* The [socket tests](../../tests/progress-isolation.test.js) hold one party's potion save while a second party keeps moving and spends a potion. The second party sees its committed balance. The first party's player and observer receive no early reward. Further cases cover the pause notice, command discard, failed flush and retry under one progress ID, departure, restart and a return ticket that remains usable once.
* The [abrupt-exit tests](../../tests/progress-crash.test.js) terminate a separate server before or after a potion, talent or mastery commit. Reopening must recover the last published value. An unconfirmed change can be lost on a process crash. No power-loss or storage-device failure guarantee was tested.
* [Private monitoring](../design/realm-ops.md) now separates asynchronous wait time from synchronous stalls. A [recovery check](../../tests/realm-route.mjs) compares the full persisted active hero under each test account before shutdown and after reload. Only the match count enters the report.

Run `node --test tests/{gameplay-storage,progress-isolation,progress-crash,roster-progress,realm-ops,realm-siege}.test.js` in Bash. For a sustained trial use the [two-hour procedure](../capacity.md#local-endurance). A private party is one room and the public Vale is one room. Even with this isolation, a genuinely slow public reward save can delay its own players. A failed trial must remain a failure.

## Local measurements before dispatch

The development Mac ran two disposable 200-player workloads with the new room host. A two-minute Rookhaven rehearsal recorded 226 asynchronous gameplay saves, no missed ten-second activity windows and a 122.1 ms peak gap. That run began before the new character comparison was implemented. The stronger reporter rejected the missing restore evidence. It does not qualify.

A fresh 60-second distributed run with the complete check passed. Every original hero ID and all 200 persisted character records matched after the final checkpoint. No disconnects, missed activity windows, skipped sends or failed writes occurred. The server recorded 1,200 scheduler steps, 119,200 sends and 30 saves including 14 asynchronous gameplay saves. The worst receiver p95 was 106.2 ms and p99 was 110.2 ms. Every player received 596 updates.

The local release build produced web revision `JdUITBCy`. All 1,104 automated checks passed, including 186 Vaultbench examples across 76 requirements. The [source map](../guide/source-map.md) covers 755 entries.

The slowest gameplay save took 411.2 ms, of which 379.7 ms was in the write phase and 28.4 ms in the flush. The host event loop peaked at 43.2 ms. There was no synchronous barrier in the measured interval. The longest receiver gap was 463.3 ms and the world advanced at 99.2% speed. The room still waited for its own save while the host continued processing other work. The monitor recorded no critical alerts. The live service was outside both tests.

## Browser verification

Six browser suites passed against the local production build. [Reconnect](../../tests/reconnect-browser.mjs) checked return to both public and private rooms after network cuts. [Roster](../../tests/roster-browser.mjs) restored the original character after switching. [Trade](../../tests/trade-browser.mjs) and [market](../../tests/market-browser.mjs) checked saved items and balances. [Ascent](../../tests/ascent-browser.mjs) exercised talents and mastery. [Rifts](../../tests/rifts-browser.mjs) reloaded the earned mark. The touch and rotation cases used browser emulation. Physical tablet performance remains unverified.

## Two-hour result

The [strict 200-player run](endurance-0335.md) on GitHub's standard Ubuntu runner passed. Its longest asynchronous gameplay save was 24.7 ms, so the two hours alone cannot show what happens when the original four-second delay recurs.

## Controlled replay

The [socket fixture](../../tests/progress-isolation.test.js) held the public character's asynchronous file flush for 4,382.9 ms on the development Mac. During that interval the public save on disk still held three potions and the public socket received no change. A separate private party entered, used a potion and received a subsequent movement acknowledgement within 98.2 ms. Its file held two potions. The party received 87 updates over the hold with a maximum gap of 54.7 ms, counting entry and the final silent interval. After release the public character received one potion event and the reopened public checkpoint contained two potions.

Repeat on a quiet machine with the existing dependencies.

```bash
VELTHRAIN_REPLAY_FLUSH=1 node --test --test-name-pattern='Replay the Ubuntu' tests/progress-isolation.test.js
```

The fixture delays one file handle before calling its real flush. The public character waits for confirmation. A system-wide disk outage, exhaustion of the filesystem worker pool or suspension of the whole machine could affect more rooms. This two-room replay and the separate 200-player endurance run answer different questions.
