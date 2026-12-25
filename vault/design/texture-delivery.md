---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Ground texture delivery and GPU budgets

[DD-054](../requirements/DD-054-streaming.md) and [DD-067](../requirements/DD-067-return-loading.md) cover a cold launch, a return to a region and an unavailable image. [DD-051](../requirements/DD-051-lights.md) covers lighting.

## Which bytes travel

Mobile Low used to fetch eight 1K JPEGs, decode them, flip them vertically and filter to 512 × 512 in the upload queue. Ship those eight filtered results as lossless WebP. Preserve the existing normal orientation, sRGB albedo, linear normals, mip chain, repeating edges and anisotropy of one. Select the tier when the view starts. Other settings, full-size maps used for expeditions and the three face sheets keep their original sampling. A later frame-rate drop never swaps live materials.

Use a separate digest per image. A missing build entry uses the original URL. A decode failure or wrong size requests the 1K image once, on the same Three loading manager and texture object. The manager must start the fallback before it finishes the failed load. That keeps the original decode, optional resize and upload retry inside the same preparation boundary. Keep cache validation on the server for any URL with a mismatched digest.

## Acceptance

The map library lasts for the active view. Clear its lookup table when a new renderer starts after an interrupted launch. A late small image from the abandoned view must never replace a newly requested full-size image. [Startup tests](../../tests/loading.test.js) exercise that order. The [browser fallback check](../../tests/ground-tiles-browser.mjs) also forces a corrupt image, a wrong size and missing bitmap support.

Only ship the derivative if it is smaller and its decoded pixels match the old Chromium upload. Compare camera turns and attack warnings at identical drawing-buffer sizes. Count WebGL texture levels and vertex and index buffers on the same route. Keep budget counters in the browser test. The game never reads images back to inspect their quality.

## Rebuild or replace a map

1. Check the original's provenance and terms in the [rights inventory](../../tools/asset-rights.json). Keep full-size originals under `public/assets`. Only the four common surfaces have compact derivatives. Their color and normal pairs must agree in scale and orientation.
2. With the installed Chromium and [cwebp](https://developers.google.com/speed/webp/docs/cwebp), run `node tools/mobile-tiles.mjs --write` after a source change. This opt-in command replaces all eight derivatives. The [encoder](../../tools/mobile-tiles.mjs) uses Chromium's medium filter, disables color conversion and bakes the old vertical flip. Run without the flag to verify existing WebPs. Browser JPEG decoding and resizing can vary. Investigate pixel changes against the reference version before regenerating.
3. Review both SHA-256 values for each changed pair in the inventory. The derivative's `originalSha256` records which source it represents. Update [the provenance log](../../ARTWORK.md), run `npm run notices` and inspect the credits. A normal build verifies the fingerprints and uses the committed files. It never needs a local encoder.
4. Run the [budget comparison](../../tests/asset-budget-browser.mjs) and [visual checks](../../tests/visibility-browser.mjs) with the previous checkout as the first argument. Compare the exact route before approving changes to its limits.

## Scene budgets

| Fixed route | Peak textures | Peak geometry buffers | Image bodies |
| --- | ---: | ---: | ---: |
| Mobile Low | 61 MiB | 37 MiB | 9.5 MiB |
| Mac Ultra | 153 MiB | 47 MiB | 13 MiB |

These are regression limits for four Rookhaven views and three Sanctuary views with six companions. They never alter the player's graphics choices. The [measurements](../evidence/textures-0342.md) distinguish this route from device memory and production login traffic. The [KTX2 comparison](../evidence/basis-0342.md) explains why there is no transcoder in the client.
