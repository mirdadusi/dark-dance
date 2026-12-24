---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Rehearsing a restore and a wave of reconnects · 0.33.6

## What must survive

The [backup requirement](../requirements/DD-076-realm-ops.md) and [rollback guide](../guide/safe-return.md#upgrade-and-rollback-rehearsal) apply to the following exercise. Use only temporary worlds, loopback listeners and synthetic accounts. Stop each writer before copying or checking a generation.

1. Back up two public accounts, a listed potion and a private party. Verify the generation before copying just the two world files to a separate private directory.
2. Start the candidate in a fresh process. Reject the old public return ticket. Sign in with the buyer’s password, purchase the saved offer while the seller is offline and reopen the same private mage with its saved party key.
3. Keep the candidate state and its own verified backup. Start the original release against a separate copy of the pre-upgrade generation. Confirm the original balances, inventory and listing. Keep the candidate generation untouched.
4. Open a copy of the candidate backup on a fresh candidate host. Confirm the settled balances, inventory and sale history, with no remaining listing. Verify the original generation again.

A separate [reconnect](../../src/net/reconnect.js) exercise must interrupt every public socket together, recover every original character on the still-running host, renew every ticket, acknowledge new input and reject a replay. Check the saved roster after shutdown. Both exercises belong to the [recovery tests](../../tests/recovery-drill.test.js).

Restoring an old generation intentionally omits later changes. In a real incident reconcile subsequent trades, payments, deletions and credential changes before admitting players. A public account on a fresh server needs a new sign-in. A private party token can return after restart. Never overwrite the original save or the only verified backup.

## Result on 24 December 2026 UTC

The full exercise passed on the development Mac with Node 26.15.1. The 0.33.3 host created a generation containing two world files. The 0.33.6 candidate opened a copy, rejected the old public ticket and settled the sale. The 0.33.3 rollback process recovered the original listing, IDs and balances. A fresh 0.33.6 process recovered the completed sale. The same private party mage returned at each stage. The two original generations passed verification again after the drill.

All 200 public clients in a separate disposable 0.33.6 realm returned with the correct identities and new tickets. Every client received an acknowledgement of fresh movement within **533 ms** of the simultaneous cut. One replay of a spent ticket failed as expected. The final save matched the checked fields for all 200 characters. The cut was deliberate and occurred outside the two-hour run.

## Reproduce locally

The standard suite creates both generations with the current checkout and reconnects four players. The full exercise requires the existing dependencies, local Git history containing [the 0.33.3 host](https://github.com/mirdadusi/velthrain/commit/8fcfd1583c40f77cedc9a414aea2dd9903ca8b7b), Git, tar and enough file descriptors to open 200 sockets. It extracts just the prior source and package manifest to a temporary directory, using the existing Node runtime and dependencies. It starts a [separate host process](../../tests/fixtures/recovery-host.mjs) for each step and runs the matching [backup command](../../src/server/realm-backup.js). Both exercises remove their temporary data on completion.

```bash
node --test tests/recovery-drill.test.js
VELTHRAIN_RECOVERY_DRILL=1 node --test tests/recovery-drill.test.js
```

In the full exercise all 200 clients first register in groups of up to three. Every socket then loses its connection in the same JavaScript turn. The normal client retry logic adds jitter before returning. Each synthetic device has a distinct test address at the loopback proxy boundary. Every client must recover its own ID, name, active slot, gold and potion count. Require 200 distinct replacement tickets, a rejected replay of a spent ticket and an acknowledgement of fresh movement for every client. Reopen the final save and check all 200 IDs, names, balances and potion counts.

## What distinguishes the recovery points

| Generation | Seller gold / potions | Buyer gold / potions | Marketplace |
| --- | --- | --- | --- |
| Before upgrade | 25 / 2 | 25 / 3 | One potion in escrow at 7 gold |
| After settlement | 32 / 2 | 18 / 4 | No listing, one sale at 7 gold |

As a negative check, a temporary local copy of the test used the pre-sale generation for the final post-sale restore. The backup was valid and the original IDs still matched. The test rejected the seller's 25 gold because the completed sale required 32. Both the synthetic data and that altered test were discarded.

The tests exercise the server and JavaScript retry path over loopback. They cannot establish encrypted network capacity, mobile reconnection latency, the effect of many players behind one address, recovery from host loss, or a guaranteed time to restore a production world.
