import { LETHRA, lethraCenters } from './lethra-plan.js'
import { ramp } from './lethra-terrain.js'
const { abs, sin, cos, min, max, PI } = Math
export const bridgeCenters = [476, -474]
export const stairGap = (z) => 2.55 * max(0, 1 - (z / 12) ** 2)
export function lethraWidth(zone, z) {
  if (zone > 0) return z <= -20 ? 24 : z <= 14 ? 14 : 11
  const lake = min(abs(z - bridgeCenters[0]), abs(z - bridgeCenters[1]))
  const terrace =
    45 + 5.2 * sin(z * 0.085) + 3.1 * cos(z * 0.235) + 19 * (ramp(z, 556, 576) + ramp(-z, 209, 240))
  const port = 5.5 + 64 * ramp(-z, -676, -648)
  return min(port, 8.5 + (terrace - 8.5) * ramp(lake, 41, 79))
}
export function insideLethra(zone, x, z) {
  const u = abs(x - lethraCenters[zone])
  return (
    z >= (zone ? -64 : -700) &&
    z <= (zone ? 27 : 700) &&
    u <= lethraWidth(zone, z) &&
    (zone !== 1 || u >= stairGap(z))
  )
}

// x,z,width,depth,wall height. Keep the two signal gates and the
// unobstructed brass meridian on the promenade between these plots.
export const lethraLots = [
  [-13, 651, 10, 9, 10],
  [17, 650, 9, 9, 8],
  [-29, 649, 11, 12, 16],
  [-13, 640, 8, 9, 7],
  [25, 639, 14, 9, 13],
  [-21, 600, 13, 16, 24],
  [15, 601, 12, 12, 16],
  [-14, 584, 11, 11, 11],
  [15, 582, 13, 13, 10],
  [-36, 603, 10, 13, 15],
  [33, 604, 13, 14, 18],
  [-33, 581, 15, 12, 11],
  [35, 583, 13, 11, 8],
  [-49, 591, 10, 9, 12],
  [48, 596, 10, 8, 21],
  [-22, 268, 16, 16, 27],
  [21, 273, 11, 12, 16],
  [-19, 290, 13, 10, 10],
  [21, 291, 10, 11, 13],
  [-14, -245, 10, 10, 19],
  [15, -245, 11, 9, 14],
  [-15, -264, 11, 11, 10],
  [16, -263, 12, 12, 12],
  [-19, -280, 12, 11, 15],
  [24, -279, 13, 13, 13],
  [-18, -295, 10, 10, 10],
  [14, -296, 10, 11, 8],
  [-27, -320, 14, 15, 21],
  [14, -316, 12, 11, 19],
  [-13, -334, 12, 11, 13],
  [15, -332, 10, 10, 10],
  [-38, -273, 13, 14, 14],
  [37, -261, 11, 9, 10],
  [-40, -299, 18, 16, 17],
  [36, -300, 15, 13, 22],
  [-14, -652, 10, 12, 12],
  [18, -653, 13, 11, 9],
  [-21, -680, 11, 12, 18],
  [20, -682, 18, 16, 26],
]
export const lethraObstacles = lethraLots.map(([x, z, w, d]) => ({
  x: x + LETHRA,
  z,
  halfX: w / 2,
  halfZ: d / 2,
  r: 0.27,
}))
export const sides = [-1, 1]
export const arches = [633, 573, 353, 228, -232, -308, -341, -623, -692]
export const sentinels = [646, 620, 592, 566, 308, 252, -256, -288, -327, -637, -662]
export const pools = [-169, -81, 1, 77, 165]
const post = (zone, u, z, r) => lethraObstacles.push({ x: lethraCenters[zone] + u, z, r })
for (const s of sides) {
  for (let n = 0; n < 3; n++)
    lethraObstacles.push({ x: LETHRA + s * 29, z: -249 - n * 8, halfX: 2.5, halfZ: 3.1, r: 0.12 })
  for (const [x, z] of [
    [-22, 280],
    [20, -670],
  ]) {
    post(0, x + s * 4.32, z - 4, 0.78)
    post(0, x + s * 3.1, z - 2.95, 0.7)
  }
  lethraObstacles.push({ x: LETHRA + s * 5.45, z: 622.5, halfX: 0.41, halfZ: 11.5, r: 0.13 })
  for (const z of arches) post(0, s * 7.7, z, 0.96)
  for (const z of sentinels) post(0, s * 6.1, z, 0.35)
  for (const z of bridgeCenters) {
    for (let q = -40; q <= 40; q += 10) post(0, s * 8, z + q, q % 40 ? 0.29 : 1)
  }
  for (const z of pools) post(0, s * 19, z + 4 * s, 2.1)
  post(0, s * 12, -382, 1.8)
  post(0, s * 4.05, 625, 0.48)
  post(0, s * 4.05, -302, 0.48)
  for (const zone of [1, 2]) {
    for (const z of [-15, 15]) post(zone, s * 9, z, 1.3)
    for (let i = 0; i < 7; i++) {
      const a = ((i + 0.5) * PI) / 7
      post(zone, s * 22.2 * sin(a), -42 + 22.2 * cos(a), 1.25)
    }
  }
}
post(0, 21, 31, 5.25)
post(0, -29, -102, 3.8)
