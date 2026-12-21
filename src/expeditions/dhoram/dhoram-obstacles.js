import { DHORAM, dhoramCenters, stormSpans } from './dhoram-plan.js'
import { rise } from './dhoram-terrain.js'
const { abs, sin, cos, min } = Math

export const deckHalfWidth = 8.9
export const deckHalfLength = 18
export function dhoramWidth(zone, z) {
  if (zone > 0) return z <= -20 ? 24 : z <= 8 ? 17 : 12
  const gap = min(abs(z - stormSpans[0]), abs(z - stormSpans[1]), abs(z - stormSpans[2]))
  const escarpment = 42 + (sin(0.098 * z) + cos(0.23 * z)) * 2.45
  const terrace = 16 * rise(z, 218, 237) + 18 * rise(-z, 124, 159)
  return (
    deckHalfWidth + (escarpment + terrace - deckHalfWidth) * rise(gap, deckHalfLength, deckHalfLength + 21)
  )
}
export function insideDhoram(zone, x, z) {
  return (
    zone >= 0 &&
    zone < 3 &&
    z >= (zone ? -64 : -320) &&
    z <= (zone ? 27 : 320) &&
    abs(x - dhoramCenters[zone]) <= dhoramWidth(zone, z)
  )
}
// Centre X in local metres, centre Z, width, depth, height to cornice.
// Keep the upper postern and covered paths clear at combat width.
export const dhoramLots = [
  [-14, 302, 11, 12, 17],
  [14, 302, 11, 12, 17],
  [-31, 296, 14, 13, 9],
  [32, 299, 14, 14, 11],
  [-15, 281, 11, 11, 8],
  [18, 277, 12, 14, 11],
  [-31, 279, 12, 12, 8],
  [36, 279, 13, 15, 12],
  [-16, 261, 10, 9, 10],
  [14, 259, 10, 13, 9],
  [-33, 257, 12, 16, 13],
  [31, 257, 13, 16, 15],
  [-29, 237, 14, 12, 10],
  [14, 237, 9, 11, 11],
  [-10, 229, 9, 9, 8],
  [-23, 92, 17, 12, 18],
  [-16, -158, 11, 11, 11],
  [13, -156, 13, 14, 14],
  [-31, -169, 13, 15, 10],
  [31, -172, 13, 14, 11],
  [-13, -179, 11, 10, 9],
  [14, -190, 10, 10, 8],
  [-30, -189, 12, 12, 12],
  [32, -194, 13, 12, 12],
  [-16, -208, 10, 10, 14],
  [14, -208, 12, 10, 10],
  [-12, -278, 10, 12, 13],
  [24, -289, 18, 14, 21],
  [-29, -292, 13, 15, 13],
  [15, -304, 16, 14, 15],
  [-14, -306, 14, 11, 14],
]
export const dhoramObstacles = dhoramLots.map(([x, z, w, d]) => ({
  x: x + DHORAM,
  z,
  halfX: w / 2,
  halfZ: d / 2,
  r: 0.25,
}))

// Posts supporting the skyways are recessed into the outer rail.
// The broad centre and both sheltered shoulders remain continuous.
for (const z of stormSpans)
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      const x = s * 8.6,
        v = z + k * 17
      dhoramObstacles.push({ x: x + DHORAM, z: v, r: 0.98 })
    }

const post = (zone, x, z, r) => dhoramObstacles.push({ x: dhoramCenters[zone] + x, z, r })
export const portalArches = [-10, 13, 25]
export const cauldrons = [-58, -46, -34, -22]
export const cityArches = [290, -179]
export const lamps = [283, 251, -168, -194]
export const lifts = [264, -188]
for (const s of [-1, 1]) {
  for (const z of cityArches) post(0, s * 8.13, z, 1.12)
  for (const z of lamps) {
    post(0, s * 6.9, z, 0.16)
    post(0, s * 7.5, z + 1.12, 0.41)
  }
  for (const z of lifts) post(0, s * 3.81, z, 0.38)
  for (const [x, z] of [
    [5, 275],
    [-12, 242],
  ])
    post(0, x + s * 2.72, z, 0.36)
  for (const zone of [1, 2]) for (const z of portalArches) post(zone, s * 8.52, z, 0.98)
  post(1, s * 13.13, -55, 1.68)
  for (const z of cauldrons) post(2, s * 20.55, z, 3.21)
}
// Back of the Choir. The line of stops follows the arc of the organ.
export const pipeRow = (x) => -63 + 3 * (x / 21) ** 2
for (let x = -21; x <= 21; x++) post(1, x, pipeRow(x), 0.55)
