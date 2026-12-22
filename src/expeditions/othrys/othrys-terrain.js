import { OTHRYS, othrysZone } from './othrys-plan.js'
const { cos, sin, abs, min, max } = Math
export function ramp(x, a, b) {
  const t = max(0, min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// Give the two towns and both stairheads level foundations. Water-worn
// shoulders and the sunken western gallery ease back into the open ridge.
export function district(z) {
  return max(
    ramp(z, 588, 612),
    1 - ramp(abs(z + 305), 72, 96),
    1 - ramp(abs(z - 250), 34, 60),
    ramp(-z, 650, 680),
  )
}
export function ridge(z) {
  return 21 + 26 * ramp(z, 320, 594) - 18 * ramp(z, -207, 199) + 24 * ramp(-z, 390, 661)
}
export const track = (z) => (1 - district(z)) * (1.9 * sin(z * 0.057) + 1.15 * cos(z * 0.034))
export function chalk(x, z) {
  const town = district(z)
  const shoulder = ramp(abs(x - track(z)), 2.9, 10)
  const dip = ramp(-x, 5, 11)
  return (
    ridge(z) +
    (1 - town) *
      (0.95 * sin(0.066 * z) +
        0.61 * cos(0.1 * z) +
        0.33 * sin(0.139 * z) -
        1.9 * dip +
        shoulder *
          (0.23 * sin(0.46 * x + 0.3 * z) + 0.13 * cos(0.59 * z - 0.7 * x) + 0.12 * sin(0.8 * x + 0.29 * z)) *
          (1 - dip))
  )
}
export function othrysHeight(x, z) {
  return othrysZone(x) ? 0.1 : chalk(x - OTHRYS, z)
}
