---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Recovery rehearsal · 0.36.0

## Scope and targets

[DD-078](../requirements/DD-078-recovery-drill.md) and the [operating procedure](../design/realm-ops.md#stage-a-recovery-copy) require an explicitly selected newest generation, an empty private workspace, independent verification and reconciliation before admission. Target zero missing confirmed changes when the disk survives a process failure. Allow up to 30 seconds for the local rehearsal with three test accounts, a private party and two world files. These are engineering targets for a disposable fixture.

The first staging tests and deletion example failed because the backup command could only create or verify generations. The [staging tests](../../tests/realm-backup.test.js) now exercise byte equality, isolation from a later writable save, rejection of stale or damaged generations, private permissions and fault handling. The [deletion example](../../tests/restore-steps.js) checks that a successful restore never reintroduces the deleted account.

## Repeat locally

The [recovery test](../../tests/recovery-drill.test.js) uses separate loopback processes and private temporary directories. The explicit upgrade rehearsal reads [the 0.35.0 release](https://github.com/mirdadusi/velthrain/commit/041e053a645074335da0b73bd1c0ab33cbe2eb2e) from local Git history, extracts only source and manifest, and reuses installed dependencies. Ordinary test runs substitute the candidate for both programs and require no Git history. Neither mode connects to the public game.

```sh
node --test tests/realm-backup.test.js tests/economy-recovery.test.js
VELTHRAIN_UPGRADE_DRILL=1 node --test --test-name-pattern='A failed upgrade' tests/recovery-drill.test.js
```

1. Register three disposable accounts and create a private party. List one potion at seven gold. Preserve the committed generation from the previous release.
2. Start the new host on a staged copy and interrupt it before admitting new public writes. Start the previous program on another staged copy, check the listing, seller and party token, then shut it down.
3. Upgrade a fresh copy. Delete one account and rotate another account's credentials. Buy the potion from the offline seller. When the seller returns, exchange a second potion for three gold directly.
4. Kill the host immediately after the final trade confirmation. Capture a new generation from the surviving committed files, refuse the older generation and restore the newest to a separate private workspace. Check the absent account and invalid credentials, consumed recovery code, invalid public ticket and valid private party token. Verify both inventories, the market sale and the empty listing board. Verify both protected generations again.

## 26 December 2026 UTC · 0.35.0 to 0.36.0

The local run began at 09:34:46 UTC on an Apple M2 Pro with Node 26.15.1. The interrupted upgrade returned to the previous release, original listing, seller and private mage in **615 ms** from the first process cut. The table measures a separate cut immediately after the final confirmed direct trade. Times are cumulative from that second interruption.

| Milestone | Elapsed |
|---|---:|
| Capture and verify a fresh generation from committed files | 206 ms |
| Reject the earlier generation and stage the verified copy | 405 ms |
| Check the roster and open the recovery listener | 707 ms |
| Reject the old ticket and credentials, complete the first valid login | 1,445 ms |
| Confirm the second public login, sale, trade and private return | 1,628 ms |

Two public accounts remained from the original three. The deleted mage was absent, the old password and spent recovery code failed, and the rotated password restored the original identity. The seller had 35 gold and one potion, the buyer 15 gold and five potions. One seven-gold sale remained on the board with no active listings. Both balances include the later three-gold direct trade exactly once. The original party token restored its owner. No tested confirmed change was lost.

Seven backup checks, the deletion example and four [economy failure checks](../../tests/economy-recovery.test.js) passed. The storage tests simulated `ENOSPC` after a partial write in disposable files. Staging also rejected an altered copy. Neither problem exposed a ready world, and the original generation still verified. The economy tests independently covered storage rejection during purchase and direct exchange, a sale interrupted on each side of publication, and a process lost after a trade committed but before confirmation. One owner retained the forged staff.

## Boundaries

Process failure on one machine leaves the filesystem available. A separately protected off-host generation and host replacement were unavailable for this exercise. All backups and temporary worlds here used generated data on the same local disk. The exercise cannot show survival of a power failure, full host loss, undetected missing newer records, or recovery of an uncommitted reward. A missing or ambiguous change history still requires operator reconciliation. No recovery guarantee or public capacity change follows from these results.
