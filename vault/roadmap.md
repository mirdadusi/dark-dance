---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Velthrain release roadmap

Use this page from [the Vaultbench project](projects/velthrain.md) to decide what to measure next. Each stage has an outcome, an exception to test, and evidence to collect. A planned test, a passing isolated test and a live rollout are separate records. The version numbers describe intended work. They do not promise dates or authorize spending.

## Decisions that apply throughout

* Keep public admission at **200 simultaneous players**. Change it only after [DD-006](requirements/DD-006-capacity.md) passes for the proposed limit on a representative encrypted path with an independent generator. Saved accounts and concurrent players are different counts.
* Follow the [zero additional cost policy](workflow.md#zero-additional-cost). Existing hardware is the default. Use the guarded public standard Ubuntu workflow only while its cost conditions hold. Never buy capacity or incur metered overages for a target. If a hosted check cannot be verified as included, keep it open and publish the local evidence.
* Use [specifications, examples and tests](workflow.md) for each change. Link the requirement, architecture decision, failing case, passing checks, benchmark, known limits and rollback path. Preserve the old measurements. Keep diagnostic data private. Use a disposable realm for destructive tests.
* Keep combat authoritative on the server. Preserve the browser, Android and iOS clients, existing accounts and saved characters. A web update and a signed store release have separate checks.

## 0.32 · Performance and responsiveness

Delivered the [input and responsiveness work](evidence/responsiveness-032.md), configurable touch controls, optional diagnostics, [graphics and encounter changes](evidence/clarity.md). The last cited physical Android sample averaged 23.1 fps. Retain the [tester route](../mobile/play/closed-test-feedback.md) for comparison.

## 0.33 · Persistence, profiling and monitoring

| Revision | Scope and evidence |
| --- | --- |
| 0.33.0 | [Protect confirmed progress, measure the host and profile one active client](evidence/production-033.md) |
| 0.33.1 | [Reduce synchronous work on a large roster and measure startup](evidence/checkpoints-0331.md) |
| 0.33.2 | [Exercise both sieges and crowded travel](evidence/endurance-0332.md) |
| 0.33.3 | [Protect character choices](evidence/checkpoints-0333.md) and reproduce the [four-second interruption](evidence/endurance-0333.md) |
| 0.33.4 | [Measure every receiver and detect long writes](evidence/delivery-0334.md) |
| 0.33.5 | [Isolate rooms](evidence/isolation-0335.md) and [compare the complete persisted characters](evidence/endurance-0335.md) |
| 0.33.6 | [Delayed writes](evidence/public-0336.md), [trade and sale recovery](evidence/economy-0336.md), [rollback and reconnects](evidence/recovery-0336.md), [two-hour results and memory](evidence/endurance-0336.md) |

### 0.33.6 acceptance and limits

**The isolated 200-player check passed on 24 December 2026 UTC.** The [first two trials](evidence/endurance-0336.md) missed arrivals during combat. After updating the simulated travellers, the [third trial](evidence/endurance-0336.md#third-run-passed-all-720-intervals) met all 720 activity intervals, restored all 200 complete characters and had a 123.8 ms maximum delivery gap. The gameplay and server builds were the same in all three trials.

The [0.34.0 rollout](evidence/rendering-0340.md#live-rollout) kept the 200-player cap and used the existing hosting allowance. Carry the [785.1 ms gap in a separate rehearsal](evidence/public-0336.md) into the next investigation and monitor the lower range of used heap over a longer session. Physical tablet verification remains open.

1. [DD-075](requirements/DD-075-progress.md) must keep progress private until publication. Test one slow file and a complete storage failure separately. Require one committed result, exact balances, no stale overwrite and no replayed purchase. A sustained inability to save must stop the affected room safely.
2. With disposable accounts test a competing market purchase, staged trade, reward, full disk, process exit, recovery from a verified backup and rollback using a matching prior program and save. Check a synchronized return of disconnected players. Do not mix deliberate disconnects with the normal endurance tally.
3. [DD-006](requirements/DD-006-capacity.md) requires two hours with 200 simulated mages, travel and crowds, ten scheduled attacks, at least 8 updates/s per player, per-player p95 below 200 ms, no gap of one second or more, no unexpected disconnects or failed saves, 99–101% clock speed and a matching restart. Refuse player 201. Run the delayed-file experiment separately with the same population.
4. Use [DD-076](requirements/DD-076-realm-ops.md) to compare memory across the run, including lower percentiles of heap and buffer use after warm-up. Investigate sustained growth. Two endpoints cannot settle a leak question. Record the observed trend and any unresolved risk.
5. Before rollout, verify free host resources, an idle realm, protected backup and rollback, browser cache replacement, diagnostics consent, service readiness, build identity and preserved accounts. Keep the physical tablet check open until measured. An isolated pass only qualifies that workload.

## 0.34 · Rendering and mobile performance

Keep a fixed scene, camera path, device, game mode, screen resolution and weather for comparisons. Preserve mage recognition, clear enemy telegraphs, spell timing, HUD sharpness and the user’s detail ceiling. Keep a high-detail reference alongside every reduced-cost version. Start with [DD-050](requirements/DD-050-displays.md), [DD-070](requirements/DD-070-responsiveness.md), [mage detail](requirements/DD-071-hero-detail.md) and [frame timing](guide/frame-time.md).

| Revision | Work | Evidence before adopting it |
| --- | --- | --- |
| 0.34.0 | [Profile CPU, GPU, network, loading, allocations and draw cost](evidence/rendering-0340.md) | MacBook and emulated tablet baselines recorded. Check physical Redmi hardware before claiming a device result. Keep cold, cached, exploration, combat and menu traces separate |
| 0.34.1 | [City and actor visibility](evidence/visibility-0341.md) with existing distance-based detail | [Live](evidence/visibility-0341.md#live-rollout). City and combat comparisons passed for shadows, camera reversals, silhouettes and hidden attack cues. Repeat on the physical Redmi Pad SE |
| 0.34.2 | [Mobile texture delivery and GPU budgets](design/texture-delivery.md), [shadow memory](design/shadow-target.md) and [KTX2 evaluation](evidence/basis-0342.md) | [Live](evidence/textures-0342.md#live-rollout). [Paired checks](evidence/textures-0342.md) cover transfer, decoding, shader switching, image recovery, attribution, geometry and appearance. Verify physical Redmi behavior separately |
| 0.34.3 | [Stream terrain](design/terrain-streaming.md), [release abandoned rooms](design/hall-lifetime.md) and [prepare travel shaders](design/travel-preparation.md) | [Live](evidence/travel-0343.md#live-rollout). [Paired travel measurements](evidence/travel-0343.md) compare first visits, two return circuits, exact geometry and buffer counts. Investigate the first draw at Veilfall and check sustained exploration on the physical tablet |
| 0.34.4 | [Rig construction](design/rig-construction.md), [crowd animation and skinning](design/crowd-animation.md), [spell effects](design/spell-work.md) and [waterfalls](design/travel-preparation.md) | [Live](evidence/combat-0344.md#live-rollout). [Checks](evidence/combat-0344.md) compare poses, combat, crowds, full-detail rendering and first arrivals. Verify on a physical Redmi Pad SE |
| 0.34.5 | [iPad control recovery](design/play-viewport.md), [sky and weather](design/moving-sky.md), [shadows](design/shadow-target.md), [water](design/puddles.md), [ice](design/spell-work.md) and [automatic quality](design/adaptive-recovery.md) | [Live](evidence/viewport-0345.md#live-rollout). [Checks](evidence/viewport-0345.md) cover browser zoom, manual settings, lighting, near-white pixels, adaptation and first visits |
| 0.34.6 | [Extended sessions](design/sustained-play.md), [tab recovery](design/play-viewport.md#returning-from-a-suspended-tab), [lighting and river crossings](design/travel-preparation.md) | [Live](evidence/exploration-0346.md#live-rollout). [Browser results](evidence/exploration-0346.md). The original iPad Pro reporter confirmed the movement lockout cleared. Keep rotation, zoom and tab-switch checks. Repeat the original one-minute route on Redmi Pad SE, then 20 minutes per setting across city, dungeon, crowd and spells. Include fresh Low, switched Low and adaptive, rotation and heat |

Proposed sustained objectives are 30 fps on Redmi Pad SE, 45–60 on modern Android hardware, 60 where supported on iPhone and iPad, 60 on MacBook and at least 60 on a gaming desktop at maximum detail. Record frame p95, p99, worst gap, frames of at least 250 ms, touch latency, memory and thermal behavior. A desktop touch simulation cannot establish a device result. Publish gaps when hardware is unavailable.

## 0.35 · Networking and world partitioning

[0.35.0 shipped](evidence/networking-0350.md#live-rollout) with one simulation per world. [DD-077](requirements/DD-077-zones.md) covers doorway transfers, invitation worlds and recovery. The [delivery gateway](design/delivery-gateway.md) handles slow readers. The [replay](design/network-profile.md) compares five workloads. The [four short local runs](evidence/networking-0350.md#200-connected-clients-on-loopback) passed at 200. Investigate the 893.2 ms peak at Alderwick alongside the 271.8 ms repeat. Keep the 200-player admission limit through the next capacity checks.

Profile shared encoding, spatial interest, bandwidth priorities and slow receivers against [the delivery contract](requirements/DD-008-delivery.md). Separate gateway, realm ownership, world zones, cooperative dungeon instances and sieges behind testable interfaces. Split processes only where measurements justify it. Exercise cross-zone travel, party transfer, lost handoff, reconnect and a slow consumer. Require one authoritative owner per mage, no duplicated rewards, correct visibility, compatible clients and bounded queues.

## 0.36 · High load and disaster recovery

[0.36.0 is live](evidence/reliability-0360.md#live-rollout). The [measurements](evidence/reliability-0360.md) cover the [visible obstacle fix](design/tree-sightlines.md#walking-into-a-solid-object), [simulation timing](design/simulation-trace.md) and [local load trials](design/realm-ladder.md) through 1,000. The first 1,000-client setup stopped during a save. The repeat passed. [Recovery](evidence/recovery-0360.md) covered process interruption, an upgrade rollback, a full-disk simulation and reconciliation on surviving storage. Keep **200** public seats. Still open are an independent encrypted trial, [one continuous day](design/day-observation.md), host replacement from a separate protected copy and a physical tablet check of obstacle visibility.

Start with isolated mixed play and a concentrated 200-player siege. With verified headroom, try 350 across cities and trading, 500 in concurrent boss fights and 1,000 distributed players. Follow [the capacity procedure](capacity.md) and stop promotion on a miss. Repeat on the independent encrypted path where included. Plan a 24-hour 200-player observation on suitable existing equipment. Record long-session memory, disk, delivery, clock, lost connections and recovery. No unverified external traffic.

Rehearse loss of a process, disk exhaustion, interrupted upgrades and host loss using protected, separately stored copies when available. Specify acceptable data-loss and recovery-time limits before making service promises. Measure both, reconcile later deletions, credentials and trades, and demonstrate restoration and rollback. See [the operating procedure](design/realm-ops.md).

## 0.37 · Production release candidate

### 0.37.0 · Stability and performance

The [first stage](evidence/stability-0370.md) covers [server and client architecture](guide/stability.md), camera clearance, portrait resource disposal, save-aware admission, cross-browser controls and the [continuous observation procedure](design/day-observation.md). Require a clean two-hour result before starting the uninterrupted 24-hour run. Keep public admission at 200. Record stalls, failed runs, thermal behavior and physical device gaps even when the average frame rate looks good.

### 0.37.1 · Existing content and gameplay

The [candidate](evidence/polish-0371.md) refines the existing six mage appearances, armor, ground contact, interrupted attacks and the northern weather transition. Public caravan and gate rewards follow participation. Compare the same routes, graphics settings, animation beats and saved builds across all 100 levels. The [architecture map](guide/stability.md#follow-the-0371-changes) explains the owners of the changes.

The [0.37.0 two-hour check](evidence/stability-0370.md#two-hour-result-and-interrupted-day) passed. The day run stopped on battery power. Repeat the full sequence with the chosen release revision on external power. Keep the 200-player limit, device checks and deployment decision separate.

### 0.37.2 · Release checks

**Candidate on hold.** The [decision](evidence/qualification-0372.md) records the local upgrade and rollback results, platform evidence and remaining risks. Follow [DD-081](requirements/DD-081-release.md) and the [runbook](design/release-checks.md). Prioritize the uninterrupted observation, physical tablet and mobile checks, asset review and a verified recovery path. Keep public admission at 200.

Freeze a tested revision and record the actual capacity and supported devices. Verify migration from earlier saves, browser and mobile updates, accessibility, English and Czech UI, account recovery and deletion, privacy, moderation, asset notices and store readiness. Rehearse staged deployment, monitoring, restore and rollback. Require a release decision that lists known limits, open defects, tester feedback and evidence for each platform. Publish only after the relevant release authorization and checks.
