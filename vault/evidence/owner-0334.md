---
type: note
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Compact owner updates · 0.33.4

On 24 December 2026 UTC, the new [DD-008](../requirements/DD-008-delivery.md) example failed when an armor upgrade and a gold reward also sent the unchanged weapon list. A second [test](../../tests/owner-updates.test.js) exposed a stale frozen timer when its key remained in the server record but its value became undefined. The [private snapshot](../../src/net/hero-snapshot.js) now includes changed fields on packed connections and sends a complete replacement if a field disappears from JSON.

The three DD-008 examples and 19 focused owner, packed and realm tests passed. They cover simultaneous gains, a second change inside the same nested array, unchanged neighbors, exact cooldowns, landing, skipped delivery, replacement of an optional field, a different recipient and checks that old snapshots still hold their previous values.

## Compatibility

The [first packed client](https://github.com/mirdadusi/velthrain/blob/1c1445e47d00a6d45f19e0fe3b9d0bfa564f0c9d/src/stream.js) already merges a hero without an ID into the previous private hero. The [current client](../../src/main.js) calls [the state reader](../../src/net/stream.js) before [prediction](../../src/client/prediction.js), menus and effects. A reconnect uses a new welcome and a fresh baseline. The [load client](../../tests/realm-capacity.mjs) reads position, health and combat directly. Its [defender](../../tests/realm-route.mjs) reads mana and cooldowns each time and retains potion count and maximum health between changes. All those reads still work. Plain stream 2, the older streams and private parties keep their current rules.

## Paired replay

The development Mac ran Node 26.15.1 with the [0.33.3 release code](https://github.com/mirdadusi/velthrain/commit/b2f452d0713afa5b44b3221a4c7a79c20941839d) and the working version. Each run used 200 packed recipients, a fixed loot seed, two movement and casting steps per broadcast and independent receiver histories. All **16,000 packet pairs** yielded the exact authoritative private hero through both readers. All other packet fields matched. The first ten broadcasts per case contribute to equality checks only. Each byte count covers 6,000 complete UTF-8 state messages before input acknowledgements or transport framing.

| Requested destinations | Previous bytes | New bytes | Reduction |
| ---: | ---: | ---: | ---: |
| 1 | 20,326,233 | 18,877,637 | 7.13% |
| 12 | 11,352,392 | 11,322,383 | 0.26% |

The saving depends on how frequently rewards change. This four-second simulation per route measures payload size only. It gives no estimate of frame time, real network latency, handheld performance or safe admission capacity. Keep the 200-player limit pending [separate measurements](../requirements/DD-006-capacity.md).

## Reproduce from the game root

Run `DD_REQUIREMENT=vault/requirements/DD-008-delivery.md npm run test:bdd` and `node --test tests/owner-updates.test.js tests/packed.test.js tests/realm-stream.test.js`. For the byte comparison, use a checkout with the baseline commit. The following replay extracts the previous code into a temporary directory, uses no account data and removes the scratch copy on exit.

```sh
(
  set -eu
  ref="$(mktemp -d "${TMPDIR:-/tmp}/velthrain-owner.XXXXXXXX")"
  trap 'rm -r -- "$ref"' EXIT
  git archive b2f452d0713afa5b44b3221a4c7a79c20941839d src package.json | tar -xf - -C "$ref"
  node --input-type=module - "$ref" <<'JS'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { createWorld, join, step } from './src/core/sim.js'
import { readState } from './src/net/stream.js'
import { realmBroadcast } from './src/server/realm-stream.js'
const archived = file => import(pathToFileURL(process.argv[2] + '/src/' + file))
const old = await archived('server/realm-stream.js')
const release = await archived('net/stream.js')
for (const places of [1, 12]) {
  const world = createWorld(), byId = new Map(), peers = [], inputs = {}
  world.publicRealm = true
  world.lootSeed = 334
  for (let i = 0; i < 200; i++) {
    const id = 'p' + (1000000000000000 + i)
    join(world, id, 'Guest' + i)
    peers.push({ id, packed: true })
    byId.set(id, { profile: { friends: [] } })
    inputs[id] = { action: 'travel:' + i % places }
  }
  step(world, inputs, .05)
  const setup = api => ({ api, room: { world, byId }, members: structuredClone(peers), bytes: 0 })
  const before = setup(old.realmBroadcast), after = setup(realmBroadcast)
  for (let t = 0; t < 40; t++) {
    const events = []
    for (let j = 0; j < 2; j++) {
      for (const [k, p] of peers.entries()) {
        const input = inputs[p.id], angle = (t * 2 + j) / 20 + k * 2.39
        input.action = undefined
        input.cast = (k + t * 2 + j) % 10 === 0 ? 0 : -1
        input.x = Math.cos(angle)
        input.z = Math.sin(angle)
      }
      events.push(...step(world, inputs, .05))
    }
    for (const s of [before, after]) {
      const send = s.api(s.room, events)
      for (const p of s.members) {
        const raw = send(p), msg = JSON.parse(raw)
        if (t >= 10) s.bytes += Buffer.byteLength(raw)
        p.view = readState(p.view, msg, p.id)
        p.oldView = release.readState(p.oldView, msg, p.id)
        const owner = JSON.parse(JSON.stringify(world.players[p.id]))
        assert.deepEqual(p.view.players[p.id], owner)
        assert.deepEqual(p.oldView.players[p.id], owner)
        delete msg.hero
        p.rest = msg
      }
    }
    for (const [i, p] of before.members.entries()) assert.deepEqual(p.rest, after.members[i].rest)
  }
  console.log(places, before.bytes, after.bytes)
}
JS
)
```
