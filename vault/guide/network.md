---
type: note
project: '[[vault/projects/velthrain]]'
status: active
area: Engineering
---

# Follow a spell from one player to another

[Guide](start.md) · [Realm architecture](realm-architecture.md) · [Encounters](encounters.md) · [Source map](source-map.md)

Imagine two players facing the Cantor. Rune casts a spell. Echo needs to see the cast, the projectile and the resulting change in boss health. Only Rune needs the new mana balance. Both need the same answer when a hit lands one frame before the shield comes back.

The *authority* is the process allowed to decide the result. Online, a single Node process owns each active world. It advances the game, decides who was in range, awards credit and sends each player a view of what happened. A WebSocket keeps an ordered, two-way connection open between the browser and that process.

| Play mode | Who runs the rules? | What travels to the client? | Where progress lives |
|---|---|---|---|
| Solo | Browser | No socket needed | Browser storage, `dd.solo` |
| Private party | Host | Shared world and events, including the other online party members' game state | Private party file on host, return token in browser |
| Ashen Vale | Host | Public scene, personal hero, own drops and filtered events | Public realm file on host |

All three use [the same simulation](../../src/core/sim.js). A chart of a shared location tells you where a door goes. Players in separate worlds cannot affect each other's fight.

## Trace a real input

1. [main.js](../../src/main.js) opens a socket relative to the game page in `connect`. A root-mounted server receives `/party?stream=2` for public accounts and `/party` for private parties. A site mounted under a path prefix needs the proxy to forward the matching WebSocket path as well as ordinary HTTP. HTTPS pages use `wss`.
2. [server.js](../../server.js) attaches [rooms.js](../../src/rooms.js) to the HTTP server. The first message is `account` for a public registration or login, `resume` for a public return ticket, or `join` for a private party. A roster-enabled login receives `characters` and sends a `character` selection. After [admission](../design/admission.md) the server sends `welcome` with the assigned `id`, world, code and capacity. Private parties also return the mage token. Keep account messages, invites, tokens, backups and private saves out of logs and screenshots.
3. [control-channel.js](../../src/net/control-channel.js) decides which control samples to transmit. The browser uses a 30 Hz timer and can also send an explicit stop. A press, sharp turn or release can send on the next sample. The browser skips sampled sends while its socket has 64,000 bytes or more queued. Steady motion needs a refresh only about every 160 ms. A menu action can travel between samples. An idle client can stay silent.
4. [realm-input.js](../../src/server/realm-input.js) records a direction, a jump flag, the latest pending cast with its aim and up to eight accepted actions. It consumes at most one jump, one cast and one queued action per host step. After more than 300 ms without another movement sample, movement stops. A separate button-only action leaves direction and expiry unchanged. A stale direction cannot keep walking a disconnected mage off a bridge.
5. [rooms.js](../../src/rooms.js) passes the input to `step` under the socket's assigned ID. The simulation owns movement, collision, spell costs, cooldowns and damage. It returns temporary events alongside the changes it made to the world.
6. [realm-stream.js](../../src/server/realm-stream.js) selects what each player sees. [stream.js](../../src/net/stream.js) reconstructs the next world. The browser uses that state for the HUD and [view.js](../../src/render/view.js) uses it to update 3D actors.

These are separate JSON text messages, shown in arrival order. The first moves east, the second requests spell slot 1 with automatic aim and the third attempts the low bell for cue 148. They can come from the same socket, whose identity is already known.

```json
{"type":"input","seq":41,"x":1,"z":0}
{"type":"input","seq":42,"x":0,"z":0,"cast":1,"auto":true}
{"type":"input","action":"bell:6:148"}
```

An action number can be syntactically valid and still arrive after its deadline. [expedition-actions.js](../../src/expeditions/expedition-actions.js) checks spelling. [timed-ward.js](../../src/expeditions/timed-ward.js) checks the current cue, role, position and eligibility. Use [the encounter experiment](encounters.md) to reproduce an expired tap. The same separation keeps quest completion and currency changes under the simulation's control.

## Understand the three clocks

- **Simulation.** [realm-clock.js](../../src/server/realm-clock.js) targets a 50 ms host tick, or 20 updates per second. A `step` of 0.05 seconds uses two physics intervals of 0.025 seconds each. One-shot controls apply once. The movement direction continues across the substeps.
- **Delivery.** Normally the server sends once per host update. Above 128 public players it combines two simulation ticks per normal broadcast, about 10 deliveries per second. When the loop falls behind it can wait for four or eight pending ticks, accumulating events for that broadcast. The clock performs at most four overdue ticks per turn, then yields. A backlog beyond 20 ticks resets the next deadline to limit catch-up work.
- **Rendering.** The browser renders at its own rate with a frame delta clamped between 1 ms and 100 ms. Online it consumes the latest reconstructed state. Only solo play calls `step` in the animation loop. Opening a menu pauses that loop in solo. A solo menu command can still run one short step. An online fight continues.

Suppose two host deadlines at 50 and 100 ms have passed when the loop wakes at 128 ms. It runs two ticks, spends the pending spell on the first, collects events from both and schedules the next deadline for 150 ms. Elapsed time in the simulation is 100 ms. Updating the world once by an arbitrary 128 ms would change input timing.

**Why movement looks continuous.** For the local online mage, [prediction](../../src/client/prediction.js) replays recent stick directions from the last authoritative position, sharing the simulation’s walking and collision rules. When the host consumes sample 42 it includes `ack: 42` only in this player's envelope. The device discards acknowledged inputs and replays newer movement. Small corrections fade out. Large changes such as teleports reset the path. Only the gesture of a spell can start early. The server owns release, damage and mana. Remote actors use [display tracks](../../src/render/presentation.js) timed to the received motion. See [the frame guide](frame-time.md) for limits.

A [private party](../../src/net/party-stream.js) can opt into `partyStream: 3` on join. The first state contains the full party view. Each next patch replaces changed fields, deletes expired fields and preserves enemy order. Owner-only duel clocks are attached separately. If the socket is too slow for a write, the next state must be complete again. A [reconnection](platforms.md) also starts with a new baseline.

## Read the public stream

A *snapshot* gives you a whole view. A *delta* or *patch* says which parts changed since the preceding view. Identity comes from an object's stable ID. A moving actor keeps its ID even if its array position changes.

`welcome` introduces the initial world. Modern public clients also request `stream: 2`, `packed: 1` and `reconnect: 1` in the account message. The first subsequent `state` patch resets the view. Later patches can omit unchanged rows. The packed option uses short JSON arrays for frequent changes. Older clients may receive a full view or an earlier patch format. The original full-map route has additional limits for busy realms.

| Field in a version 2 state message | What to do with it |
|---|---|
| `patch.reset` | Start with empty scene data if true. Otherwise use the preceding reconstructed view. |
| `patch.world` | Merge shared fields such as the world clock and current continent's encounter state. |
| `patch.gone` | Remove these IDs before applying new rows. Entities can leave the scene while still alive elsewhere. |
| `patch.players`, `patch.enemies`, `patch.bolts` | Install new records or merge motion arrays into matching IDs. |
| `hero` | Overwrite the owner's public row with the private hero. A partial update without an ID merges into the previous private hero. |
| `drops` | Replace personal drops when present. An empty array clears them. An omitted field reuses the previous list. |
| `events` | Decode and play effects for this delivery. A hit animation is temporary. Health lives on the actor. |

[scene-delta.js](../../src/net/scene-delta.js) shares projections with clients that had the same previous visible ID set. [hero-snapshot.js](../../src/net/hero-snapshot.js) compares slower-changing private fields separately. For a packed reader with a stable field layout, a changed inventory can travel as a replacement field alongside movement. A reset or field layout change sends the full hero. [Owner update tests](../../tests/owner-updates.test.js) check simultaneous changes and restoration. [packed.js](../../src/net/packed.js) translates compact effects, equipment and projectile rows. For example, a packed hit `[0,"boss",1250,-3000,70,"mage"]` decodes to a hit at X = 1.25, Z = −3, worth 70, with source `mage`. Motion records use their own layout.

The browser calls `decodeEffects` then `readState`. Keep the prior world available for comparisons. The game uses it to notice level changes, update open panels and detect the start of a battle. Changing the previous hero in place can suppress those transitions.

### Reconstruct three deliveries without starting a server

Run from the repository root. This uses the production frame writer and reader in memory. No accounts or files are created.

```sh
node --input-type=module <<'JS'
import { createWorld, join, step } from './src/core/sim.js'
import { realmBroadcast } from './src/server/realm-stream.js'
import { decodeEffects } from './src/net/packed.js'
import { readState } from './src/net/stream.js'

const world = createWorld()
world.publicRealm = true
const room = { world }
const peer = { id: 'me', packed: true }
join(world, peer.id, 'Rune')
join(world, 'ally', 'Echo')
let view
function receive(events) {
  const send = realmBroadcast(room, events)
  const packet = JSON.parse(send(peer))
  decodeEffects(packet)
  view = readState(view, packet, peer.id)
  const { reset, players, gone } = packet.patch
  console.log({ reset, rows: players.length, gone,
    myGold: view.players.me.gold, theirGold: view.players.ally.gold })
  if (!reset) console.log(players)
}
receive([])
receive(step(world, { ally: { x: 1, z: 0 } }, 0.05))
peer.rows = null
receive([])
JS
```

The first line reports a reset with two player rows. The second reports one movement row for Echo. The third resets both rows after the sender forgets the earlier view. Rune's gold is present each time. Echo's gold is `undefined`. An example movement row from the second delivery is shown below.

```json
["ally",1.46,0,1.571,120,0,0,0,1,0,0]
```

Read the fields from left to right as ID, X, Z, yaw in radians, HP, hurt timer, frozen timer, combat flag, protection flag, rescue timer and respawn timer. The short form can leave six trailing zeroes off. A 22-field equipment row describes a different record shape. Always update the encoder and decoder together.

## Keep a crowd understandable

The world can hold more actors than one phone needs to draw. Showing only the relevant area is often called *interest management*.

- The [connection index](../../src/server/realm-ownership.js) gives one socket command authority for each connected mage. A doorway changes the [zone](../design/world-zones.md) derived from the simulation position. Neither an encounter nor a socket owns a second copy of the character.
- Up to 64 connected players, public scenes group mages by the outdoors or their exact interior. In a larger population, [realm-stream.js](../../src/server/realm-stream.js) groups positions into six-metre cells. It looks outward in rings and keeps up to twelve nearby public mage rows in the base scene. The range is 48 metres from the cell centre. A small preference for previously visible actors reduces flicker near a tie.
- The owner receives a private hero. Nearby friends, the duel or trade partner, siege roster and certain encounter roles can add public rows. Select these rows inside the current space. A friend in a different dungeon can stay online through the friends packet. Enemy and dangerous projectile selection is separate. A HUD can show a global player count greater than the number of characters on screen.
- [region-stream.js](../../src/server/region-stream.js) exposes only the local continent's encounter clocks. In a Dhoram fight the other room gets an idle placeholder. A move between continents clears the old key on the next patch. [Expedition stream tests](../../tests/expedition-stream.test.js) check cases such as a spell still flying at a dock after its caster leaves.
- A public mage row includes equipped gear. The owner's full inventory, quest changes and loot stay in personal data. Private party members receive a different, shared snapshot. Keep account records outside `world` for both modes.
- When a socket has at least 256 KiB queued, the [delivery gateway](../design/delivery-gateway.md) stops sending game states to that reader and discards its patch base. At 64 KiB or less the next delivery restores the current view, including the owner's inventory. Skipped sounds and effects are lost. If the queue still exceeds the recovery threshold after five seconds, the host ends that connection and the usual return rules apply.

Follow [the missed crossing example](../../tests/zone-steps.js) in a debugger. The crypt spawns once when two mages enter. One viewer skips the broadcast. The [continuity check](../../src/net/continuity.js) compares its previous token with the world's previous broadcast. A mismatch rebuilds that viewer's state. Inspect the potion count in the owner snapshot before and after the reset. No input runs twice.

For a new room, add the doorway to the [geographic catalog](../../src/world/places.js), check the interior bounds and include a player in a neighbouring space. Assert the decoded actors, projectiles, journal counts, friend indicator and any clock that must survive travel. Run the [paired profile](../design/network-profile.md) after changing selection or encoding.

## Save, leave and return

**Solo.** [main.js](../../src/main.js) calls `persist` about every 2.5 seconds during play and on additional lifecycle events. [sim.js](../../src/core/sim.js) makes a version 2 deep copy with `saveWorld`. A valid solo world has one player named by the key `me`. If browser storage is unavailable or full, the HUD warns the player.

**Private party.** A five-letter code selects a world. A protected invitation can admit a new party member. A returning mage uses the personal token kept in `dd.realms` or exported by [online.js](../../src/net/online.js). The backup file contains that key and the code. The actual character is in the host's checkpoint.

**Public realm.** [citizens.js](../../src/server/citizens.js) handles accounts. The public file is `ashen-vale.dd-world.json`. [party-store.js](../../src/server/party-store.js) writes the world with an empty online-player table, hostile shots and a separate roster holding the heroes. A disconnect moves the player's character and personal drops out of active play. Same-cycle returns can resume the saved character and drops. A changed cycle starts the hero in the new world using retained profile data.

Every three seconds an active room normally asks the [ordered writer](../../src/server/checkpoint-writer.js) for a background save. A busy writer combines queued requests for the same room and captures the latest state at the head of the queue. Live data is captured before yielding. Encoding dormant rows, writing and flushing continue in stages. A [gameplay checkpoint](../design/progress-commit.md#isolating-gameplay-writes) for a quest reward supersedes older pending work. The server captures the result in memory. Private rooms wait for their own file. In the Vale, [up to four public steps](../design/progress-commit.md#public-simulation-and-a-delayed-file) may run behind the publication boundary. A second reward stops further steps until both commits finish. If one file is slow while several players share the Vale, the server can write a second copy of the exact same bytes. Only one can publish. Other rooms can play and save independently. Explicit account and trade transactions retain their synchronous boundary. See the [failure and ordering tests](../../tests/checkpoint-writer.test.js). The host writes a temporary file, flushes it and renames it over the previous checkpoint. A failed gameplay write pauses that room while the host retries the retained result. [Admission](../design/admission.md) can wait on a brief write and must decline entry during the pause. A graceful shutdown checkpoints connected players before closing sockets. An abrupt process failure can lose changes since the last successful save.

### What keeps running offline?

| Situation | Calendar | Combat |
|---|---|---|
| Online world with players elsewhere | Advances in simulation ticks | Empty Dhoram arena pauses its cue, then resets after 45 simulated seconds without eligible participants |
| Public room open on server, zero online | Advances roughly once a second | Ordinary combat steps stop |
| Party unloaded or host stopped | On restore, apply positive elapsed time since `savedAt` | No replay of every missed frame |
| Browser closed during solo play | Saved time resumes on load | Saved encounter resumes |

`advanceTime` handles scheduled changes such as daily patrols and hunt windows. An outstanding war challenge can expire while offline. A Dhoram response window uses its saved `remaining` duration. A post-victory replay deadline uses absolute world time and can therefore expire during downtime. The difference matters when testing a restart halfway through a handoff.

### Evolve a checkpoint safely

1. Separate the party envelope's `schema` from the simulation snapshot's `version`. The [store](../../src/server/party-store.js) uses schema 1 for a private party or a small public roster without a bench. A public roster with additional character slots uses schema 2 below the paging threshold. At [256 saved accounts](../../src/server/drop-pages.js) or more, the public writer selects schema 3 with paged drops. The reader accepts schemas 2 and 3 only for the public realm. `loadWorld` accepts simulation snapshots 1 and 2. It expects no active players in a party snapshot and validates position, timers and combat state.
2. Supply defaults when a field was absent in older worlds. [expedition-state.js](../../src/expeditions/expedition-state.js) creates idle Dhoram rooms for older snapshots. A live boss with missing room state fails validation. Preserve that distinction.
3. Include dormant heroes when moving geography. [geography.js](../../src/world/geography.js) shifts old room X positions above 172 by 360 only on pre-expansion maps. It includes enemy homes, patrols, drops and in-flight bolts. The store separately migrates dormant roster entries. The upgraded map marker prevents a second shift.
4. Rebuild derived stats and inventory in `resumeHero`. Restore temporary encounter credit only when the saved room and run still match. Write tests for the old input, upgraded state, another save and load, and a deliberately inconsistent snapshot. Use a fixture or a disposable world throughout.

## Verify and operate locally

Run these checks from the game root. The first command works entirely on local data structures. The second opens temporary loopback ports, registers two test accounts in a disposable directory and restarts its own host during the Choir's high note. It exercises packed and ordinary version 2 readers.

```sh
node --test tests/traffic.test.js tests/packed.test.js tests/realm-stream.test.js tests/expedition-stream.test.js
node --test tests/dhoram-network.test.js
```

Read [traffic tests](../../tests/traffic.test.js) for timing, [packed tests](../../tests/packed.test.js) for row compatibility, [scene tests](../../tests/realm-stream.test.js) for visibility, and [the socket helper](../../tests/realm-client.js) for a working receiver. [Dhoram's restart test](../../tests/dhoram-network.test.js) waits for authoritative frames and validates the same boss ID, previous operator and cue number after login. [Party tests](../../tests/rooms.test.js) cover private returns and [community tests](../../tests/commons.test.js) cover account continuity.

To try the browser with a new local save directory on macOS or Linux, start in a clean shell with the project's dependencies installed. Keep this terminal open. Retain the printed path for the restart.

```sh
sandbox=$(mktemp -d)
printf '%s\n' "$sandbox"
VELTHRAIN_DATA_DIR="$sandbox" HOST=127.0.0.1 PORT=4177 npm run dev
```

In a second terminal, check the loopback host.

```sh
curl -fsS http://127.0.0.1:4177/health
curl -fsS http://127.0.0.1:4177/realm-status
```

Open [the local game](http://127.0.0.1:4177/), sign in with a disposable local account and earn progress. Stop the host with Control-C and wait for it to exit. Restart with the same `VELTHRAIN_DATA_DIR="$sandbox" HOST=127.0.0.1 PORT=4177 npm run dev` in the original shell. Sign back in and compare progress. Remove only the test directory you created after stopping the host and finishing your checks.

Use one writer per data directory. Keep the directory outside the web assets. The development default is `~/.dark-dance/dev-worlds` and the ordinary start command defaults to `~/.dark-dance/worlds`. Before a real upgrade, stop the writer cleanly, retain a private backup, and test restore in isolation. If a valid account appears missing, first check which mode, origin and directory you opened. A missing public save causes a fresh realm to be initialized.

| Symptom | First check |
|---|---|
| Connection refused | Check the terminal's listening address and port, then `/health`. A closed local host has no socket listener. |
| Page opens but sign-in fails | Inspect `/realm-status` and the WebSocket upgrade request path and origin. A host configured only for private parties disables public accounts. |
| Motion sticks after tab changes | Compare outgoing samples with the 300 ms motion timeout. |
| Scene freezes but the server stays healthy | Inspect incoming state cadence, reset frames and queued socket bytes. Compare them with local render times before changing physics. |
| A boss cue is missing after travel | Check the current expedition key, projected room slot, `patch.reset` and previous view. |
| Progress is missing after restart | Check save warnings, free space, selected store and last successful checkpoint. Preserve the existing files for diagnosis. |

The server's configured login ceiling is separate from the number of saved accounts and from measured throughput. `VELTHRAIN_REALM_SIZE` accepts 1 through 1,000 concurrent public logins. The public roster supports 2,048 saved accounts. A private party supports eight online and 64 saved mages. `/realm-status` reports the running process's current capacity. Measure throughput separately on the target hardware before changing that ceiling.
