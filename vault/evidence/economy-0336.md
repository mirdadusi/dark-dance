---
type: note
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Economy recovery · 0.33.6

On 24 December 2026 UTC the development Mac (Apple silicon, Node 26.15.1) ran the 0.33.6 working tree based on `66fad8b`. All four [economy tests](../../tests/economy-recovery.test.js) passed on both rosters. The [design](../design/economy-recovery.md) connects these tests to [DD-075](../requirements/DD-075-progress.md).

| Synthetic population | Accounts | Characters | Concurrent player sockets |
| --- | ---: | ---: | ---: |
| Default, including 256 accounts with four slots each | 258 | 1,026 | 1–2 |
| At the account limit, including 2,046 accounts with four slots each | 2,048 | 8,186 | 1–2 |

Two accounts had one character each. Tests opened sockets only for those accounts. Each check reopened the public checkpoint and compared gold and weapons across every character, the two participants' quest and forge records, outstanding listings and sale receipts. The seller had another slot selected when the run started.

## What happened

* **Interrupted purchase.** A disposable server process stopped immediately before the final file rename. The old listing survived and the buyer kept the gold. On another run, termination immediately after the rename left the purchase complete before the server could reply. In both cases the next login rejected the old request token. A fresh request could purchase only the surviving offer.
* **Competing transfers.** Two buyers sent competing requests for a single rank-three Dawnspike. One buyer paid 18 gold. The seller's posting character went from 501 to 519 gold. Its account's selected character stayed at 500. A separate race sent a direct trade confirmation and a new market listing for the same weapon. Exactly one transfer succeeded.
* **Storage exhaustion.** The [child process](../../tests/fixtures/economy-host.mjs) wrote 256 bytes to a transaction's staging file and raised `ENOSPC`. The real disk stayed available. Both a failed purchase and a failed trade preserved the previous checkpoint. The failed purchase left its request token usable. The trade required a new agreement. A control run without the fault injection failed the expected refusal check because the purchase completed.
* **Reward and trade.** The winning buyer claimed The Lost Verse, then sold the staff to the other player for four gold. The child stopped just after publishing the trade, before confirming it. After restart the two participants had 81 and 21 gold. The first held Moonbranch and the second held the forged Dawnspike. Repeating the old purchase, trade confirmation and quest claim transferred nothing.

## Reproduce

Run from the game checkout with the installed dependencies. The first command passed 36 checks. The second runs the four new cases at the account limit.

```bash
node --test tests/economy-recovery.test.js tests/market.test.js tests/trade.test.js tests/roster-progress.test.js tests/progress-crash.test.js
VELTHRAIN_ECONOMY_LIMIT=1 node --test tests/economy-recovery.test.js
```

The fixture binds to loopback, uses temporary files and terminates only its child processes. It exercises recovery with a populated roster and intentionally competing commands. It does not measure throughput under 200 concurrent transactions, protect against loss of the machine or establish a power-loss guarantee.
