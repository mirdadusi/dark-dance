---
type: decision
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Delivery to slow readers

## Why a second threshold

The [room host](../../src/rooms.js) previously resumed delivery as soon as the queue fell one byte below 256 KiB. Sending a fresh view at that point could immediately block the connection again. A client that never drained could keep its place indefinitely while answering heartbeats.

The [gateway](../../src/server/delivery-gateway.js) checks each socket before constructing its view. The host samples the monotonic clock once per broadcast. It continues serving writable peers in the same pass. No timer, retry list or unsent frame belongs to the gateway.

| Reader | Decision |
| --- | --- |
| Entering a game | Send one complete uncompressed welcome. If the socket already has at least 256 KiB queued, terminate the connection. A later update cannot introduce the player or restore the missing credentials. |
| Playing, below 256 KiB | Send the projected state in the negotiated format. Keep compression disabled for public stream 2. |
| First observation at or above 256 KiB | Record the time. Release this reader's scene, private comparison data, loot list, flight flag and encounter cache. Clear the older stream's synchronisation flag. |
| Draining, above 64 KiB | Skip projection for this viewer. On the first broadcast at least five seconds after the initial observation, terminate the socket if still blocked. |
| Drained to 64 KiB or less | Clear the deadline and send a fresh view, even if the five-second mark has arrived. Future congestion starts a new interval. |

This clock measures observed queue pressure. A period without broadcasts can defer the check. The transport can still deliver frames accepted before pressure was detected.

## Which data matters during recovery

Current authoritative state takes priority over replaying missed effects. The [public projection](../../src/server/realm-stream.js) rebuilds the visible area and the exact owner, including a newly empty drop list. Stream 2 marks the patch as a reset. A full snapshot restores older clients and [invitation parties](../../src/net/party-stream.js). Each party member keeps the existing visibility rules for duel clocks. No stale sound, reward popup or attack enters a later broadcast from a skipped queue.

For example, the simulation consumes movement 42 during a stall, then receives 43 just before the connection drains. Only the owner sees acknowledgement 42 on the fresh view. [Input processing](../../src/server/realm-input.js) advances the sequence when the simulation consumes 43. The acknowledgement is attached after projection, outside shared data.

On timeout, terminating the WebSocket prevents the close handshake waiting behind the blocked writes. The normal departure handler owns persistence. An abnormal close allows an eligible public client to use its [single-use return ticket](../../src/server/return-tickets.js). A private player uses the saved party key. The [client](../../src/net/reconnect.js) retries admission only. A complete new welcome is required before play resumes.

## Limits

Each welcome or state has a 1 MiB UTF-8 limit including any acknowledgement. This leaves space for a single large full view on a writable connection. The maximum measured backlog plus the next admitted message is 262,143 + 1,048,576 = **1,310,719 bytes**. This calculation covers application bytes at admission. WebSocket framing, compression, operating system buffers, temporary serialization memory and other channels such as chat have separate costs.

An oversized view cannot be repaired by draining. Close with code 1009, which ends automatic return attempts for that session. Never send a truncated inventory. Investigate the size of the originating projection before changing this ceiling.

## Verification

Run `node --test --test-name-pattern=DD-008 tests/behaviour.test.js` and `node --test tests/delivery-gateway.test.js`. The [three-reader example](../../tests/gateway-steps.js) failed under the old rule because the recovering owner received four states instead of three. It now receives one initial state, a complete reset with only its own rewards and a later delta. A second reader remains current. Only the third connection terminates.

The [boundary tests](../../tests/delivery-gateway.test.js) exercise both thresholds, a clock starting at zero, repeated stalls, private parties, the welcome and an exact 1 MiB UTF-8 frame. A loopback test holds a real write in Node's queue and advances the gateway clock. The queue remained at 262,183 bytes until the last check before the deadline. Client and server both observed close code 1006 at timeout. This tests the [delivery contract](../requirements/DD-008-delivery.md) under controlled conditions. Actual network throughput and server capacity require [separate measurements](../capacity.md).
