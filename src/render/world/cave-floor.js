import { CAVES } from '../../world/caverns.js'

// A longitudinal section of the two caves. The server, map and mesh all
// sample the same outline. Coordinates other than registration are local.
const sections = [
  [-36, 4],
  [-33, 9.5],
  [-28, 12],
  [-23, 12.6],
  [-19, 10.1],
  [-15, 11.6],
  [-12, 12.8],
  [-9, 18],
  [-5, 21],
  [0, 17],
  [4, 10.5],
  [9, 9.1],
  [13, 10.5],
  [18, 8.3],
  [21, 4.7],
]
export function caveWidth(i, z) {
  if (z < -36 || z > 21) return 0
  let j = 1
  while (sections[j][0] < z) j++
  const [a, u] = sections[j - 1],
    [b, v] = sections[j]
  const f = (z - a) / (b - a)
  return u + (v - u) * f + 0.38 * Math.sin(z * 1.4 + i * 2) + 0.62 * Math.cos(z * 0.81 - i * 1.7)
}
export function insideCave(i, x, z) {
  return z >= -36 && z <= 21 && Math.abs(x) <= caveWidth(i, z)
}
const formations = [0, 1].map((i) => {
  const out = []
  for (const s of [-1, 1]) {
    for (const [x, z, r] of [
      [6.2, 12, 1.08],
      [4.4, 6.8, 0.94],
      [9.2, 0.3, 1.22],
      [9.2, -10.7, 1.18],
      [4.7, -18.5, 1.01],
      [9.6, -25, 0.9],
      [5, -31.2, 1.21],
    ]) {
      out.push({ x: s * x, z: z + Math.sin(z * 1.1 + i) * s * 0.53, r })
    }
  }
  return out
})
export const caveRocks = (i) => formations[i]

export function registerCaveRocks(add) {
  CAVES.forEach((cave, i) => {
    for (const { x, z, r } of caveRocks(i)) add({ x: cave.cx + x, z, r })
  })
}
