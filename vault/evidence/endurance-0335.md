---
type: note
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Two-hour Ubuntu run · 0.33.5

**Passed [DD-006](../requirements/DD-006-capacity.md) on 24 December 2026 UTC.** [GitHub job 159507292492](https://github.com/mirdadusi/velthrain/actions/runs/51606340968/job/159507292492) ran [58de2f1](https://github.com/mirdadusi/velthrain/commit/58de2f1d4033bdc9d2175b595a74bc0b94156cc3) on a standard GitHub-hosted Ubuntu 26.04.1 runner with Node 24.24.0. The game and 200 simulated clients shared that machine. They communicated over direct loopback WebSockets. The 201st registration was refused. Measured play began at 14:38:35 and finished at 16:38:35. The generator and strict reporter both passed on the first attempt.

## Receiver comparison

| Workload | Worst player p95 | Worst player p99 | Longest gap | Receivers missing a target |
| --- | ---: | ---: | ---: | ---: |
| Travel | 104.3 ms | 108.5 ms | 136.6 ms | 0 |
| Crowd | 104.2 ms | 108.7 ms | 124.3 ms | 0 |
| Overall | 104.2 ms | 108.6 ms | 136.6 ms | 0 |

Every client received 72,000 updates. The 14,400,000 deliveries matched server attempts with no skips or unexpected disconnects. The payload averaged 29.8 Mbit/s. All 720 ten-second intervals met the movement, arrival and casting thresholds. Clients observed ten scheduled attacks, five each at Rookhaven and Alderwick. There were 2,803,864 cast requests, 43,633 travel requests, one observed death and one revival.

## Storage and progress

The world advanced at 100% speed over 144,000 steps. The monitor collected 1,440 windows with zero warnings and critical alerts. It counted 3,824 saves including 1,757 asynchronous gameplay checkpoints and zero failures. The longest gameplay save took 24.7 ms, including 5.6 ms of capture, 5.2 ms of writing, 5.4 ms of flushing and 8.5 ms of closing and publishing. The longest background save took 54.3 ms. There was no synchronous barrier during measured play. The event loop peaked at 49.8 ms. Resident memory was 169 MiB at the first sample and 327 MiB at the last. These two samples cannot establish a leak or steady-state memory use.

The separate synchronous shutdown checkpoint succeeded. All 200 original hero IDs matched. All 200 account-bound persisted character records matched the final authoritative characters, including XP, balances, inventory and upgrades. The comparison uses the game's persistence view for arena play. The job reports only counts. Check [abrupt termination and in-flight disconnects](isolation-0335.md#what-was-exercised) separately.

## Interpretation and cost

The [earlier failed test](endurance-0333.md) recorded a 4,440.2 ms gap during a long synchronous flush. This run's largest gap was 136.6 ms, but its storage also responded faster. The difference cannot be attributed entirely to the code change. The [controlled replay](isolation-0335.md#controlled-replay) shows that another party can keep playing while a public save is held for over four seconds.

The [manual workflow](../../.github/workflows/endurance.yml) used a standard runner for a verified public repository under [GitHub's billing rules](https://docs.github.com/en/billing/concepts/product-billing/github-actions). The run contained zero uploaded artifacts. GitHub reported zero active Actions cache bytes for the repository at completion. No deployment, external load generator or paid service was needed. Use the [same two-hour procedure](../capacity.md#local-endurance) for future comparisons. Keep the 200-player live admission limit. Encrypted hosting, a higher population and device rendering each require separate evidence.
