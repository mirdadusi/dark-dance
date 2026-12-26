---
type: decision
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Admission during a gameplay save

[DD-075](../requirements/DD-075-progress.md) keeps rewards private until the [whole batch](progress-commit.md#public-simulation-and-a-delayed-file) is durable. In the [0.36.0 population test](../evidence/reliability-0360.md#connected-local-clients) a registration happened to overlap a gameplay write. The host refused it before account creation. The browser could lose a valid character choice or sign-in while another player was earning a reward.

## Where the request can wait

| Boundary | Caller | On release |
|---|---|---|
| Before registration or sign-in | [Room admission](../../src/rooms.js) | Check service and socket lifetime, pending progress and stream compatibility. Invoke authentication on the original request once. |
| A save starts during password verification | [Citizen authentication](../../src/server/citizens.js) | Keep the derived proof in the same request. Recheck connection, pending state, name ownership, current verifier, suspension and available seats before mutation. |
| Authenticated roster selection | [Character selection](../../src/server/characters.js) through the room handler | Require the same socket and roster authorization. Recheck ownership, game state, active slot constraints and capacity before entry. |

A socket has at most one admission in progress. A repeated request on that socket closes it. Waiting reserves no character, name or seat. The original eight-second join deadline and three-minute character selection timeout still run. The server never asks a browser to retransmit a password during a short wait. No new credential store, disk format or wire message is needed.

## Timing and ownership

The [admission helper](../../src/server/progress-commit.js) observes the room's existing logical save. The host measures 300 ms from the save's monotonic start. A request arriving at 270 ms has at most 30 ms of that budget left. A timer bounds the wait even if the device never completes the write. A second clock check handles timers delayed by a busy event loop. There is no polling.

A write admits up to eight waiters across all three boundaries. This bounds concurrent continuations and the burst of work when a save completes. The normal connection quotas, per-address limits and three simultaneous password derivations still apply. The limit of eight is per logical write, independent of the existing eight deferred gameplay messages per connected player. A later write that starts during password derivation has its own deadline. A waiter never chases a replacement write.

The pending promise reports success only after every required write finishes, including a second reward captured during the first flush. A superseded callback, failed write, paused room, ninth waiter or expired deadline gets no admission from this save. The existing `saving` reply allows another explicit attempt. A later successful retry of a failed save cannot replay the request. A socket closed during the wait receives nothing and cannot claim a mage.

The [return-ticket path](../../src/server/return-tickets.js) still refuses entry during a save without consuming the ticket. The [reconnect client](../../src/net/reconnect.js) already retries that request. Private party entry, password replacement, recovery codes, account deletion and in-world trades keep their previous rules. A successful registration or character switch still needs its own checkpoint.

## Regression checks

Run the following on an isolated local checkout.

```sh
node --test --test-name-pattern=DD-075 tests/behaviour.test.js
node --test tests/progress-isolation.test.js tests/recovery.test.js tests/public-persistence.test.js tests/reconnect.test.js
```

On 26 December 2026 the [WebSocket regression](../../tests/progress-isolation.test.js) first saw an immediate saving error while a public potion write was held. With the new behavior the same connection waited, received one welcome after release and the owner saw the potion use once. A slow write still refused entry and left the name free for a new registration. A closed roster lost the right to enter while its replacement succeeded. Other checks covered a ninth waiter, a superseded write, a failed flush and a [revoked password proof](../../tests/recovery.test.js). All 22 focused checks passed locally. The [executable example](../../tests/progress-steps.js) covers both writes in a single batch. These checks exercise ordering and bounded waits. They do not establish peak host capacity.
