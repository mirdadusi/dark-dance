---
type: decision
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Recover a contested sale and trade

## What survives a restart

The [market](../../src/server/market.js) removes a listed item from circulation and holds it for its posting character. Two buyers may see the same offer. At most one can pay. The winning buyer's gold, forged item, empty listing space, sale receipt and the posting character's payout must appear together. The original slot receives the money even if another mage on that account is now selected. A failed write leaves the listing available and the request token reusable. A completed sale consumes that token.

The [trade](../../src/server/trade.js) transfers both inventories only after both participants confirm the current terms. A failed settlement cancels the invitation and restores both inventories. A new agreement can succeed later. Replaying a confirmation for the expired agreement must never move gold or gear. A nearby mage earning a quest reward keeps the earned gold and equipment through either outcome.

## Why use a single transaction

Bound the recovery decision to the [published world file](../../src/server/party-store.js). Saving the seller, buyer or market independently would permit a half-settled purchase. The synchronous transaction includes the cost of the whole roster, even for one transfer. [Gameplay checkpoints](progress-commit.md) may use cached offline rows. An economic write that touches a benched seller must invalidate those rows on success and on rollback.

The [progress requirement](../requirements/DD-075-progress.md) covers the order of confirmation. A crash before publication must leave the previous result. A crash after publication may prevent a receipt from reaching a socket. Reopening must recover the committed state, and a repeated stale request must not apply the transfer twice.

## Verification

Exercise competing sockets in a disposable public realm with a paged roster. Fail a write after a partial stage, check the last published record, retry and stop the process without a shutdown save. Check the original account and character slot for every affected balance. Keep a forged weapon in exactly one place across escrow and both buyers. Verify the quest flag and reward after recovery. Keep tests independent of the public world and real player data.

See the [socket and restart checks](../../tests/economy-recovery.test.js), [failure injection](../../tests/fixtures/economy-host.mjs) and [results at the account limit](../evidence/economy-0336.md).
