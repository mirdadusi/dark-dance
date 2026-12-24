---
type: note
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Crowded cells · 0.33.2

On 23 December 2026 UTC, [DD-002](../requirements/DD-002-frames.md) counted the prior-visibility checks used to score 100 equally close mages. Two viewers shared one cell. The full sort made 198 checks. The [bounded selection](../design/ADR-001-realm.md#choosing-nearby-mages) made 100 and kept the same ordered twelve. [The independent reference](../../tests/realm-stream.test.js) sorts the whole population and checks changing densities, ties, negative coordinates, the last ring, priority players and the 48-metre limit.

## Paired replay

The development Mac with Node 26.15.1 compared the first 0.33.2 implementation to [0.33.1](https://github.com/mirdadusi/velthrain/commit/a1377714e43cca99da959b3f60c3cfeb9b78c020). Each measurement includes the shared projection and packet strings for every viewer. It excludes simulation, sockets, persistence, the client and the equality check. The two versions used the same world, events and inputs, separate per-viewer histories and alternating run order. Every one of 166,000 pairs of packets matched exactly. Four in five viewers used the packed protocol.

| Mages | Requested destinations | Previous median | New median | Previous p95 | New p95 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 200 | 1 | 2.040 ms | 1.856 ms | 2.952 ms | 2.765 ms |
| 200 | 12 | 3.585 ms | 3.212 ms | 4.451 ms | 4.206 ms |
| 1,000 | 1 | 8.682 ms | 7.741 ms | 12.153 ms | 10.808 ms |
| 1,000 | 12 | 14.288 ms | 11.674 ms | 16.229 ms | 16.211 ms |

Each row is one local run. After 15 warmup broadcasts each 200-player case has 125 measured broadcasts and each 1,000-player case has 40. Tail measurements are noisy, particularly the effectively unchanged final p95. The improvement in ordinary packet generation cannot establish the cause of the rare 290 ms update during endurance testing. Retain the 200-player limit. [Capacity and endurance](../requirements/DD-006-capacity.md) require independent tests.

## Reproduce from the game root

Use a checkout containing the baseline commit. The script extracts only the old runtime source and package metadata to a disposable directory. It uses no account data or network access. Each row prints the player count, requested destinations and the two pairs of median and p95 in milliseconds. An unequal packet stops the replay.

```sh
(
  set -eu
  ref="$(mktemp -d "${TMPDIR:-/tmp}/velthrain-frames.XXXXXXXX")"
  trap 'rm -r -- "$ref"' EXIT
  git archive a1377714e43cca99da959b3f60c3cfeb9b78c020 src package.json | tar -xf - -C "$ref"
  node --input-type=module - "$ref" <<'JS'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { createWorld, join, step } from './src/core/sim.js'
import { realmBroadcast } from './src/server/realm-stream.js'
const old = await import(pathToFileURL(process.argv[2] + '/src/server/realm-stream.js'))
for (const [n, places] of [[200, 1], [200, 12], [1000, 1], [1000, 12]]) {
  const world = createWorld(), byId = new Map(), peers = [], inputs = {}
  world.publicRealm = true
  for (let i = 0; i < n; i++) {
    const id = 'p' + (1000000000000000 + i)
    join(world, id, 'Guest' + i)
    peers.push({ id, packed: i % 5 > 0 })
    byId.set(id, { profile: { friends: [] } })
    inputs[id] = { action: 'travel:' + i % places }
  }
  step(world, inputs, .05)
  const setup = api => ({ api, room: { world, byId, members: structuredClone(peers) }, times: [] })
  const before = setup(old.realmBroadcast), after = setup(realmBroadcast)
  for (let t = 0; t < (n === 200 ? 140 : 55); t++) {
    const events = []
    for (let j = 0; j < 2; j++) {
      for (const [k, p] of peers.entries()) {
        const input = inputs[p.id], angle = t * .09 + k * 2.39
        input.action = undefined
        input.cast = (k + t * 2 + j) % 10 === 0 ? 0 : -1
        input.x = Math.cos(angle)
        input.z = Math.sin(angle)
      }
      events.push(...step(world, inputs, .05))
    }
    for (const s of t % 2 ? [after, before] : [before, after]) {
      const start = performance.now(), send = s.api(s.room, events)
      s.packets = s.room.members.map(p => send(p))
      if (t >= 15) s.times.push(performance.now() - start)
    }
    for (let i = 0; i < n; i++) assert.ok(before.packets[i] === after.packets[i])
  }
  console.log(n, places, [before, after].map(s => {
    const times = s.times.sort((a, b) => a - b)
    return [.5, .95].map(q => times[Math.floor(times.length * q)].toFixed(3))
  }))
}
JS
)
```
