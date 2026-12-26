---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# How long does a scene live?

[Guide](start.md) · [Drawing a frame](renderer.md) · [Characters](characters.md) · [Frame timing](frame-time.md) · [Network](network.md)

Suppose a mage opens the mirror, tries on armor, walks into a crypt, loses the connection and returns. Which objects should survive? Use this guide to find their owners in 0.37.1. Start with the short journey below. When changing a resource, find its row in the ownership tables and follow the release path before adding a new allocation.

The [bite transition](../design/ADR-002-rigs.md#cancelling-a-bite) keeps one pose per interrupted actor. Its four paw samples belong to the same rig. Replacing the rig drops those references. Snow and rain have a different lifetime. [One particle field](../design/moving-sky.md#the-northern-snow-line) follows the view through every outdoor crossing. Moving indoors hides it and sets the draw count to zero. Returning outdoors samples the new position and time without replaying missed weather.

For destination hints follow the [focus arbitration and travel scheduler](../design/travel-preparation.md#focus-and-scroll). The focused location owns its preview even when scrolling brings a different button under a stationary cursor. While a worker prepares tiles, the same browser budget can advance the waterfall mesh.

## Follow a session

```text
Open page
    │
    ├── Enter credentials → optional renderer code download
    │
    └── Start play → initialize → createView and prepare once
                                      │
                ┌─────────────────────┘
                ▼
             play → arrive at selected spawn → first complete draw
                ▲                                   │
                │                                   ▼
                │                           visible game frames
                │                              │          │
                │           lost connection ───┘          └── leave
                │                   ▼                           ▼
                │              clearActors                 clearActors
                │                   │                           │
                ├── new baseline ───┘                       home menu
                │                                               │
                └────────────────── next entry ─────────────────┘
```

In [main.js](../../src/main.js), search for `initialize`, `play`, `frame` and `home`. The first account input can import the renderer module early when data saving is off. Loading the code does not create a graphics context. `initialize` creates the [world view](../../src/render/view.js) only while `state.view` is absent. It waits for the map and initial art, then stores the prepared view. The image watcher releases its callbacks in a `finally` block even on failure.

Every successful entry still calls `arrive`. The saved starting point used for preparation can differ from the selected character's actual location. Arrival takes the current world, prepares the selected spawn, assembles the first visible frame in slices, submits outstanding textures and shaders, and draws before the loading overlay closes. A session number invalidates unfinished work if the player leaves or reconnects during arrival. A failed initialization and a failed arrival have different retry paths. Initialization can create a new view on retry. An arrival failure can return home with an existing view.

The public realm sends authoritative state. Solo play calls the simulation locally. Both use the same picture-making code. During an eligible [reconnect](../../src/net/reconnect.js), the client clears transient actors, queued events, social panels, trades and market state. It waits for a new baseline before resuming. A refused or expired return can go back to the menu. Keeping the view avoids rebuilding every previously explored static scene on sign-in.

**A hidden tab is another case.** The visibility handler persists available progress, clears controls, interrupts performance sampling and pauses solo play. The frame loop skips hidden drawing. The online server can keep advancing. A tab switch does not call `clearActors`. Check [viewport recovery](../design/play-viewport.md) before treating a return from suspension as a fresh game.

## Recognize the four kinds of storage

| What you are looking at | Where it lives | What makes it go away |
|---|---|---|
| Downloaded module or compressed texture | HTTP cache or the [service worker](../../public/vale-worker.js) | Browser storage policy or that cache's own eviction rule |
| Decoded pixels, positions and triangle indices | Browser image objects and JavaScript typed arrays | Drop references when no active owner, pending job or cache still needs them |
| Vertex buffers, compiled shaders and render targets | A particular WebGL context | Dispose the corresponding resource through Three.js when its owner retires it |
| Character and quest progress | Local solo save or authoritative server storage | The [save and recovery rules](safe-return.md) apply independently of graphics |

JavaScript garbage collection can reclaim unreachable objects. It cannot tell when a shared coat is safe to remove from a graphics driver's drawing state. A `WeakMap` allows its key to disappear. It cannot call the renderer's release routines for you. Similarly, `scene.remove(mesh)` detaches the mesh, and `mesh.visible = false` keeps it attached but skips drawing. Neither operation disposes its geometry. A material can refer to a shared texture. Releasing the material should leave that texture usable by other objects.

The main canvas and the portrait have separate WebGL contexts. The same decoded texture or position array can require two GPU uploads. A live object count is useful evidence of retention. It cannot tell you a phone's total GPU memory use. Clearing site data is a poor first experiment because it can remove local progress and hides which cache caused the problem.

The HTTPS service worker only retains eligible fingerprinted bundles and versioned terrain textures with the corresponding server response header. It limits these stores to 32 and 16 entries per scope respectively. It fetches navigations from the network and can show a reconnect page on failure. Accounts, invitations and multiplayer state do not belong in this asset cache. See [cache rules](../../tests/cache-worker.test.js) and [the upgrade replay](../../tests/cache-browser.mjs).

## Walk to a door or choose a destination

```text
Map focus, hover, touch or command
    └── previewTravel → predicted target → view.prime
                                              ├── buildings and large halls
                                              ├── outdoor tiles, forest and falls
                                              └── cave and elder preparation

Walk request → planWalk → pending guide ──→ route points → steering input
                              │                    ▲
                              └── local worker ────┘

Travel action → simulation checks → accepted position → visible scene
                                            │
                                  use ready art or
                                  finish required work
```

[Travel preview](../../src/client/travel-preview.js) translates a destination button into coordinates. Repeated hints for the same point share work. Previewing a scroll cannot spend it. The simulation owns combat restrictions, unlocks, proximity checks and inventory. A route, a preview and a successful crossing are three separate events.

[Walk planning](../../src/client/walk-planner.js) sends only route coordinates, range and the relevant crossing identifier. A replacement guide, death, combat, a room change or moving more than a metre from the route start can invalidate the result. The [device worker queue](../../src/client/world-jobs.js) serves one request at a time. New route work goes ahead of waiting terrain requests, while a running job can finish. A serial number identifies its reply. The [worker](../../src/client/world-worker.js) transfers tile array buffers back to the main thread. The receiving thread owns those buffers after transfer. A blocked worker or a four-second timeout disables the queue for that page. Callers fall back to the [same algorithms](../../src/client/world-preparation.js).

**A slice is a chance to yield.** [The scheduler](../../src/render/slices.js) advances a generator until it reaches its time budget between steps. A browser task gives input and painting another opportunity. The [realm preview](../../src/render/realm.js) rotates among building, terrain and forest jobs in 2 ms slices. A pending tile leaves time for another job. Replacing the destination closes unfinished generators. Their `finally` blocks release partial work. An immediate crossing can drain required work synchronously. A 2 ms target cannot interrupt one long generator step.

### Static scenery

| Resource and owner | Retention and release boundary | Check |
|---|---|---|
| [Terrain cache](../../src/render/terrain-cache.js) and [landscape](../../src/render/realm.js) | Plan 24 m tiles out to 56 m. Show tiles closer than 46 m. The 42 mesh slots include spare landing reservations. Keep up to four additional raw tile jobs. Eviction removes the mesh, its detail selector and the geometry of the floor and water children. Shared ground materials survive. | [Tile lifetime](../../tests/terrain-cache.test.js) |
| [Forest](../../src/render/world/wilds.js) | Packed sectors contain placement matrices and bounds. Trim old sectors toward 84 entries while protecting the active set. Reuse instance batches as the camera moves. Wind and visibility update without changing tree coordinates. | [Scenery visibility](../../tests/scenery-visibility.test.js) |
| [Architecture](../../src/render/world/architecture.js) | Keep two completed large halls and at most one unfinished large hall. A completed replacement retires the oldest detached hall. The displayed hall stays protected. Canceling a preview closes its unfinished work. Permanent town facades and story rooms have separate fixed identities. | [Hall retirement](../../tests/masonry-lifetime.test.js) |
| [Masonry builder](../../src/render/world/masonry.js) | A builder records private geometry and individual lamp, flame and banner resources as it goes. Cancellation releases those private resources. Completion hands cleanup to the room. Shared textures and stone materials stay available. | [Packing in slices](../../tests/masonry-slices.test.js) |
| [Caves](../../src/render/world/grotto.js), [elders](../../src/render/actors/elder-preview.js) and [expedition art](../../src/expeditions/expedition-art.js) | These have fixed destinations. Cave and elder preparation can cancel an unfinished request. Completed objects remain reusable. Expedition areas build on first use and hide inactive roots. Passing through a new area can increase the baseline even after leaving it. | [Travel preparation](../../tests/travel-preparation.test.js) |

Trace a particular cut in [hall lifetime](../design/hall-lifetime.md) and [travel preparation](../design/travel-preparation.md). A hidden tower can be useful on the next visit. Repeating the same route should reveal whether the retained set levels off.

### People, equipment and effects

| Resource and owner | When it changes or retires | Check |
|---|---|---|
| [Approaching actor](../../src/render/actors/approach.js) | The normal frame can keep one unfinished rig. It shares a 1 ms deadline across up to four nonurgent starts. A close threat can finish immediately. A vanished actor or session change closes pending work. | [Staged actors](../../tests/staged-actors.test.js) |
| [Live actors](../../src/render/view.js) | Match by game ID. Admit within 27 m and retain existing actors out to 29 m to avoid churn. A death can play out for up to 1.6 seconds. On removal detach the rig and warning, dispose private effects and release the actor's skeleton and outfit references. | [Actor work](../../tests/actors-frame.test.js) |
| [Outfit cache](../../src/render/actors/pattern-cache.js) | Each mesh holds a reference to its original geometry. The final release adds it to the idle set. Trim idle geometry over 16 MiB, including compact indices. Active gear can exceed that amount. Eviction disposes both index variants. | [Shared gear under pressure](../../tests/actor-pressure.test.js) |
| [Portrait](../../src/render/conversation.js) and [inspection view](../../src/render/inspection.js) | A single portrait canvas moves between hosts. A replacement actor releases the previous one. The weapon-free crop shares the robe's buffers and retires when the source geometry is disposed. Changing framing must leave the world figure intact. | [Mirror ownership](../../tests/inspection-steps.js) and [WebGL replay](../../tests/inspection-browser.mjs) |
| [Missiles and loot](../../src/render/view.js) | Mark the previous set invisible, reuse matching IDs and destroy any still absent after the update. Effects expire by their own clock. The destroy helper releases private materials, instance storage and geometry tagged `ownGeometry`. Shared primitive templates survive. | [Spell work](../../tests/spell-work.test.js) |

On leaving play, `clearActors` also cancels destination preparation, clears effects and floating numbers and resets the camera rig. It keeps static art, fixed residents and the reusable renderer. This is a session reset. Closing the page ends the view's lifetime. If a future feature replaces the entire world renderer within the page, it will need a separate teardown for context-owned resources, listeners and pending work.

## Prepare the first draw

1. Pick landscape assets in [ground tiles](../../src/render/ground-tiles.js). A mobile start below Balanced with image resizing support can request 512-pixel WebP versions of the four common surface pairs. A missing or malformed derivative falls back to the original JPEG. Color and normal maps use different color handling.
2. [Texture jobs](../../src/render/loading.js) let decode work overlap and serialize uploads across browser tasks. Compact startup can shrink eligible landscape tiles before first upload. The first drain closes that window. A retry handles failed submissions. A late quality change does not replace an already live image.
3. [Prepare shaders](../../src/render/loading.js) against the intended lighting and target. A preview checks its session before submission and before examining new programs. [Shadow preparation](../../src/render/shadow-programs.js) compiles depth variants separately. It restores the previous target and scene fog before waiting. A completed shadow draw can keep texture-free character depth materials until replacement or shadow shutdown.
4. On arrival, the [view](../../src/render/view.js) assembles the actual spawn in 3 ms slices. It waits for preparation, uses a bounded GPU fence check where available, then draws. Optional preloading can reduce a first-visit delay. The driver can still defer work to a later draw.

In each normal frame, the world view refreshes transforms for visible top-level roots and resets the renderer counters once before drawing. The [film pass](../../src/render/motion/film.js) can draw to intermediate textures on non-touch High or Ultra when floating-point targets are supported and the buffer has at most 3.4 million pixels. Leaving this range releases both render targets, the full-screen plane and its materials. Mobile uses the direct path. A [shadow target](../../src/render/shadow-target.js) belongs to its light. Changing its size releases the old target and its depth texture. World and portrait lights each manage their own.

## What a quality change can do

Read [display settings](../../src/client/graphics-settings.js), [device selection and render scale](../../src/client/mobile-runtime.js) and [frame budgets](../../src/render/frame-budget.js) together. The saved preset, active scene detail and active buffer quality can all differ. A browser reporting a trackpad on a multi-touch iPad can still use mobile limits.

| At 100% resolution | Mobile pixel ceiling | Desktop pixel ceiling | Automatic shadow side, mobile / desktop |
|---|---:|---:|---|
| Temporary fallback | 340,000 | 760,000 | Off |
| Low | 810,000 | 1,180,000 | Off |
| Balanced | 1,350,000 | 2,000,000 | 1,024 |
| High | 2,100,000 | 3,200,000 | 1,024 / 1,536 |
| Ultra | 3,000,000 | 6,000,000 | 2,048 |

The tier and device pixel ratio can limit the buffer before it reaches the ceiling. At 75% or 125%, scale both dimensions and apply the overall three or six million pixel limit. The label canvas has a separate four-million-pixel ceiling. [Viewport and pointer mapping](../../src/client/play-viewport.js) must still follow the visible page.

* **Chosen at startup.** The graphics context fixes multisampling. Mobile below Balanced starts with two fire lights and one missile light, otherwise four and three. The first texture selection and starting camera distance also depend on entry settings. Starting on Low and switching to Low later can produce different resource counts.
* **Changed during play.** The adaptive controller can adjust the scene and buffer separately. Manual weather, character and scenery choices control their own paths. Compact actor indices reuse the same vertex data. A change to newly built costumes can take effect as actors are constructed. See [recovery timing](../design/adaptive-recovery.md) before tuning thresholds.
* **Covered by a panel.** Solo world drawing stops. Online background drawing targets 10 fps on mobile below Balanced, 15 on other mobile settings and 20 on desktop. Messages continue. The portrait uses an independent 12 or 30 fps budget. Face and armor inspection keep a detailed head even at mobile Low.

## Verify a suspected leak

1. Pick one version and record device, graphics preset at launch, later changes, active buffer size, camera mode and route. Use disposable local data. Run only on an otherwise quiet machine, separately from any server load trial.
2. Sample before the first visit, after one circuit and after the same circuit again. Separate hidden and active frames. Check whether each new high point corresponds to a new area, new suit, unfinished request or an object that should already be gone.
3. Use **Settings → Game diagnostics** for [recent intervals and menu response](diagnostic-reports.md). The [frame recorder](../../src/client/frame-report.js) overwrites 60 summaries of roughly one active second each. [Receipt gaps](../../src/client/diagnostic-report.js) can include delays on the main thread. The optional [local profile](../../src/client/local-profile.js) samples up to a minute and keeps its additional timing data out of the report. An unavailable [GPU timer](../../src/render/gpu-profile.js) leaves a gap in evidence. Never convert that to zero cost.
4. Inspect the same context at the same point in each circuit. Compare geometry, texture and program counts, buffer create and delete calls, JavaScript heap and frame tails separately. Browser developer tools can themselves hold references to logged objects. Record counts instead of keeping a mesh in the console.

| Observation | First place to check |
|---|---|
| New arrivals hitch but a repeat is smooth | Compare shader links, texture uploads and urgent generator drains in [arrival tests](../../tests/loading.test.js) |
| The mirror grows every time old outfits return | Check both full geometry and cropped view disposal in the [paired replay](../design/ADR-002-rigs.md#measuring-retention) |
| A canceled map selection changes the route | Check guide identity, worker reply ID and preview owner in the [worker tests](../../tests/world-worker.test.js) |
| A graphics change looks blurry or the stick shifts | Separate buffer scale from page zoom in [adaptive rendering](../../tests/adaptive-browser.mjs) and [viewport recovery](../../tests/viewport-browser.mjs) |
| A pause affects all clients at once | Correlate receipt times with [host simulation timing](../design/simulation-trace.md) before changing scene detail |

### Focused checks from the game root

```sh
node --test --test-concurrency=1 tests/terrain-cache.test.js tests/world-worker.test.js tests/masonry-lifetime.test.js
node --test tests/actor-pressure.test.js tests/loading.test.js tests/menu-budget.test.js tests/shadow-target.test.js
node --test --test-name-pattern=DD-005 tests/behaviour.test.js
node tests/inspection-browser.mjs
```

The mirror replay starts a local Vite server and counts resources in an isolated WebGL context. It does not measure phone temperatures, network latency or frame rate in combat. Use the [sustained route](../design/sustained-play.md) and [frame profiling guide](frame-time.md) for whole-scene comparisons. Keep a real Redmi Pad SE and iPad confirmation separate from desktop emulation.
