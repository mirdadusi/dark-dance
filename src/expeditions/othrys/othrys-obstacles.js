import { OTHRYS, othrysCenters, stations } from './othrys-plan.js'
export const sides = [-1, 1]
export const markets = [
  [610, 750, 28],
  [-376, -235, 28],
  [216, 284, 21],
  [-750, -681, 21],
]
export function othrysWidth(zone, z) {
  if (zone) return z <= -20 ? 24 : z <= 11 ? 10 : 12
  for (const [a, b, w] of markets) if (z >= a && z <= b) return w
  return 16
}
export function insideOthrys(zone, x, z) {
  return (
    z >= (zone ? -64 : -750) &&
    z <= (zone ? 27 : 750) &&
    Math.abs(x - othrysCenters[zone]) <= othrysWidth(zone, z)
  )
}
// Centre, full width and depth, cornice height. Maintain the gallery line
// through the western markets for passengers travelling past a stop.
export const othrysLots = [
  [-21, 733, 13, 16, 13],
  [17, 733, 13, 12, 16],
  [-22, 713, 12, 13, 9],
  [15, 714, 10, 14, 12],
  [-20, 693, 12, 16, 16],
  [19, 691, 15, 19, 19],
  [-21, 674, 13, 15, 10],
  [14, 671, 10, 12, 10],
  [-21, 652, 12, 14, 13],
  [19, 653, 13, 17, 14],
  [-22, 632, 13, 17, 18],
  [15, 631, 11, 16, 12],
  [-18, 261, 8, 13, 17],
  [16, 261, 9, 13, 12],
  [16, 238, 9, 13, 18],
  [-18, 236, 8, 11, 10],
  [-21, -250, 12, 13, 11],
  [17, -251, 14, 16, 10],
  [-22, -270, 13, 17, 18],
  [14, -271, 10, 14, 16],
  [-20, -292, 12, 12, 11],
  [19, -292, 16, 16, 18],
  [-22, -310, 13, 16, 15],
  [15, -312, 11, 14, 11],
  [-23, -332, 14, 17, 21],
  [16, -332, 13, 19, 22],
  [-21, -354, 13, 17, 14],
  [18, -355, 14, 16, 13],
  [-18, -695, 8, 16, 13],
  [16, -695, 10, 16, 16],
  [-18, -719, 8, 16, 18],
  [17, -739, 9, 13, 16],
]
export const othrysObstacles = othrysLots.map(([u, z, w, d]) => ({
  x: OTHRYS + u,
  z,
  halfX: w / 2,
  halfZ: d / 2,
  r: 0.19,
}))
for (const z of [720, 660, -280])
  othrysObstacles.push({ x: OTHRYS + (z === 720 ? -7.9 : 7.53), z, halfX: 1.59, halfZ: 4.55, r: 0.12 })
for (const i of [3, 10]) {
  const { x, z } = stations[i]
  othrysObstacles.push({ x, z: z - 5.11, halfX: 2.4, halfZ: 0.44, r: 0.08 })
}
function post(zone, x, z, r) {
  othrysObstacles.push({ x: othrysCenters[zone] + x, z, r })
}
export const gates = [709, 643, 616, 273, -241, -288, -362, -685]
export const galleries = [
  [284, 610],
  [-235, 216],
  [-681, -376],
].map(([from, to]) => {
  const count = Math.ceil((to - from) / 12)
  return Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count)
})
for (const span of galleries) for (const z of span) for (const x of [-15.5, -8.5]) post(0, x, z, 0.5)
for (const i of [1, 2, 8, 9]) {
  const { x, z } = stations[i]
  post(0, x - OTHRYS, z - 2.6, 0.79)
}
for (const s of sides) {
  for (const z of gates) post(0, s * 7.7, z, 0.98)
  for (const i of [3, 10]) {
    const { x, z } = stations[i]
    post(0, x - OTHRYS + s * 2.45, z - 4.5, 0.76)
  }
  for (const zone of [1, 2]) {
    for (const z of [22, 13, 4, -5, -14]) post(zone, 8.86 * s, z, 0.98)
    for (const z of [-24, -33, -42, -51, -60]) post(zone, 22.3 * s, z, 1.05)
  }
}
