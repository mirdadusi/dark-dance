---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Preparing a detailed rig during play

[DD-071](../requirements/DD-071-hero-detail.md) requires that the hero and creatures retain their detail while the game prepares them. [ADR 002](ADR-002-rigs.md) explains why each actor owns its skeleton. A skin contains reusable vertex positions, colours, surface parameters, joint indices and weights. The skeleton supplies a separate pose for every actor using that skin.

## Where the frame can pause

[prepareActor](../../src/render/actors/actors.js) returns an iterator. The scheduler can check its time budget between calls to `.next()`. Any one call can run over budget, even if the scheduler checks the time after every step. The scheduler can also advance several inexpensive steps during one frame. The synchronous `createActor` entry drains the same construction path in one call. Use it when the result is needed immediately.

* The shared cloth texture keeps its seed, sample order, 256 × 256 pixels and scratches. Reuse stripe and warp values across rows and columns. The wrapping masks require the side length and noise periods to stay powers of two.
* Allow pauses between [cuirass plates](../../src/render/actors/cuirass.js), [hair bundles](../../src/render/actors/mage-court.js), [Under Court fittings](../../src/render/actors/under-court.js) and batches of 4,096 vertices receiving [wear and patina](../../src/render/actors/field-harness.js). Scalp bands retain the original UV coordinates and global row indices.
* [MeshBuffer](../../src/render/actors/mesh-buffer.js) copies each attribute out of scratch storage before releasing those arrays. The [normal pass](../../src/render/vertex-normals.js) pauses every 8,192 triangles or vertices and preserves triangle accumulation order.
* [Contact shadows](../../src/render/actors/contact-shadow.js) use the same 88 or 44 cell resolution as before. Occupancy pauses after groups of 8,192 vertices or triangles, filtering uses blocks of 65,536 cells within each axis, and shading pauses after 4,096 vertices. Each unfinished bake holds its own pair of grids. A `finally` block returns the pair on success, failure or cancellation. The pool retains at most one pair per resolution.

## Two requests for the same creature

[Hadrun](../../src/render/actors/hadrun.js) and the [mirror hound](../../src/render/actors/mirror-hound.js) each have a fixed shape. Their [shared builder](../../src/render/actors/quadruped.js) associates one iterator with each shape function. The first requester can pause after building the chest. If a second encounter needs the shape immediately, it continues with the remaining parts, computes normals and finishes the shadow bake. Both actors then use the same complete geometry with independent bones, motion histories and phase effects. Hadrun retains 34,477 vertices and 47,844 triangles.

Closing an owner leaves the iterator available to any remaining owner. Closing the final owner of an unfinished build cancels the iterator. If a build fails, waiting owners receive the same error and a new request can retry. An older owner cannot evict that retry. A future variant that changes the geometry or bone order needs its own shape identity.

## Reproduce the comparison

Use an existing local 0.34.3 checkout at `c4210d9` with the same installed Three dependency. From the current checkout run the [focused tests](../../tests/rig-construction.test.js), [DD-071 example](../../tests/rig-work-steps.js) and [CPU replay](../../tests/rig-profile.mjs).

```sh
node --test tests/rig-construction.test.js
node --test --test-name-pattern=DD-071 tests/behaviour.test.js
node tests/rig-profile.mjs /path/to/velthrain-0.34.3
```

The replay alternates the order of the two checkouts over five rounds, starting a fresh Node process for every route. It compares all ten rigs against the first reference run. The digests cover the typed bytes of every skinned attribute and index, attribute formats, mesh scales, bind matrices, bone names and inverses, geometry metadata, groups, bounding boxes and the fabric pixels. Timing covers elapsed time inside iterator calls. It excludes process start, imports and digest calculation.

| Median longest call on Node 26.15.1 | 0.34.3 | 0.34.4 |
| --- | ---: | ---: |
| First mage including cloth | 6.34 ms | 4.42 ms |
| Dark elf with inlays | 4.38 ms | 3.58 ms |
| Dwarf with reduced outfit | 6.98 ms | 4.30 ms |
| Portrait | 13.37 ms | 4.05 ms |
| Hadrun | 16.01 ms | 1.05 ms |
| Mirror hound | 3.89 ms | 0.80 ms |
| Under Court | 7.03 ms | 2.03 ms |
| Knight | 3.55 ms | 1.71 ms |
| Archer with reduced outfit | 4.07 ms | 2.61 ms |
| Miren | 2.12 ms | 2.04 ms |

All digests matched. The route median was 291.48 ms before and 281.44 ms after. A separate five-round comparison gave 318.15 ms and 322.26 ms, respectively. Total construction time varied with host activity. The consistent gain was shorter pauses inside individual calls. Hadrun still took 16.35 ms of total work in the tabulated run, spread over 75 calls. No fixed frame-time guarantee follows from these measurements. Browser shader compilation, GPU uploads, physical Redmi Pad SE frame pacing and sustained MacBook performance require separate checks.

## Replaying a first encounter

The [cold Hadrun example](../requirements/DD-071-hero-detail.md) needs a fresh model cache. Testing [paw contact](ADR-002-rigs.md#supporting-the-body) earlier in the suite can build the same creature. The [BDD runner](../../tests/behaviour.test.js) now executes the [cold rig steps](../../tests/rig-work-steps.js) in a dedicated Node worker with its own module graph. Only step names cross the boundary. All assertions about the pause, shared finished geometry and separate skeletons still run together. An assertion in the worker fails the parent test. Production never clears a live character cache for this check.
