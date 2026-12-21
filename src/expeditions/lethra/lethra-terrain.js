import { LETHRA, lethraZone } from './lethra-plan.js'
const { abs, sin, cos, max, min } = Math
export function ramp(x, lo, hi) {
  const t = min(1, max(0, (x - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}
// Two level causeways join two raised cities and the natural central ridge.
// A lakeside path beneath the white ridge rejoins the same foundations.
export function grade(z) {
  return (
    1.65 +
    7 * ramp(-z, -634, -611) -
    4.5 * ramp(-z, -568, -520) +
    6 * ramp(-z, -425, -362) -
    6 * ramp(-z, 344, 414) +
    12 * ramp(-z, 539, 619)
  )
}
export function ridge(u, z) {
  const mountain = ramp(z, -221, -126) * ramp(-z, -219, -99)
  const edge = ramp(abs(u), 9, 34)
  const peak = 6.7 + 2.5 * sin(z * 0.039) + 1.4 * cos(z * 0.105)
  const rough = sin(0.4 * u + 0.35 * z) * 0.17 + cos(0.123 * u - 0.137 * z) * 1.32
  return grade(z) + mountain * ((1 - edge) * peak + edge * (rough - 6.2))
}

// The gallery descends and climbs around the opening. Use a linear slope
// for the physics surface so following a stair never jolts the camera.
export const stairY = (z) => 0.1 - 4.2 * max(0, 1 - abs(z) / 14)
export function lethraHeight(x, z) {
  const zone = lethraZone(x)
  return zone === 0 ? ridge(x - LETHRA, z) : zone === 1 ? stairY(z) : 0.1
}
