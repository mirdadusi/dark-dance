---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Travel preparation and the first visible frame

[DD-054](../requirements/DD-054-streaming.md), [DD-059](../requirements/DD-059-arrival.md) and [DD-060](../requirements/DD-060-crossings.md) cover different parts of a crossing. Trace a trip from the prompt to the first picture, then repeat the trace while cancelling the trip halfway through.

## Who owns the decision

1. The [HUD](../../src/main.js) sees a relevant nearby prompt, focus, pointer entry, press or action. The [travel resolver](../../src/client/travel-preview.js) looks up a landing in the existing room, scroll, hunt and expedition data. Consecutive hints at the same coordinates share one request. A new play session resets the hint.
2. The [view](../../src/render/view.js) can prepare the grotto and the [realm](../../src/render/realm.js) in parallel. This prepares artwork only. The command still goes through the ordinary simulation rules for distance, combat, unlocks, inventory and floor transitions. There is no client permission to move and no preview packet. A rejected request can leave useful cached artwork.
3. The realm alternates between architecture, outdoor ground and forest work. While a worker is busy, other generators can run. When only a pending tile remains, yield to the event loop until reply or deadline. See the [tile ownership and fallback rules](terrain-streaming.md).
4. On arrival, use the actual coordinates. If a teleport beats a job, the same iterator can run to completion. The first draw can still be slow on an unannounced jump. A mesh with missing triangles or a delayed command would be a worse failure. A superseding destination retires old work at a yield boundary. Leaving play closes pending previews and invalidates queued shader callbacks.

## Slices, ownership and memory

A generator keeps its local arrays between calls to `next()`. [runSlices](../../src/render/slices.js) spends a short budget inside a browser task and returns control via a MessageChannel. A budget is checked **between** steps. A single geometry constructor or driver call can overrun it. `finishNow` drains the same recipe when the result is needed immediately. Test the worst individual step as well as total work.

* [Hall ownership](hall-lifetime.md) protects the occupied interior, limits completed halls and releases obsolete partial masonry. A map request can share work with a real approach.
* [Caves](../../src/render/world/grotto.js) start preparing within 26 m and retain the approach to 32 m to prevent repeated restarts at the edge. The two finished caverns can be reused. A pending generation loses ownership on cancellation, including when its first task has yet to run.
* [Waterfalls](../../src/render/world/cascade.js) start within 75 m, attach below 53 m and abandon an unfinished approach beyond the 81 m margin or on indoor entry unless a destination request still owns it. Completed basins stay reusable. A detached scene is still allocated. The fixed two-site cache is unsuitable for an unbounded list of new waterfalls.
* [Cavern grids](../../src/render/world/cavern-batch.js) grow typed arrays while filling rows. Release scratch references before normal calculation. Use 16-bit indices when possible. The [normal pass](../../src/render/vertex-normals.js) keeps the triangle order and Float32 accumulation of the actor path. It can yield after 8,192 triangles or vertices. Actor generation still drains that pass immediately.
* Each waterfall bank deforms a shared cylinder topology into individual slabs, preserves the two Float32 rounding steps of the old rotation and keeps flat face normals. The two repeating fern shapes are cloned. Water sheets keep every vertex and split work across groups of four. The [geometry replay](../../tests/falls-profile.mjs) checks the camera cutaway too.

## Preparing the graphics driver

The first outdoor frames prioritize the visible world. If neither waterfall is ready, frames 48, 54, 60, 66 and 72 submit at most two materials each. The detached compile samples have zero-length position attributes and, for meshes, zero-length normals. Three uses attribute presence when choosing a shader. Removing these attributes caused the preview to compile incompatible programs. Their materials are the actual first basin's eight bank variants, water sheet and spray. The second basin shares program variants through the renderer. The trade-off is earlier shader work even if the player never visits either basin. Keep these out of the loading gate and check the first seconds of play when changing this schedule.

An [optional preview](../../src/render/loading.js) yields before compilation. The [film pass](../../src/render/motion/film.js) supplies the live light set, colour target and tone mapping. Three submits links before the readiness promise resolves. Capture only the new program objects during submission, wait for the driver, then query ready bindings in 1 ms slices. A retired hall, departed player or destroyed program must not trigger those queries. A speculative failure leaves the normal draw path available. Recheck these assumptions on Three upgrades.

## Verify and roll back

Run the [crossing examples](../../tests/crossing-steps.js), [preview tests](../../tests/travel-preparation.test.js), [bank tests](../../tests/world-cover.test.js) and the [paired route](../evidence/travel-0343.md). Compare new links, frame gaps, first draw, buffers at each return and appearance. Driver caches may survive a browser restart. A steady buffer count cannot prove a GPU or heap memory bound. Revert the web bundle to the previous verified release if a crossing exposes incomplete meshes or stale rooms. No save or protocol migration is needed.
