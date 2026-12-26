---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Continuous 24-hour observation plan

The question for [0.36](../roadmap.md) is whether saves, delivery and memory stay healthy through an uninterrupted day. This observation is **planned**. The [existing runner](../../tests/realm-capacity.mjs) and [reporter](../../tools/realm-endurance.mjs) support up to two hours. Joining twelve successful runs would hide leaks, connection churn and gaps between them.

## Before scheduling

* Reserve a quiet, powered local computer for a full day. Use an isolated world with 200 generated accounts and no path to player saves. Check disk free space, thermal conditions and automatic sleep. Use only included resources under the [cost policy](../workflow.md#zero-additional-cost). Keep the generated traffic on loopback.
* Extend the [two-hour procedure](realm-endurance.md) with a separate day mode. Maintain a single run ID, one host and one set of client sockets. Keep fixed-size per-client histograms and interval counters. Stream aggregate records to a private, size-limited file every ten minutes. Flush a heartbeat at least every five seconds. Never record traffic bodies or credentials.
* First test an interrupted file, an omitted minute, a stalled individual receiver, saturated logging, a host restart and one wrong save. Every case must fail the day report. Pass a short rehearsal and a full two-hour exercise on the candidate before starting the day.
* Measure the two-hour growth in logs and world files. Require room for twelve times that growth plus a complete checkpoint, a separate verified copy and 2 GiB spare. Stop if the remaining projection no longer fits. Do not remove saves to make room.

## During the day

Use the [mixed route](../../tests/realm-route.mjs), 30 Hz control samples, twelve destinations, alternating crowd phases and scheduled town defenses. Apply [DD-006](../requirements/DD-006-capacity.md) to each interval as well as the entire run. Maintain at least 95% activity and arrival in each ten-second window, 99–101% clock speed and at least eight updates per second per receiver. Each receiver needs a p95 below 200 ms and no one-second gap. Report p99 and the longest gap with its time. Track both processes' resident and heap memory, CPU, disk free space, save duration, skipped sends, queue pressure, connections, reconnects and [operator alerts](realm-ops.md). Compare hourly minima after warm-up for sustained growth.

Stop and retain the failing interval if a gate fails, progress is blocked, storage drops below reserve, a client disconnects unexpectedly, monitoring goes missing or the computer sleeps. Never resume the timer across a gap. Investigate sustained memory growth before accepting a result.

## Completion

Require 86,400 continuous seconds, 144 complete ten-minute records, all expected defenses and all original clients. Verify the last durable checkpoint by restarting the isolated host and comparing all 200 characters. Run the [interrupted upgrade and trade recovery](../evidence/recovery-0360.md) separately, with reconnect attempts measured outside the uninterrupted interval. Record the revision, environment, raw report location, duration, failures and limitations. The independent encrypted trial and loss of a host each require separate evidence.
