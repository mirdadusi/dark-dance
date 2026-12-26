---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Safe Return to the Vale · 0.31.0

A returning player needs the right character, an intact quest and a responsive first frame. The [0.30 review](review-030.md) sets the priorities. See the [measurements and remaining checks](../evidence/safe-return.md) and [title review](../evidence/names.md). Use [the hosted game](https://relax.inspaired.tech/velthrain/) for play and isolated local worlds for development.

## Sign back in on a different device

Use a disposable local account for development. Sign out from the realm. Under **Sign in → Account recovery → Create new code**, enter the original account name and current password. Copy the new code into a secure offline location while it is visible. A new code invalidates its predecessor. Keep the code out of screenshots, logs and support tickets. Treat it as a password.

For a forgotten password, sign out everywhere and choose **Use saved code**. On a second browser, enter the original name, one-time code and new password. Save the replacement code immediately, sign in and choose the same slot. A player with neither proof has no self-service recovery. If the reply was lost after a successful reset, sign in with the new password and issue a new code. This flow only covers realm accounts. Private party return keys and local solo saves remain separate.

Follow [DD-066](../requirements/DD-066-offline-recovery.md) through the [form](../../src/client/recovery-ui.js), [account checks](../../src/server/citizens.js) and [rotation](../../src/server/account-recovery.js). Both IP and account limits apply. A valid password or recovery code is required. The server persists a digest of a random 160-bit code. It rechecks credentials after asynchronous work and rejects a reset during play. Changing credentials and checkpointing must finish together. A failed write restores the previous profile. A previously opened character picker must reauthenticate after a reset.

## Recover a restricted account

A suspension blocks play across every character slot. A signed-out owner can still request a code, recover the account and confirm deletion with the current password. Recovery preserves chat and invitation choices and the original restriction deadline. [Deleting the account](../../src/server/account-deletion.js) removes all its slots and reports involving the owner from the active checkpoint.

The [owner's CLI](../../src/server/MODERATION.md) lists open cases and queues one decision. Only the running host can change the realm. It checks the age of the report again when applying the decision. At exactly 30 days the decision becomes stale. A fresh report can use the space immediately, even before the next cleanup. The once-a-minute cleanup and startup pass remove expired records. A successful new report also drops expired cases from the same checkpoint. A failed write restores the prior data.

Run `node --test tests/commons.test.js tests/moderation.test.js` with [DD-066](../requirements/DD-066-offline-recovery.md). The deadline test advances the host clock by the final millisecond. The staged restore test uses two disposable accounts, applies a queued suspension and takes a verified backup. On a separate copy it rotates credentials, restarts, checks privacy and the original suspension, then deletes the account and restarts again. The other player can sign in. The original archive still contains the earlier account. Follow [staged recovery](../design/realm-ops.md#stage-a-recovery-copy) and reconcile later deletions, credential changes and restrictions before admitting players after a rollback.

## Keep a castle and a full roster

1. Reproduce [DD-064](../requirements/DD-064-clan-save.md) with the last member of a clan that owns a castle. The [room](../../src/rooms.js) must save the mutation before announcing success. On failure, verify the member, ownership and current siege in memory and again after restart. Retry once.
2. Follow [DD-065](../requirements/DD-065-dormant-loot.md) into [party-store](../../src/server/party-store.js). Loot for a benched mage belongs to that slot. An offline seller can still earn gold. The drop codec reuses only immutable lists of dormant items. A compressed page can be reused after a reload if the validated list serializes to the original bytes. If terrain migration moves even one item, recompress the updated list. A separate [roster cache](../design/progress-commit.md#reusing-offline-records) can retain encoded offline rows across simulation saves. Always serialize live heroes, escrow, active drops and the world afresh. Account transactions rebuild every row.
3. At 256 or more public accounts, schema 3 can store a compressed page per dormant character. The [codec](../../src/server/drop-pages.js) caps inflated output at 16 KiB per page. Larger original lists stay inline. Restoring checks owners and existing save validation still runs. Reject malformed files without starting an empty replacement world. The whole checkpoint still has a 32 MiB ceiling.

### Changes in 0.33

An interrupted session can now encounter a pending save. A return attempt waits within the existing reconnect window and sends only the admission request. A manual sign-in may need to wait until the room recovers. Follow [the save boundary](../design/progress-commit.md) for what persists across a crash, and [the operator guide](../design/realm-ops.md) for recovery checks. Web builds in 0.33 work with the released 0.31 and 0.32 mobile shells.

### Upgrade and rollback rehearsal

The [0.33.6 rehearsal](../evidence/recovery-0336.md) exercises the following procedure with disposable directory copies, real sign-ins and two verified generations. Keep public return tickets separate from persistent private party tokens. A restart invalidates all public tickets, even when restoring the correct accounts. In the same running process, a dropped client can still return once with its own unexpired ticket.

- Stop writes, save the old program version and take a protected backup of the complete world directory. Check the actual host’s save location. It may use `VELTHRAIN_DATA_DIR`, the older `DARK_DANCE_DATA_DIR` setting or the default `~/.dark-dance/worlds`. The container uses `/worlds`. Never commit saves or use them in a public test.
- Start 0.31 on an isolated copy with a separate port, loopback binding and no production clients. It reads schemas 1, 2 and 3. Check roster slots, unclaimed loot, crown, account login, friends, escrow and an offline payout. Save, stop and reopen the same copy. Verify the records again.
- Earlier hosts cannot read schema 3. To roll back, stop the new host, preserve the newer state separately and restore the old program **and its matching pre-upgrade backup**. A backup restore loses later changes, including credential rotation. Reconcile later activity and restrict access until account changes are resolved. Never lower the schema number manually.
- Keep the 200-player admission limit. A full roster test measures storage and synchronous checkpoint delays. It cannot certify network capacity. See the [results](../evidence/safe-return.md).

## Draw the selected mage once

The [renderer](../../src/render/view.js) stages the selected face, armor and staff before the first live pose. Cancelling an arrival invalidates unfinished work. A late task must never mount a previous slot. [Texture uploads](../../src/render/loading.js) can retry a failed image once without blocking unrelated maps. The first draw also pays for shadow shaders. [Prepare a depth material](../../src/render/shadow-programs.js) for each caster style, restore the active render target and fog before yielding, and release the temporary materials after use. This retains the selected detail level.

Run `node tests/return-browser.mjs` with other workloads stopped. The [test](../../tests/return-browser.mjs) creates synthetic saves, interrupts one arrival and compares the drawn head, armor and inlay against the chosen character. Check the browser's frame intervals alongside total preparation and arrival time. A fast average can hide a single long frame. See [DD-067](../requirements/DD-067-return-loading.md).

## Rejoin the Hanging Choir

At Sada’s prism in Karstwatch, watch the new brass rings tilt. After starting the quest in Dhoram, inspect the smaller ornament on your staff. The [original Blender source](../../tools/prism-collar.py) generates a rigid GLB with a four-second clip. The [mount](../../src/expeditions/dhoram/prism.js) samples world time, shares geometry and materials, and only attaches a clone on a current frame. The staff mount is a child of the casting tip. A child transform cannot move its parent. The optional model can fail and retry after 30 seconds. Interaction range, spell origin and rewards still come from the simulation. See [DD-068](../requirements/DD-068-prism.md) and the [workshop](art-workshop.md).

Run `node --test tests/dhoram-network.test.js`. Two sockets take the cage and start the duet. The test restarts the server between notes and checks each partner's next cue in English and Czech. After the fight it restarts again and replays an old action. Compare gold, XP, kills and quest credit before and after that replay.

For a new localisable action, add a stable ID to [English](../../src/i18n/en/notices.json) and [Czech](../../src/i18n/cs/notices.json). Pass named values and the English fallback on the event. Render at the display boundary with [renderNotice](../../src/i18n/index.js). Keep the original text for legacy clients and leave player names and chat untouched. Under [DD-069](../requirements/DD-069-return-client.md), diagnostics also separate the downloaded game version from the native shell. A shell string describes the client and grants no privileges.

## Before distribution

Check every new asset against [the manifest](../../tools/asset-rights.json). Record its origin, evidence, terms, review status for commercial use and redistribution, and SHA-256. Run `npm run notices:check`. A successful digest check proves which files were tested. Resolve each relevant **review** entry separately before distribution. The [commercial review](commercial-readiness.md) covers the earlier release. The [title study](../evidence/names.md) records the choice of Velthrain and the remaining checks.
