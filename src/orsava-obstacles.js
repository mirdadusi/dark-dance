import { ORSAVA, KILN, COURT, sunCenters } from './orsava-plan.js'

const { abs, max, min, sin, cos } = Math
const ease = (n) => {
  n = min(1, max(0, n))
  return n * n * (3 - 2 * n)
}

// The ship touches the narrow tip of the quay. Veyra sits on the far
// escarpment. Keep the centre of each plateau level for its buildings.
export function desertWidth(z) {
  const waist = 33 + 22 * ease((abs(z) - 6) / 28)
  return min(waist + sin(z * 0.27) * 2.2, 8 + 47 * ease((74 - z) / 12))
}
export function desertHeight(x, z) {
  const u = x - ORSAVA
  const road = ease((abs(u) - 2.5) / 9)
  const dunes = 0.51 * sin(u * 0.22 + z * 0.16) + 0.32 * cos(z * 0.38 + u * 0.12)
  return (
    0.1 +
    1.6 * ease((30 - z) / 12) +
    4.1 * ease((-z - 9) / 20) +
    road * ease((25 - abs(z)) / 9) * (dunes + max(0, abs(u) - 16) * 0.14)
  )
}

// Each opening is narrower than the gallery on either side. Gate pylons
// and arches stand outside these limits to keep spell and walking lanes clear.
export function hallWidth(zone, z) {
  if (z <= -15) return 24
  if (z <= -9 || (z >= 7 && z <= 13)) return zone === 1 ? 5 : 6
  return z < 7 ? 17 : 12
}
export function insideSun(zone, x, z) {
  return zone === 0
    ? z >= -79 && z <= 79 && abs(x - ORSAVA) <= desertWidth(z)
    : z >= -65 && z <= 26 && abs(x - sunCenters[zone]) <= hallWidth(zone, z)
}

// [local x, z, width, depth, storeys, street-facing quarter turns]
export const market = [
  [-12, 62, 9, 8, 2, 1],
  [12, 62, 9, 8, 1, -1],
  [-19, 51, 8, 10, 2, 1],
  [18, 50, 9, 11, 3, -1],
  [-12, 39, 10, 11, 2, 1],
  [12, 38, 9, 10, 2, -1],
  [-28, 38, 10, 11, 1, 0],
  [29, 39, 11, 10, 2, 0],
  [-31, 57, 10, 9, 3, 0],
  [32, 57, 9, 10, 2, 0],
  [-43, 48, 9, 16, 2, 1],
  [44, 49, 10, 17, 1, -1],
]
export const terraces = [
  [-13, -39, 10, 9, 2, 1],
  [13, -39, 10, 9, 3, -1],
  [-24, -45, 10, 9, 2, -2],
  [24, -45, 10, 9, 2, -2],
  [-38, -41, 9, 13, 3, 1],
  [38, -41, 10, 11, 2, -1],
  [-37, -60, 10, 12, 2, 1],
  [37, -60, 10, 12, 3, -1],
  [-24, -66, 14, 10, 4, 0],
  [24, -66, 14, 10, 4, 0],
  [-10, -63, 8, 12, 2, -1],
  [10, -63, 8, 12, 2, 1],
  [0, -74, 16, 8, 4, 0],
]
export const stalls = [
  [-9, 55],
  [8, 53],
  [-9, 47],
  [9, 45],
  [-23, 50],
  [24, 50],
]
export const obelisks = [
  [-7, 29],
  [7, 29],
  [-7, -30],
  [7, -30],
  [-6, 66],
  [6, 66],
]
export const shards = [
  [-16, 16],
  [14, 22],
  [-7, 7],
  [18, -4],
  [-21, -4],
  [-14, -18],
  [11, -16],
]
const lot = ([u, z, w, d]) => ({ x: ORSAVA + u, z, halfX: w / 2 - 0.18, halfZ: d / 2 - 0.18, r: 0.28 })
export const sunObstacles = [
  ...market.map(lot),
  ...terraces.map(lot),
  ...stalls.map(([x, z]) => lot([x, z, 2, 4])),
  ...obelisks.map(([x, z]) => ({ x: ORSAVA + x, z, r: 1.91 })),
  ...shards.map(([x, z]) => ({ x: ORSAVA + x, z, r: 1.48 })),
  ...[-1, 1].flatMap((s) => [
    { x: ORSAVA + s * 12, z: -46, r: 2.2 },
    ...Array.from({ length: 10 }, (_, i) => ({
      x: ORSAVA + s * (25 + 3.6 * i),
      z: 30 + (i % 3) * 3,
      r: 2.35,
    })),
    ...Array.from({ length: 10 }, (_, i) => ({ x: ORSAVA + s * (25 + 3.6 * i), z: -74, r: 2.94 })),
    ...Array.from({ length: 7 }, (_, i) => ({ x: ORSAVA + s * 28, z: -24 + 8 * i, r: 0.6 })),
  ]),
  ...[KILN, COURT].flatMap((origin, i) =>
    [10, -12].flatMap((z) =>
      [-1, 1].map((s) => ({
        x: origin + (15 + i / 2) * s,
        z,
        halfX: 9.75 - i / 2,
        halfZ: 2.73,
        r: 0.24,
      })),
    ),
  ),
]

// A ribbon of shade across the terraces. Sample this same centreline for
// the silken caravan shade above it, the chart and the sand below.
export function shadowRoute(z, time) {
  return 3.4 * sin(0.13 * z + 0.18 * time) * cos(0.06 * z)
}
