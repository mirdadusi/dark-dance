---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Forest ground texture experiment · 0.34.2

The [rendering milestone](../roadmap.md#034--rendering-and-mobile-performance) asks whether converting the [terrain maps](../../src/render/realm.js) to KTX2 saves transfer and texture memory while preserving detail.

**Keep the full-size JPEGs and leave KTX2 out of 0.34.2.** ETC1S saved space but moved the average surface normal by 7.75°. This changes the direction used to light the terrain. UASTC preserved more detail and still moved normals by 3.09°. It also made this pair larger to download. Neither result justifies a blanket conversion or any change to faces, armor or the player's quality settings. The [Mobile Low delivery path](../design/texture-delivery.md) has its own test at 512 × 512. The 1K figures here cannot stand in for those measurements.

## Measured on 25 December 2026 UTC

Chromium 159.0.8154.113 exposed ETC2 and ASTC through ANGLE Metal on the MacBook's Apple M2 Pro. Each input measured 1024 × 1024. The table counts both maps together for file and texture bytes. The JPEG texture budget assumes RGBA8. For KTX2 the probe sums the actual transcoder output uploaded to WebGL2. All budgets include the eleven mip levels down to 1 × 1. Driver padding, staging copies, CPU images and render targets are outside these numbers.

| Files → GPU format | Pair file bytes | Pair mip bytes | Color PSNR | Normal PSNR | Mean normal error |
| --- | ---: | ---: | ---: | ---: | ---: |
| JPEG → RGBA8 | 2,440,711 | 11,184,808 | Reference | Reference | Reference |
| ETC1S → ETC2 RGB | 506,678 | 1,398,128 | 28.50 dB | 26.78 dB | 7.75° |
| UASTC with Zstd → ASTC 4 × 4 | 2,692,896 | 2,796,256 | 43.55 dB | 34.24 dB | 3.09° |

ETC1S reduced file bytes by 79.2% and UASTC increased them by 10.3%. A cold client would also need Three's Basis scripts and WebAssembly, another 584,862 bytes before HTTP compression. Counting these once gives totals of 1,091,540 and 3,277,758 bytes respectively, excluding loader code. These are local byte counts. Caching, network latency and transfer encoding determine actual download time.

| Warm path | Color median | Normal median |
| --- | ---: | ---: |
| JPEG → bitmap → canvas pixels | 9.9 ms | 10.5 ms |
| ETC1S → ETC2 RGB | 3.6 ms | 3.3 ms |
| UASTC → ASTC 4 × 4 | 9.9 ms | 12.6 ms |
| Forced ETC1S → RGBA32 | 5.3 ms | 6.1 ms |
| Forced UASTC → RGBA32 | 13.0 ms | 12.8 ms |

One warm-up preceded five measurements per cell. JPEG timing includes canvas copying for the reference image. The game can pass its image directly to Three. KTX2 timing includes opening a container, allocating buffers and transcoding all mips with an initialized module. It excludes worker startup, JavaScript and WebAssembly loading, upload and GPU sampling. These different operations do not establish a startup or frame-time speedup.

## Detail and fallback

The probe encodes the shipped JPEG pixels with Basis Universal v1.60, using ETC1S quality 192 and compression level 2 or the default UASTC pack settings. Both include wrapped mips. Color uses sRGB and normals use linear values with mip renormalization. The [Three r187 loader](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/loaders/KTX2Loader.js) guides target selection. The probe explicitly requests opaque ETC1 blocks in ETC2 RGB or ASTC 4 × 4, then samples the full-resolution level in a WebGL2 shader without filtering, lighting or sRGB transformation.

PSNR compares those RGB bytes with the decoded JPEG, so higher is closer to today's texture. For normals the probe also maps each RGB triplet to a signed vector, normalizes both vectors and averages their angular difference over all 1,048,576 texels. Lower is closer. This measures the extra loss from re-encoding an existing asset. It cannot certify the appearance of an animated, shaded scene.

Both forced RGBA32 paths produced 11,184,808 bytes per pair, removing the GPU memory advantage. The test exercised those fallback buffers on the Mac. It did not test a browser missing both extensions or a physical Redmi Pad SE. The existing JPEG path requires neither extension nor a transcoder. Before reconsidering conversion, compare independent source maps, cold worker startup, texture orientation, repeat seams, distant mips and matched lighting on real devices. Test skin and armor separately.

## Reproduce locally

Use the project's existing dependencies and installed Chromium or Chrome. The [experiment](../../tools/basis-evaluation.mjs) verifies both encoder files against pinned SHA-256 values before starting the browser. Playwright fulfils every page request from memory. The encoder reads the two existing JPEGs through a canvas, with no asset uploads. It needs no server, accounts or realm access and writes no textures to disk.

```sh
(
  set -eu
  scratch=$(mktemp -d)
  trap 'rm -rf "$scratch"' EXIT
  upstream=https://raw.githubusercontent.com/BinomialLLC/basis_universal/323239a6a5ffa57d6570cfc403be99156e33a8b0
  for ext in js wasm; do
    curl -fsSL "$upstream/webgl/encoder/build/basis_encoder.$ext" -o "$scratch/basis_encoder.$ext"
  done
  node tools/basis-evaluation.mjs "$scratch"
)
```

[Forest Ground 04](https://polyhaven.com/a/forest_ground_04) is [CC0](https://polyhaven.com/license) and listed in [Velthrain's notices](../../THIRD_PARTY_NOTICES.md). The temporary [Binomial core encoder](https://github.com/BinomialLLC/basis_universal/tree/v1_60/webgl/encoder/build) and the [Basis transcoder bundled with Three r187](https://github.com/mrdoob/three.js/tree/r187/examples/jsm/libs/basis) use [Apache 2.0](https://github.com/BinomialLLC/basis_universal/blob/v1_60/LICENSE). Review [the encoder's bundled modules](https://github.com/BinomialLLC/basis_universal/tree/v1_60#license), including Zstd, and the applicable notices before redistribution. This experiment adds no shipped codec.
