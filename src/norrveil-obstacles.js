import { NORTH, northCenters, beacons } from './norrveil-plan.js'

const { abs, sin, cos, min, max } = Math
function smooth(x) {
  const t = max(0, min(1, x))
  return t * t * (3 - 2 * t)
}

// Two inhabited shelves and a level, frozen sound. The south shelf tapers
// into the jetty and the north road climbs to the organist's gate.
export function fjordWidth(z) {
  const shore = 30 + 33 * smooth((abs(z) - 10) / 26)
  return min(shore + 3 * sin(z * 0.23) + 2 * cos(z * 0.38), 4 + 61 * smooth((79 - z) / 11))
}
export function fjordHeight(x, z) {
  const u = x - NORTH
  const drifts = smooth((abs(u) - 11) / 17) * smooth((34 - abs(z)) / 14)
  return (
    0.1 +
    1.6 * smooth((z - 16) / 16) +
    5.6 * smooth((-z - 12) / 22) +
    drifts * (0.63 + 0.31 * cos(0.39 * u + z * 0.17) + 0.4 * sin(0.57 * z))
  )
}

export function abbeyWidth(zone, z) {
  if (z <= -24) return 24
  if (zone === 2) return 8 + 1.45 * cos(z * 0.34)
  if (z <= -10) return 14
  if (z <= 7) return 10
  if (z <= 12) return 5
  return 11
}
export function insideNorth(zone, x, z) {
  return zone === 0
    ? z >= -86 && z <= 83 && abs(x - NORTH) <= fjordWidth(z)
    : z >= -65 && z <= 26 && abs(x - northCenters[zone]) <= abbeyWidth(zone, z)
}

// x,z,width,depth,wall height in metres. Building axes follow the plots,
// with stepped towers and separate front portals on the northern shelf.
export const northLots = [
  [-11, 66, 8, 9, 5],
  [12, 65, 10, 9, 7],
  [-16, 52, 10, 10, 7],
  [18, 51, 10, 12, 5],
  [-11, 38, 9, 9, 5],
  [11, 39, 9, 10, 7],
  [-31, 41, 12, 13, 6],
  [33, 39, 11, 10, 5],
  [-31, 61, 11, 11, 4],
  [34, 59, 12, 12, 7],
  [-47, 51, 10, 15, 7],
  [48, 48, 9, 16, 5],
  [-12, -40, 9, 10, 12],
  [12, -40, 9, 10, 11],
  [-28, -42, 10, 12, 7],
  [28, -42, 10, 12, 9],
  [-44, -44, 11, 13, 12],
  [46, -46, 13, 16, 11],
  [-45, -63, 10, 15, 8],
  [45, -66, 10, 16, 9],
  [-11, -62, 9, 13, 9],
  [11, -62, 9, 13, 7],
  [0, -78, 18, 14, 18],
  [-26, -71, 16, 16, 18],
  [26, -71, 16, 16, 14],
]
export const lamps = [
  [-5, 70],
  [5, 70],
  [-7, 55],
  [8, 56],
  [-5, 42],
  [5, 42],
  [-6, 30],
  [6, 30],
  [-7, -29],
  [7, -29],
  [-6, -45],
  [6, -45],
  [-20, -56],
  [20, -56],
  [-32, -56],
  [32, -56],
]
export const hummocks = [
  [-18, 23],
  [16, 21],
  [9, 9],
  [-14, -9],
  [-23, 0],
  [20, -5],
  [13, -16],
  [-16, -24],
]
export const firs = [
  [-7, 63],
  [6, 60],
  [-13, 45],
  [8, 48],
  [-4, 37],
  [16, 32],
  [-18, 34],
  [-7, -34],
  [5, -38],
  [-19, -41],
  [19, -37],
  [34, -48],
  [-34, -53],
  ...[-1, 1].flatMap((s) =>
    Array.from({ length: 16 }, (_, i) => [
      s * (21 + 9 * (i % 4)),
      (i < 8 ? -1 : 1) * (i % 8 < 4 ? 30 : 70) + sin(i * 4 + s) * 2,
    ]),
  ),
]
export const northObstacles = [
  ...beacons.slice(6, 9).map(({ x, z }) => ({ x, z: z - 2.25, halfX: 2.27, halfZ: 1.04, r: 0.2 })),
  ...northLots.map(([u, z, w, d]) => ({ x: u + NORTH, z, halfX: w / 2, halfZ: d / 2, r: 0.21 })),
  ...lamps.map(([x, z]) => ({ x: x + NORTH, z, r: 0.53 })),
  ...hummocks.map(([x, z]) => ({ x: x + NORTH, z, r: 1.55 })),
  ...firs.map(([x, z]) => ({ x: x + NORTH, z, r: 0.53 })),
]
