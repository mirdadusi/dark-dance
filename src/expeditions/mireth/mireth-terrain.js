import { MIRETH, NURSERY, beds, mirethZone } from './mireth-plan.js'
const { abs, min, max } = Math
export const ramp = (x, a, b) => {
  const t = min(1, max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// The living bough lifts the second market clear of the spore layer.
export const grade = (z) => 1.15 + 4.4 * (1 - ramp(abs(z + 190), 52, 98))

// Each canopy span gets its own arc between two flat landings. Heights
// come from this same curve at the gameplay position and the plank seams.
export const spans = [
  [545, 480],
  [480, 400],
  [400, 320],
  [265, 190],
  [190, 115],
  [115, 40],
  [40, -35],
  [-35, -110],
  [-250, -325],
  [-325, -400],
  [-400, -475],
  [-475, -550],
  [-550, -610],
]
export function crown(z) {
  for (const [south, north] of spans) {
    if (z > south || z < north) continue
    const span = (south - north) / 2 - 5,
      d = min(south - z, z - north) - 5
    return span * 0.28 * ramp(d, 0, span)
  }
  return 0
}
export function causeway(u, z) {
  return grade(z) + (u > 5 ? crown(z) * ramp(u, 5, 9) : 0)
}
export function orchardBed(u, z) {
  const { halfX, halfZ } = beds[0]
  const across = abs(abs(u) - abs(beds[0].u))
  return (
    0.1 + 0.165 * (1 - ramp(across, halfX - 0.5, halfX)) * (1 - ramp(abs(z - beds[0].z), halfZ - 0.65, halfZ))
  )
}
export function mirethHeight(x, z) {
  const zone = mirethZone(x)
  if (zone === 1) return 0.1
  if (zone === 2) return orchardBed(x - NURSERY, z)
  return causeway(x - MIRETH, z)
}
