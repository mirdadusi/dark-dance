import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three'

// A shared, deterministic surface field in rest space. R is the relief of
// each follicle, G the amount of pigment, B a sparse stubble mask and A
// the colour under the surface. Filtering the field before shading lets
// the dots and fine hairs disappear naturally at gameplay distances.
let field
export function dermis() {
  if (field) return field
  const n = 512
  const pixels = new Uint8ClampedArray(n * n * 4)
  pixels.fill(127)
  let seed = 8913231
  const next = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function stain(channel, x, y, rx, ry, tilt, d) {
    for (let i = Math.max(0, Math.floor(y - ry)); i <= Math.min(n - 1, y + ry); i++) {
      const cy = (i - y) / ry,
        mid = x + cy * tilt
      for (let j = Math.max(0, Math.floor(mid - rx)); j <= Math.min(n - 1, mid + rx); j++) {
        const s = ((j - mid) / rx) ** 2 + cy * cy
        if (s < 1) pixels[(i * n + j) * 4 + channel] += d * (1 - s) ** 2
      }
    }
  }
  for (let i = 0; i < 79000; i++) {
    const x = next() * n,
      y = next() * n,
      side = x >= n / 2 ? 1 : -1
    const radius = 0.56 + 1.65 * next() ** 3
    stain(0, x, y, 1.42 * radius, 1.72 * radius, 0.33 * side, 42)
    stain(0, x, y, radius, 1.06 * radius, 0.22 * side, -139)
    if (i < 3500) stain(1, x, y, 0.74 + radius, 0.66 + radius, 0.18 * side, 77 * next())
    if (i < 21000) stain(2, x, y, 0.99, 1.34 + 0.85 * next(), 0.72 * side, 108)
    if (i < 2500) {
      const w = 2 + next() ** 3 * 37
      stain(3, x, y, w, 0.84 * w, 0.13 * w * side, (next() - 0.5) * 89)
    }
  }
  field = new DataTexture(new Uint8Array(pixels.buffer), n, n)
  field.generateMipmaps = true
  field.magFilter = LinearFilter
  field.minFilter = LinearMipmapLinearFilter
  field.needsUpdate = true
  return field
}
