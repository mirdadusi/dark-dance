import { MIRETH, mirethCenters } from './mireth-plan.js'
import { spans } from './mireth-terrain.js'
const { abs } = Math
export const sides = [-1, 1]
export const crosslinks = [...new Set(spans.flat())]
export const cityPiers = [
  [545, 680, 27],
  [265, 320, 19],
  [-250, -110, 27],
  [-680, -610, 19],
]
export function mirethWidth(zone, z) {
  if (zone) return z <= -20 ? 24 : z <= 11 ? 10 : 12
  for (const [start, end, half] of cityPiers) if (z >= start && z <= end) return half
  return 14.35
}
export const cityCuts = [
  [-7.19, 654, 2.4, 11],
  [7.58, 659, 2.62, 13],
  [-8.73, 616, 3.8, 12],
  [8.52, 634, 3.16, 7.3],
  [7.71, 596, 2.84, 8],
  [-8.37, 590, 2.91, 7],
  [7.5, 571, 2.68, 6],
  [-7.02, 557, 2.07, 8.2],
  [-7.23, -125, 2.54, 10],
  [7.82, -149, 2.98, 7],
  [-7.28, -189, 2.31, 7.14],
  [8.6, -194, 3.66, 8],
  [7.12, -230, 2.33, 9],
  [-6.3, -230, 1.51, 8],
]
export function insideMireth(zone, x, z) {
  const u = abs(x - mirethCenters[zone])
  if (z < (zone ? -64 : -680) || z > (zone ? 27 : 680) || u > mirethWidth(zone, z)) return false
  // Both side paths join the middle road on every landing. Water between
  // them shows the submerged streets and stays impassable even in fog.
  if (zone || u <= 4.65) return true
  if (mirethWidth(0, z) > 15)
    return !cityCuts.some(([X, Z, w, d]) => abs(x - MIRETH - X) < w + 0.12 && abs(z - Z) < d + 0.12)
  if (u >= 9.65) return true
  return crosslinks.some((at) => abs(z - at) <= 3.55)
}

// Ground footprints. The street side of each tower faces the centre.
export const mirethLots = [
  [-14, 665, 10, 12, 10],
  [16, 666, 12, 11, 15],
  [-19, 642, 10, 13, 16],
  [22, 642, 8, 14, 9],
  [-21, 620, 12, 14, 13],
  [20, 622, 10, 11, 17],
  [-15, 603, 12, 10, 18],
  [17, 599, 11, 14, 12],
  [-22, 580, 8, 16, 16],
  [19, 578, 11, 14, 20],
  [-16, 558, 14, 11, 9],
  [17, 556, 10, 12, 11],
  [10, 307, 10, 11, 10],
  [-13, 277, 8, 10, 9],
  [-16, -126, 11, 13, 16],
  [16, -128, 12, 12, 15],
  [-21, -148, 10, 13, 12],
  [18, -152, 10, 14, 20],
  [-17, -169, 13, 11, 23],
  [21, -173, 9, 10, 15],
  [-16, -189, 11, 14, 14],
  [19, -188, 9, 10, 19],
  [-19, -205, 11, 11, 17],
  [23, -205, 7, 13, 17],
  [-16, -238, 14, 13, 18],
  [15, -233, 14, 14, 11],
  [-13, -638, 9, 14, 15],
  [10, -620, 10, 12, 11],
  [-11, -666, 11, 10, 15],
]
export const mirethObstacles = mirethLots.map(([u, z, w, d]) => ({
  x: MIRETH + u,
  z,
  halfX: w / 2,
  halfZ: d / 2,
  r: 0.3,
}))
function post(zone, x, z, r) {
  mirethObstacles.push({ x: mirethCenters[zone] + x, z, r })
}
export const arches = [632, 591, 561, 287, -134, -164, -213, -242, -639]
export const greatTrees = [
  [-8, 633],
  [9, 610],
  [-8, 573],
  [7, 275],
  [-8, -141],
  [10, -163],
  [-8, -200],
  [-13, -224],
  [10, -216],
  [-9, -622],
]
for (const [x, z] of greatTrees) post(0, x, z, 1.52)
for (const [x, z] of [
  [6, 620],
  [-12, 580],
  [12, 640],
  [6, -178],
  [12, -205],
])
  post(0, x, z - 2.28, 0.6)
for (const s of sides) {
  for (const z of arches) post(0, s * 5.45, z, 0.58)
  for (const [x, z] of [
    [-12, 300],
    [12, -650],
  ])
    post(0, x + s * 4.15, z - 4, 0.73)
  for (const zone of [1, 2]) {
    for (const z of [22, 13, 3, -8, -17]) post(zone, 8.85 * s, z, 0.89)
    for (let z = -24; z >= -62; z -= 9) post(zone, 21.5 * s, z, 1.4)
  }
}
