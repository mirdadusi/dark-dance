---
type: note
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Enemy projection · 0.33.4

On 24 December 2026 UTC, [DD-002](../requirements/DD-002-frames.md) required identical public enemy data with fewer copies. The [first failing test](../../tests/realm-stream.test.js) saw all four enemy names read before a single viewer requested a scene. With [projection on demand](../design/ADR-001-realm.md#choosing-visible-enemies), no names were read until the first request. Three visible enemies were copied once each across three cells. The fourth contributed to the journal without appearing in a packet.

The focused checks cover private targets and patrol data, a guard crossing the exact 48-metre boundary, first sight after losing a row while another viewer keeps seeing it, and reappearance after all viewers lose sight. A separate case checks the visibility of Vessa and her veil for both population sizes. The 19 stream checks and three DD-002 examples passed.

## Paired replay

The development Mac with Node 26.15.1 compared the [0.33.3 broadcaster](https://github.com/mirdadusi/velthrain/commit/b2f452d0713afa5b44b3221a4c7a79c20941839d) with the working version. Each pair used the same moving, casting population of 200 mages with independent per-viewer histories. The two versions alternated which ran first. All **224,000 packet pairs** matched byte for byte, including 5,600 older full-frame packets.

The table gives milliseconds for one broadcast to all 200 viewers with 80% packed and 20% plain updates. Each cell lists the three runs in order. Timing covers projection and packet construction. It excludes simulation, sockets, storage, equality checks and rendering.

| Requested destinations | Previous median | New median | Previous p95 | New p95 |
| ---: | --- | --- | --- | --- |
| 1 | 1.797, 1.669, 1.683 | 1.696, 1.577, 1.557 | 2.603, 2.300, 2.312 | 2.456, 2.154, 2.297 |
| 12 | 3.208, 3.140, 3.072 | 3.004, 2.942, 3.005 | 3.980, 4.027, 3.775 | 3.825, 3.655, 3.824 |

Across each run’s 125 measured broadcasts, one destination required 3,284 public enemy rows instead of 17,235, a reduction of 81%. Twelve destinations required 10,170 instead of 17,500, a reduction of 42%. These counts measure public enemy objects and encoding entries only. Every distinct view still checks the enemy list for visibility. Median time improved in each pair. The final spread p95 rose slightly. Keep the 200-player admission limit and evaluate long stalls and network delivery with [separate endurance checks](../requirements/DD-006-capacity.md).

## Reproduce from the game root

Run `node --test tests/realm-stream.test.js tests/expedition-stream.test.js` and `DD_REQUIREMENT=vault/requirements/DD-002-frames.md npm run test:bdd`. For the performance comparison use the [paired replay script](nearby-0332.md#reproduce-from-the-game-root) with the following changes.

1. Use `b2f452d0713afa5b44b3221a4c7a79c20941839d` for the archived reference. Isolate enemy projection from the [separate owner optimization](owner-0334.md). After extracting the reference, run `mkdir "$ref/candidate" && cp -R "$ref/src" "$ref/candidate/" && cp src/server/realm-stream.js "$ref/candidate/src/server/"`. Replace the current broadcaster import with `const { realmBroadcast } = await import(pathToFileURL(process.argv[2] + '/candidate/src/server/realm-stream.js'))`. Both sides now use the same private snapshot writer. Keep 200 mages for both cases and run each case three times. Use 140 broadcasts per case, counting every pair for equality and omitting the first 15 from timings.
2. Count the previous and current public rows after each equality check using the snippet below. Initialise both counters to zero before each case. Every viewer in these cases receives stream 2, so every public enemy selected for any scene also appears in the current spatial row map.
3. Repeat each case once for compatibility with `s.room.members.map((p, i) => send(p, i % 10 === 0))`. The legacy path can bypass the spatial row map. Use this extra run only for packet equality.

```js
if (t >= 15) {
  total += world.enemies.length
  for (const enemy of world.enemies) if (after.room.spatialRows.has(enemy.id)) visible++
}
```
