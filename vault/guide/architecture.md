---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Follow one action through the engine

[Start here](start.md) · [Code index](source-map.md) · [Previous architecture decisions](../design/architecture.md)

For 0.37.0 start with the [architecture map and failure paths](stability.md). Follow [resource lifetimes on the client](client-lifetime.md) and [what the server owns](realm-architecture.md) from there. The repository review below preserves its original version and measurements.

Imagine pressing **T** at a bell. Your fingers mean “try to ring it”. Only the process running the rules knows whether it is still your turn. The animation shows that decision. This distinction matters as soon as a second player is involved.

## Where the game starts

| Process | First files to open | Lifetime and purpose |
| --- | --- | --- |
| Browser or mobile web view | [index.html](../../index.html), [main.js](../../src/main.js) | One page, menus, controls, game loop and the current view |
| Solo | [sim.js](../../src/core/sim.js), [world geometry](../../src/world/land.js) | An in-memory world attached to that page and occasionally serialized |
| Multiplayer host | [server.js](../../server.js), [rooms.js](../../src/rooms.js) | HTTP host and WebSocket room manager. Each room owns its mutable world |
| Renderer | [view.js](../../src/render/view.js), [realm.js](../../src/render/realm.js) | A reusable scene, camera, environment, actors and effects loaded after entry |
| Development | [Vite config](../../vite.config.js), [lab](../../tools/learning-lab.html), [test scripts](../../package.json) | Serve modules, inspect examples and create production assets |

The host binds its port, then [restores the public save](../design/realm-ops.md#bind-and-restore) before starting its clock. This keeps loading out of the first second of gameplay. An empty host waits for a player before creating a world. For a damaged public save, check the private dashboard and preserve the original file. The HTTP process can still answer requests and host private parties.

```mermaid
flowchart TD
  Keys[Keyboard, gamepad or tap] --> Control[Browser controls]
  Control --> Mode{Session}
  Mode -->|Solo| S[step on this page]
  Mode -->|Online| W[Input packet]
  W --> R[Room validates and schedules]
  R --> H[step on host]
  Laws[Terrain, spell and expedition rules] --> H
  Laws --> S
  H --> Save[Host checkpoint]
  S --> Local[Device checkpoint]
  H --> Encode[Nearby state and events]
  Encode --> Merge[Client reconstruction]
  Merge --> Draw[View, sound and HUD]
  S --> Draw
```

If diagrams are unavailable, follow the two paths from the controls row down. In solo, the browser advances the world. Online, a room advances it and sends each participant a view. Both use the same exported `step`.

## Read a frame with a debugger

Find `frame(now)` near the end of [main.js](../../src/main.js). The browser calls it whenever it is ready to redraw. Keep the sources tab open and put a conditional breakpoint on a particular event. Stopping every frame quickly obscures timing problems.

1. Schedule the next callback. Convert elapsed milliseconds to seconds and clamp the local interval to 0.001–0.1. Hidden documents skip the remaining work. A long tab switch cannot become a single enormous movement.
2. Poll the controller, check whether a world exists, sample mobile rendering cost and periodically call `persist` after 2.5 seconds. There are also lifecycle and action paths. A timer alone is insufficient protection for a closing tab.
3. Refresh a portrait or rehearsal when appropriate. A panel pauses solo frame advancement. Online peers still have a running server clock while reading a journal.
4. Update guided movement and controls. In solo, append the events from `step`. Online, queued messages supply state and feedback. A solo menu command can also run a tiny step outside the frame. Search for `1 / 120` in the same file.
5. Drain the queue once, relay device feedback, pass the world and events to the view, then draw the HUD. If a number is correct in the world and wrong on the bar, start here.

**A useful mental exercise.** Suppose a 60 Hz display receives ten updates in one second. It still draws around sixty images. A wind animation can progress between packets. A player cannot acquire six extra hits just because the GPU drew six pictures between updates.

## Trace the second note

Use the [two-socket test](../../tests/dhoram-network.test.js) when stepping through a network handoff. A long debugger pause on just one live client can itself expire a cue.

| Checkpoint | Inspect | What must be true |
| --- | --- | --- |
| Physical coordinates | [bells](../../src/expeditions/dhoram/dhoram-plan.js) | The high rope is station 7, six metres east of the Choir centre |
| Prompt | [Dhoram rules](../../src/expeditions/dhoram/dhoram.js) and [journal](../../src/expeditions/dhoram/dhoram-ui.js) | The acting player sees a legal prompt. The first operator sees a partner hint |
| Action | [Dispatcher](../../src/expeditions/expedition-actions.js) | A control carries a station and its current cue identifier. Compare the command with a travel or tuning action |
| Ownership | [Room input](../../src/server/realm-input.js) and [simulation](../../src/core/sim.js) | The host supplies the player identity and looks up the current state |
| Validation | [Timed ward](../../src/expeditions/timed-ward.js) | Check membership, stage, distance, current phase, cue identifier and who pulled first |
| Transition | [Dhoram encounters](../../src/expeditions/dhoram/dhoram-encounters.js) | The score moves from high to echo. A previous command cannot satisfy this new beat |
| Replication | [Region stream](../../src/server/region-stream.js) and [decoder](../../src/net/stream.js) | Peers can reconstruct the phase and its remaining time, including after rejoining |
| Presentation | [Boss rig](../../src/render/actors/expedition-cast.js), [pose](../../src/render/motion/foundry-motion.js) and [view](../../src/render/view.js) | Read the fight state for the pose. An effect cannot unlock damage |

## How to place new code

**Pure data and rules.** A plan describes coordinates or content. A simulation mutates a world in a documented order. A pure helper such as `stormAt(seconds)` can also drive an interface. Keep time and inputs explicit. Reading browser time in a shared rule breaks headless testing and makes different clients disagree.

**Feature folders.** [Expeditions](../../src/expeditions) collect each region's plan, encounters, art, interface and tests' subjects near one another. Suffixes matter inside a feature. A `-plan.js` file can be imported from both sides. A `-ui.js` or `-art.js` file stays on the client path. Avoid one file which re-exports every layer. Loading a single constant through such a file can pull Three.js into a server test.

**One-way dependencies.** [Terrain](../../src/world/terrain.js) evaluates continuous elevation and clearings. [Grove](../../src/world/grove.js) samples that data with a per-sector random stream. [Land](../../src/world/land.js) registers collision geometry and re-exports the familiar height functions. The old terrain ↔ forest cycle would have required carefully timed initialization. The new order is independent of which module a caller loads first.

**Adapters.** [Client](../../src/client) translates screen actions. [Net](../../src/net) handles input and wire representations. [Server](../../src/server) owns admission, moderation, persistence, the market and direct trades. Shared item restrictions belong in [market rules](../../src/core/market-rules.js). A menu can preview a price, while the host must recompute whether a transfer is legal.

**Factories and strategies.** [Timed ward](../../src/expeditions/timed-ward.js) is a factory. It closes over a score, stations and behavior supplied by the caller. Selka, Dhoram and Lethra supply different scores and hazard functions. This is a strategy in plain JavaScript. Runtime progress belongs to a world. Two rooms can use the same factory configuration without sharing a current note. [Sentries](../../src/expeditions/sentries.js) and [waymarks](../../src/expeditions/expedition-art.js) reuse this principle for guard populations and visible markers.

**Registries.** [Regions](../../src/expeditions/regions.js) maps world positions to rooms. [Journeys](../../src/expeditions/expedition-ui.js) resolves interface behavior. Preserve historical room numbers, item slots, player fields and station IDs. They appear in saves and messages far beyond the file where they were first declared.

## Crowded cities

Each client sees a limited number of other mages. The host groups viewers into six-metre squares. A crowded square considers nearby rings of squares in a fixed order. While scanning a ring, keep only the best twelve candidates so far. If a newcomer ties the last place, the earlier candidate keeps it. Finish the current ring before stopping. The next player in that ring could still be closer. Friends, trade and siege priorities are handled separately. Follow [the worked example](../design/ADR-001-realm.md#choosing-nearby-mages) and [packet comparison](../evidence/nearby-0332.md) before changing selection or ordering.

## What makes a change durable

Consider a mage pressing the wrong wheel position twice, then solving the puzzle. The first two inputs can both produce a clue with no change to the puzzle. Those messages travel to the player without making everyone wait for a save. If a wrong answer resets an existing sequence, the room must save the reset. A talent selection can permanently change the mage without producing a message at all. The [simulation signals](../../src/core/progress.js) capture these distinctions. Keep the original objects when merging fixed steps. The [commit decision](../design/progress-commit.md#puzzle-clues-and-character-choices) happens before the next broadcast.

During a save, the server can borrow the live world while it encodes the encounter. Once execution yields, combat can change that world. The [storage tests](../../tests/roster-progress.test.js) exercise that boundary. The [private dashboard](../design/realm-ops.md#find-the-cost-of-a-synchronous-save) separates preparation, writing, flushing and publication. A slow [gameplay save](../design/progress-commit.md#isolate-the-room-during-a-gameplay-write) delays the room that earned the reward. A long synchronous account transaction can still affect all rooms.

## Repository review at 0.33.5

[The generated map](source-map.md) inventories all application modules and styles, plus tests, tools, launchers and mobile sources. The generator parses JavaScript, checks literal local imports, lists exports and links directly importing tests. The following counts are reachability through imports in this revision. A dynamically loaded module counts once, regardless of how often the game uses it.

| Starting point | Files reached under src |
| --- | ---: |
| Browser entry | 413 |
| HTTP host | 122 |
| Shared by both paths | 95 |
| Simulation alone | 90 |
| Independent operator commands | 4 additional |

The browser, HTTP host, [moderation command](../../src/server/moderate.js), [diagnostic review command](../../src/server/diagnostic-review.js), [backup command](../../src/server/realm-backup.js) and [dashboard](../../src/server/realm-dashboard.js) account for all 444 runtime files. The latter two read private files from separate operator processes. [Health measurements](../../src/server/realm-ops.js) run in the server. [Saving a reward](../design/progress-commit.md) happens between the simulation step and replication, so a failed checkpoint can hold back that room’s outcome. The browser and the server import the same [report schema](../../src/net/diagnostics.js). Only an operator with private file access can read the inbox. See the [diagnostic workflow](diagnostic-reports.md). This scan found no import cycles. A structural audit cannot prove that a code path executes or determine what a computed URL will resolve to. Templates, native calls, CSS selectors, shader strings and gameplay still need focused reviews and runtime checks.

For [Othrys](othrys.md), the district geometry sits in its own cacheable bundle. It excludes transitive dependencies because collision, the map and the simulation also use the district coordinates. A shared import of the plan must never preload Three.js before the player starts. The [browser test](../../tests/mobile-safety-browser.mjs) checks the deletion page for every rendering bundle.

In [Mireth](mireth.md), pathfinding and collision use a single list of canal cuts. Keep the rendering imports on the browser side of that boundary. Manual chunks in [the Vite build](../../vite.config.js) can pull an entire renderer into an unrelated page through one shared module. The [mobile safety check](../../tests/mobile-safety-browser.mjs) records script requests during account deletion so that page stays independent of WebGL.

| Risk found | What changed or remains to do |
| --- | --- |
| Shared enemy data and private rewards have different lifetimes | [Build public enemy rows once per broadcast](../design/ADR-001-realm.md#choosing-visible-enemies) when a viewer needs them. Keep [private changes](../design/ADR-003-delivery.md) on the recipient's own baseline. A missed send requires a complete refresh. |
| One fast group can hide late updates for a few players | [Measure each receiver](../design/realm-endurance.md#encrypted-trials) across both travel and crowd intervals. Validate original hero IDs separately from the account count. |
| Host-only market and trade modules were among client and core files | Both are in server. The permutation of client and server imports is checked in [DD-027](../requirements/DD-027-repository.md) |
| Drawing code lived alongside terrain and spells | Wagons, waystones and sorcery live in render. Numeric terrain helpers have no graphics dependency |
| Three regions needed similar timed mechanisms | Shared score runner and sentry lifecycle with isolated room state. [Ward journey](../../src/expeditions/ward-journey.js) owns gates, distance checks and payment. Each region supplies a route and rules. [Lethra](lethra.md) adds two successive handoffs |
| Painted sky and separate light calculations disagreed | [Sky cycle](../../src/render/sky-cycle.js) owns the source direction and attenuation. [The GPU test](../../tests/sky-light-browser.mjs) compares the shader with the JavaScript sampler. [Trace one cloud](../design/moving-sky.md) |
| The same boss can have two encounters | [Atlas](../../src/client/atlas/shores-ui.js) selects the Crucible animation by encounter score. New handoffs reuse the same rig and the local [rehearsal clock](../../src/client/atlas/rehearsal.js) |
| A wind crossing spans several frames and network updates | [Avara](avara.md) derives position and lift from one signed timer. The server validates the route and owns arrival. The client animates a kite on the interpolated mage. |
| Large renderer download | [Vite](../../vite.config.js) separates the armor builders, motion solvers and Three.js so a world edit can leave their cached copies intact. Check the first entry and a repeat load |
| Large model constructor | [actors.js](../../src/render/actors/actors.js) exceeds 2,800 lines. Extract one existing equipment family per change, preserving joint indices, silhouette and draw-call tests |
| Large rule and interface entry points | [sim.js](../../src/core/sim.js) and [main.js](../../src/main.js) are around 2,000 lines each. Extract a complete decision with input and result tests before moving another. Keep tick order and modal ownership explicit |
| Multiple lifetimes for visible objects | [view.js](../../src/render/view.js) coordinates actor reuse, region visibility and resources. Test return trips and long idle play when changing this boundary |

### Reproduce a dependency check

```sh
npm run guide:check
node tools/code-atlas.mjs --audit
node tools/code-atlas.mjs src/world/grove.js
node tools/code-atlas.mjs src/expeditions/timed-ward.js
DD_REQUIREMENT=vault/requirements/DD-027-repository.md npm run test:bdd
```

When a new mechanic spans layers, start with [gameplay recipes](gameplay.md). For player visibility, saves and room costs, continue to [networking](network.md).
