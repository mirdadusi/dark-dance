import { SELKA, selkaCenters } from './selka-plan.js'
import { ramp } from './selka-terrain.js'

const { abs, sin, cos, min } = Math
export function selkaWidth(zone, z) {
  if (zone > 0) return z <= -20 ? 24 : z <= 8 ? 17 : 12
  const shelf = 28 * ramp(z, 74, 108) + 33 * (1 - ramp(z, -124, -78))
  return min(44 + 4 * sin(z * 0.107) + 2 * cos(z * 0.24) + shelf, 4 + 78 * (1 - ramp(z, 144, 161)))
}
export function insideSelka(zone, x, z) {
  if (zone < 0 || zone > 2) return false
  return (
    z >= (zone ? -64 : -175) && z <= (zone ? 27 : 170) && abs(x - selkaCenters[zone]) <= selkaWidth(zone, z)
  )
}

// Local x, z, width, depth and eaves. Movement, sightline fading and
// rendering use the very same plots including their foundation widths.
export const selkaLots = [
  [-12, 144, 10, 10, 7],
  [13, 145, 10, 9, 9],
  [-14, 133, 10, 8, 7],
  [16, 132, 11, 11, 7],
  [-14, 119, 11, 8, 9],
  [12, 114, 10, 11, 8],
  [-14, 103, 10, 9, 6],
  [24, 104, 10, 13, 9],
  [-29, 140, 11, 14, 7],
  [31, 141, 11, 11, 7],
  [-28, 120, 10, 12, 7],
  [32, 122, 11, 12, 5],
  [-24, 31, 16, 15, 12],
  [-15, -113, 11, 11, 11],
  [15, -113, 10, 10, 14],
  [-29, -111, 10, 12, 8],
  [32, -111, 13, 11, 10],
  [-18, -129, 12, 10, 9],
  [16, -134, 9, 11, 12],
  [-35, -130, 11, 12, 12],
  [32, -128, 12, 13, 11],
  [-13, -148, 12, 12, 11],
  [-31, -149, 13, 10, 14],
  [7, -151, 10, 12, 9],
  [25, -157, 17, 17, 15],
  [0, -169, 27, 12, 20],
  [-44, -165, 13, 14, 16],
  [47, -158, 14, 15, 11],
]
export const selkaObstacles = selkaLots.map(([u, z, w, d]) => ({
  x: u + SELKA,
  z,
  halfX: w / 2,
  halfZ: d / 2,
  r: 0.25,
}))

// A collidable cedar screen on each side lets the path stay clear of
// the central causeway and the two winches.
export const cedars = []
for (const side of [-1, 1]) {
  for (let i = 0; i < 18; i++) {
    const z = 86 - i * 10 + side * 2
    const x = side * (25 + sin(i * 4.44 + side) * 5.5)
    if (side < 0 && z > 16 && z < 55) continue
    cedars.push([x, z])
  }
  for (let i = 0; i < 7; i++) {
    cedars.push([side * (42 + 6 * sin(3 * i)), 95 + i * 7])
    cedars.push([side * (50 + Math.cos(i) * 4), -102 - i * 7])
  }
}
export const surveyPoles = [
  [-6, 73],
  [6, 64],
  [-6, 50],
  [6, 39],
  [-6, 28],
  [6, 13],
  [-6, 1],
  [6, -13],
  [-6, -35],
  [6, -46],
]
for (const [x, z] of [...cedars, ...surveyPoles])
  selkaObstacles.push({ x: SELKA + x, z, r: Math.abs(x) > 8 ? 0.54 : 0.22 })
for (const [z, r] of [
  [155.5, 7.8],
  [-54.78, 8.4],
]) {
  for (const sign of [-1, 1])
    for (const i of [1, 3, 5])
      selkaObstacles.push({ x: SELKA + sign * r * i, z, r: 0.19, halfX: i === 3 ? 2.36 : 0.73, halfZ: 2 })
}
for (const s of [-1, 1])
  selkaObstacles.push({ x: SELKA - 5.43, z: 26 + s * 1.94, halfX: 0.93, halfZ: 0.68, r: 0.17 })
selkaObstacles.push({ x: SELKA - 14.53, z: 31.43, halfX: 1.04, halfZ: 4.71, r: 0.13 })
