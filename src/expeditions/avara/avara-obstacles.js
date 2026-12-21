import { AVARA, avaraCenters } from './avara-plan.js'
import { gorge, settlement } from './avara-terrain.js'
const { abs, sin, cos } = Math
export const sides = [-1, 1]
export function avaraWidth(zone, z) {
  if (zone) return z <= -20 ? 24 : z <= 11 ? 10 : 12
  const bank = 48 + 14 * settlement(z) + 2.5 * sin(z * 0.08) - 1.5 * cos(z * 0.19)
  return bank * (1 - gorge(z)) + 6.5 * gorge(z)
}
export function insideAvara(zone, x, z) {
  return (
    z >= (zone ? -64 : -700) && z <= (zone ? 27 : 700) && abs(x - avaraCenters[zone]) <= avaraWidth(zone, z)
  )
}

// The same footprints drive the map, buildings, lens sweep and combat.
// Kestrel's steep timber houses step up toward the upper towers. Tarnholt's
// workshops surround broad open courts for hanging and drying the sails.
export const avaraLots = [
  [-15, 666, 11, 12, 9],
  [18, 663, 13, 14, 12],
  [-13, 648, 11, 12, 12],
  [20, 643, 10, 12, 10],
  [-18, 630, 15, 13, 21],
  [17, 627, 12, 12, 22],
  [-29, 650, 14, 12, 10],
  [38, 640, 15, 15, 16],
  [-40, 626, 13, 17, 15],
  [37, 618, 12, 16, 11],
  [-25, 602, 11, 14, 9],
  [13, 605, 10, 10, 10],
  [-16, 587, 11, 9, 15],
  [18, 587, 11, 10, 12],
  [-42, 599, 13, 17, 25],
  [39, 591, 14, 14, 22],
  [-15, 270, 11, 10, 15],
  [18, 258, 13, 15, 13],
  [17, 234, 10, 10, 18],
  [-36, 245, 9, 10, 20],
  [-13, -247, 10, 13, 15],
  [14, -251, 11, 14, 17],
  [-18, -265, 13, 11, 10],
  [18, -270, 11, 13, 9],
  [-14, -283, 11, 12, 12],
  [27, -291, 13, 13, 13],
  [-22, -303, 13, 12, 25],
  [17, -307, 10, 12, 24],
  [-33, -257, 12, 15, 20],
  [37, -267, 14, 14, 13],
  [-40, -287, 12, 14, 13],
  [45, -297, 12, 15, 16],
  [-29, -330, 13, 16, 12],
  [15, -327, 12, 12, 10],
  [-16, -348, 11, 9, 9],
  [13, -346, 10, 11, 16],
  [-43, -348, 11, 12, 19],
  [33, -338, 16, 16, 13],
  [-17, -641, 12, 12, 16],
  [20, -637, 13, 10, 14],
  [-20, -674, 12, 15, 23],
  [38, -673, 10, 13, 20],
]
export const gates = [658, 625, 580, 284, -242, -305, -351, -624]
export const shelters = [461, -20, -480]
export const wrecks = [
  [20, 512],
  [-23, 410],
  [32, 151],
  [-18, 94],
  [-24, -152],
  [15, -193],
  [19, -401],
  [-26, -450],
  [24, -547],
  [-32, -572],
]
export const avaraObstacles = avaraLots.map(([x, z, w, d]) => ({
  x: x + AVARA,
  z,
  halfX: w / 2,
  halfZ: d / 2,
  r: 0.36,
}))
function post(zone, x, z, r) {
  avaraObstacles.push({ x: avaraCenters[zone] + x, z, r })
}
for (const [x, z] of wrecks) avaraObstacles.push({ x: AVARA + x, z, halfX: 3.6, halfZ: 10.1, r: 0.14 })
for (const [x, z] of [
  [7, 638],
  [-9, 600],
  [9, -290],
  [-10, -329],
  [4, -645],
])
  avaraObstacles.push({ x: AVARA + x, z: z - 2.28, halfX: 2.79, halfZ: 0.24, r: 0.17 })
for (const s of sides) {
  for (const z of gates) post(0, s * 6.8, z, 0.84)
  for (const z of shelters) for (const d of [-12, -6, 0, 6, 12]) post(0, s * 6, z + d, 0.36)
  for (const z of [44, -84]) post(0, s * 4.55, z, 0.59)
  for (const [x, z] of [
    [-22, 250],
    [20, -670],
  ])
    post(0, x + s * 5, z - 4, 0.92)
  for (const zone of [1, 2]) {
    for (const z of [-17, 12, 23]) post(zone, 8.85 * s, z, 0.78)
    for (let z = -23; z >= -63; z -= 8) post(zone, 21.5 * s, z, 1.27)
  }
}
