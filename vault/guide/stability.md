---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Architecture and stability · 0.37.2

Start here to follow a failure through the whole game. For a first programming exercise use [one action](architecture.md). For exact imports and callers use the [generated map](source-map.md). See the [0.37.1 comparisons](../evidence/polish-0371.md) and [0.37.0 endurance record](../evidence/stability-0370.md) for measurements and outstanding checks.

## System context

```mermaid
flowchart TB
  Browser[Browser] --> Page[One web client per page]
  Android[Android WebView] --> Page
  iOS[iOS WKWebView] --> Page
  Page -->|HTTPS game and assets| Proxy[HTTPS reverse proxy]
  Page <-->|WSS player frames and commands| Proxy
  Page -->|Optional diagnostic report| Proxy
  Proxy --> Host[Node HTTP and WebSocket host]
  Host --> Static[Versioned build and static assets]
  Host --> Public[One public room]
  Host --> Party[Private rooms]
  Public --> Shared[Shared gameplay rules]
  Party --> Shared
  Page --> Solo[Solo world in page]
  Solo --> Shared
  Solo --> Local[Browser storage]
  Page <-->|Preparation jobs| Worker[Browser worker]
  Public --> Writer[Checkpoint writer]
  Party --> Writer
  Writer --> Saves[Private world files]
  Host --> Inbox[Separate diagnostic storage]
  Saves --> Copy[Verified recovery generation]
```

The boxes for rooms and rules represent JavaScript objects and modules. Each host loads its own copy of the rules, as does each solo page. They share source code. There is no shared memory between the host and a browser. The browser worker prepares data and cannot change the active room. Run only one writer on a world directory. The capacity experiment launches a disposable second process on loopback with its own directory.

A network round trip crosses a proxy in production. The application sees a static request, a WebSocket upgrade or a diagnostic request in [server.js](../../server.js). A working `/health` proves that HTTP answered. Verify `/realm-status`, current room metrics and a test client's frame delivery separately. Local direct sockets skip the public network and TLS. The [capacity rules](../requirements/DD-006-capacity.md) therefore need independent evidence before raising admission.

## Find the owner of a change

| Question | Authority and representation | Follow the implementation and check |
|---|---|---|
| Did a touch become a cast? | The page owns layout, focus, cancellation and pending input. The room validates the requested action. | [Controls](../../src/client/controls.js), [touch layout](../../src/client/touch-layout.js), [tablet recovery](../design/play-viewport.md), [viewport test](../../tests/viewport-browser.mjs) |
| Who decides where the mage stops? | World geometry supplies walkable space. Shared rules integrate motion. Prediction is a temporary local pose. | [Physics](physics.md), [land](../../src/world/land.js), [prediction](../../src/client/prediction.js), [contact route](../../tests/contact-steps.js) |
| Why does a building appear to move? | The camera chooses an eye point. The visibility pass changes opacity. Neither owns collision. | [Lens probes](../../src/render/lens-clearance.js), [building fade](../../src/render/world/masonry.js), [rendered poses](../../tests/contact-browser.mjs) |
| Was damage, loot or a level earned? | The simulation owns combat, world time and rewards. A fresh world chooses a loot seed. Preserve the seed and command order when reproducing a fight. | [Simulation](../../src/core/sim.js), [progression](../../src/core/ascent.js), [gameplay](gameplay.md), [rule tests](../../tests/sim.test.js) |
| Which quest or boss is active? | Expedition plans supply locations. Encounter logic applies actions and persists the relevant progress. Views consume encounter state. | [Dispatcher](../../src/expeditions/expedition-actions.js), [shared cues](../../src/expeditions/timed-ward.js), [expedition design](../design/ADR-004-expeditions.md), [cooperative test](../../tests/othrys-network.test.js) |
| Who can see another player or item? | The host assigns a world and zone. The stream selects the recipient's public rows and private changes. | [World zones](../design/world-zones.md), [frame reconstruction](network.md), [stream checks](../../tests/region-stream.test.js) |
| Can a new login interrupt a save? | The room owns the pending write and its deadline. Authentication and roster authorization can expire while waiting. | [Admission](../design/admission.md), [save boundary](../design/progress-commit.md), [isolation tests](../../tests/progress-isolation.test.js) |
| Is the inventory safe to display after a disconnect? | The host's last committed ownership controls recovery. A screen or notification may lag. | [Realm and restart flow](realm-architecture.md), [trade](../../src/server/trade.js), [market](../../src/server/market.js), [economy recovery tests](../../tests/economy-recovery.test.js) |
| Is an actor using too much memory? | The renderer owns the live rig and frame state. Caches own shared geometry and textures. Each graphics context tracks its own resources. | [Client lifetimes](client-lifetime.md), [rig construction](../design/ADR-002-rigs.md), [mirror replay](../../tests/inspection-browser.mjs) |
| Why was an impact heard before a picture appeared? | The client consumes gameplay events into sound, motion, feedback and particles on different schedules. Only rule state determines the hit. | [Audio](../../src/audio/sound.js), [motion](../../src/render/motion), [spell effects](../design/spell-work.md), [startup check](../../tests/audio-start.test.js) |
| Which language and settings survive reopening? | The page chooses a locale and reads preferences locally. Stable IDs identify gameplay entities on the wire. | [Languages](languages.md), [graphics settings](../../src/client/graphics-settings.js), [catalog checks](../../tests/languages.test.js) |
| Who can view chat, reports and diagnostics? | The host checks a private moderation decision against the current case and its 30-day deadline. Optional diagnostic intake has a separate storage and review path. | [Operator policy](../../src/server/MODERATION.md), [account recovery and restrictions](safe-return.md#recover-a-restricted-account), [moderation tests](../../tests/moderation.test.js), [diagnostic fields](diagnostic-reports.md), [intake checks](../../tests/diagnostic-server.test.js) |
| Which release is running? | Native wrappers load the hosted game. The HTML, worker and versioned assets have different cache lifetimes. | [Platform guide](platforms.md), [worker](../../public/vale-worker.js), [cache update test](../../tests/cache-browser.mjs), [notices](../../THIRD_PARTY_NOTICES.md) |

## Time and pressure

```mermaid
sequenceDiagram
  participant U as Input and display
  participant H as Room
  participant F as Checkpoint writer
  participant G as Joining client
  U->>H: Movement and one cast
  U->>U: Predict visible movement
  H->>H: Apply the next fixed step
  H->>F: Save a durable reward
  G->>H: Sign in during this write
  alt Write finishes in time
    F-->>H: Complete the required writes
    H->>H: Recheck socket, proof and capacity
    H-->>G: Continue admission
    H-->>U: Deliver the committed result
  else Failed or overdue
    H-->>G: Saving response
    H->>H: Keep uncommitted changes private
  end
```

The diagram shows dependencies. Delivery and a new sign-in can finish in either order. The [server clock](../../src/server/realm-clock.js) advances in 50 ms steps. It can pay back four steps before yielding. Beyond twenty owed steps it resets the deadline to prevent unbounded work. A normal flush follows two steps. Falling behind can stretch a flush to four or eight steps. A 60 Hz display can draw several pictures between updates. The browser's input preview, the authoritative result and the next image have separate latency budgets.

The [operator dashboard](../design/realm-ops.md) measures server behavior in five-second windows. The [continuous recorder](../design/day-observation.md) additionally measures each client's arrivals and compares client time with the world clock. A short render frame cannot establish server health. Similarly, a steady server clock can coexist with a client spending too long compiling shaders. Use [frame timing](frame-time.md) to isolate the slow path. Keep synchronized write timings separate from background write duration and actual simulation cost.

## Follow the 0.37.2 checks

| Question | Ownership and evidence |
|---|---|
| Where does Tab go after a redraw? | [Menu navigation](../design/menu-focus.md) stores IDs and commands, scopes focus to the dialog and restores it when the panel changes. The controller handles movement separately. |
| Can an expired report still lead to suspension? | [Moderation](../../src/server/moderation.js) checks the case at the point of action. The [staged restore exercise](../../tests/commons.test.js) covers credentials, suspension, privacy and deletion after restart. |
| Which game is running? | [Launchers](platforms.md) report their own versions. The web entry identifies the browser build. The host exposes a health version. Compare all three during updates. |
| Is the earlier observation still relevant? | The [release tool](../../tools/release-check.mjs) and [supervisor](../../tests/observe-realm.mjs) use one source digest. The tool separately verifies the built browser files and reads the three original observations. |
| Which state can we restore? | [Recovery](../design/realm-ops.md#stage-a-recovery-copy) isolates each generation. Test the previous program only before admitting new progress. Preserve all later committed changes when recovering. |

Follow [one full staged switch](../design/release-checks.md#rehearse-switching-versions) and consult the [decision](../evidence/qualification-0372.md) before acting on a result.

## Follow the 0.37.1 changes

| What the player sees | Owner and lifetime | How to check it |
|---|---|---|
| Softer faces and trim that sits on the plate | The [mage profile](../../src/core/mage-profile.js) supplies the shape. The renderer builds and shades it when creating a rig. Mirror views reuse that geometry until eviction. | Follow [the rig design](../design/ADR-002-rigs.md) and [mirror ownership](client-lifetime.md). Inspect both detail tiers and the same pose under different lights. |
| An interrupted attack settles on thaw | The host owns the attack and its cancellation. The client keeps a short pose history on that actor and queries nearby ground for stance. These transforms cannot move the collider. | [Replay the strike](../design/ADR-002-rigs.md#replaying-the-change) at several frame rates. Check a fresh attack after a freeze. |
| Rain blends into snow | Realm time and position determine both weights. The browser reuses one [precipitation field](../../src/render/world/squall.js). Each frame uses those weights to light the sky, wet the ground and set the sound level. | Walk both roads through the [snow line](../design/moving-sky.md#the-northern-snow-line). Reverse course and repeat on Minimal. |
| Defense rewards follow participation | [Damage and defeat](../../src/core/sim.js) run in the authoritative world. A successful hit marks the hero for the current attack. Restart loads the mark from that hero's checkpoint. The next attack uses a different mark. | Follow [the public realm](realm-architecture.md) and [three sockets across restarts](../../tests/defense-network.test.js). Check that a spectator sees the win and gets no private reward. |

These changes leave wire formats, profile imports and native launchers intact. Older characters can start defending on their next hit. Reverting the participation rule changes who receives future awards. Preserve balances and item ownership from the latest committed world. Never replay a completed attack to repair an animation.

## Walk through the four fixes in 0.37.0

1. **Inspection.** A face crop shares a robe's vertex data with a different draw range. A weak reference lets JavaScript reclaim a key. The graphics driver still needs an explicit release signal. The cropped geometry follows the original garment's disposal. Closing the mirror while another mage wears the garment must leave that mage rendered. Watch active buffer and vertex array counts after the second full outfit circuit.
2. **Approaching a wall.** Walking uses the physical radius. A camera segment from the mage to the eye starts with zero extra width and grows toward the lens. Test a wall on both sides of the mage. A wall behind the camera path must leave the preferred distance alone. A wall between eye and target can shorten the camera and show a low textured edge. Static footprint cells restrict candidate searches. A moving or newly spawned structure would need the index updated or a separate dynamic check.
3. **Registration.** An ordinary short save can complete while the same socket waits. Up to eight requests can wait on one write. The remaining time comes from the original 300 ms deadline. Closed sockets, a replacement write, a revoked choice, a failed write or a timeout cannot grant admission. No pending login owns a player slot. Read the [detailed decision](../design/admission.md) before changing any await in authentication.

4. **Travel.** The [map input adapter](../../src/client/travel-preview.js) keeps the chosen waystone when a keyboard focus change scrolls another button under the cursor. A waystone preview needs buildings, terrain, trees and sometimes a waterfall. Terrain can yield while a worker prepares its next tile. The [destination scheduler](../../src/render/travel-jobs.js) lets waterfall geometry advance independently under the same time budget. A change of destination closes the remaining generators. A direct unannounced jump can still require synchronous work.

## Architecture review and change discipline

The [source audit](../../tools/code-atlas.mjs) found 465 source entries in this revision. The browser reaches 430 and the host reaches 126, including 95 shared by both. The simulation reaches 90. Four additional operator entry points run independently. There were no unreachable source entries or import cycles. These counts describe the source graph. They do not measure installed bytes, loaded chunks or per-frame CPU. Literal dynamic imports and worker URLs can be followed. A generated path, native bridge, shader include or server message needs a separate runtime check.

Run `node tools/code-atlas.mjs --audit` and then `node tools/code-atlas.mjs src/server/progress-commit.js` to find consumers before editing. The [boundary examples](../../tests/dhoram-steps.js) check that browser modules cannot import server code, rules cannot import a rendering adapter and server rooms cannot pull in the browser. The [Vaultbench workflow](../workflow.md) links an observable requirement, failing example, design decision, code and regression. Update this guide and the owning table whenever a resource, trust boundary, schema or lifetime changes.

Three constraints remain relevant. The UI and rules still have large composition files. Extract an operation with explicit inputs and a test before adding more responsibilities. The static grid assumes world geometry remains fixed. Revisit that assumption before introducing destructible structures with changing colliders. Finally, one Node process owns the public room. Before splitting it, measure simulation, serialization, backpressure and storage independently and define a transfer that preserves a single owner and committed reward.

## Deployment and rollback

1. Use a disposable world to verify the candidate and an older checkpoint. Check assets, locale placeholders, source map, requirements, behavior, runtime and browser suites before considering deployment. Review [the platform decisions](../evidence/qualification-0372.md#platform-decisions) for missing hardware evidence.
2. For an authorized web rollout, confirm included storage and traffic, retain a working previous release and check for active players before stopping the writer. Back up the final committed files privately. Run the new loader on the copy. Never put saves, credentials or tester reports in the public build.
3. Check the version and realm status, registration and return paths on an isolated service, a cached browser reopening online, and fresh operator samples. On an incompatible startup, close admission, preserve both revisions and follow [staged recovery](../design/realm-ops.md#stage-a-recovery-copy). Reconcile newer sales, credentials and deletions before reopening an older save.
4. A native package, a store promotion, a higher admission limit and an independent encrypted load have separate prerequisites. A passing local test cannot authorize any of them.
