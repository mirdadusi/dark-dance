import { FALLS } from '../../world/caverns.js'

export const basins = FALLS.map(({ x, z, color }) => ({ x: x - 6, z: z - 13, color }))

const { abs, sin, cos, sqrt } = Math
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))

// A shallow plunge pool, tapering into the crooked river downstream. Leave
// a flat, dry strand along the right so the mage and elder can meet there.
export function riverbed(x, z, y, rough, riverX) {
  if (x < 3 || x > 42 || abs(z) < 80) return y
  for (const p of basins) {
    const u = x - p.x,
      v = z - p.z
    if (v < -6 || v > 21 || abs(u) > 16) continue
    const weight = smooth((v + 6) / 4) * smooth((21 - v) / 5) * smooth((16 - abs(u)) / 5)
    const w = smooth((v - 5) / 10)
    const r = u - (riverX - p.x) * w
    const delta = 0.41 * sin(v * 1.14) + 0.29 * sin(2.4 * v + 0.5 * u)
    const breadth = 5.75 - 3.1 * w + 0.74 * sin(0.6 * v - 0.7)
    const width = r > 0 ? breadth : breadth + 1.23
    const dist = abs(r) + delta
    let h = 0.24 + 0.075 * cos(0.75 * u - 0.36 * v) + rough
    const wet = 1 - smooth((dist - width + 1.4) / 2.8)
    h += (-0.97 + rough - h) * wet
    const dx = u - 6,
      dz = v - 13
    const edge = smooth((sqrt(dx * dx + dz * dz) - 2.5) / 1.6)
    const beach = smooth((sqrt((u - 8) ** 2 + (v - 2) ** 2) - 2.12) / 1.52)
    h = 0.23 + edge * beach * (h - 0.23)
    return y + weight * (h - y)
  }
  return y
}

// Filter the finished samples, preserving the sector's random sequence.
export function unobstructed({ x, z, r = 0 }) {
  if (x < 2 || x > 44 || abs(z) < 80) return true
  return !basins.some((p) => x > p.x - 8 - r && x < p.x + 14 + r && z > p.z - 9 - r && z < p.z + 26 + r)
}

// The same pavement mask controls plant cover and the path blend.
export function caveTrail(x, z) {
  if (x < 18 || x > 37 || abs(z) < 80) return Infinity
  for (const p of basins) {
    const dz = z - p.z,
      dx = x - p.x
    if (dz < 0 || dz > 18) continue
    return Math.min(
      Math.hypot(dx - 6, dz - 13) - 1.9,
      Math.hypot(dx - 8, dz - 2) - 0.82,
      Math.hypot(dx - 7.86 + 0.069 * dz - 0.35 * sin(0.54 * dz), Math.max(0, dz - 13)) - 0.36,
    )
  }
  return Infinity
}
