import { DHORAM, dhoramWidths } from './dhoram-plan.js'
const { abs, sin, cos, min, max } = Math
export function rise(x, lo, hi) {
  const t = min(1, max(0, (x - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}
// Short ramps join four plateaux. All three spans and every city
// foundation are level. The eastern towpath never drops onto the slag.
export function grade(z) {
  return 10 - 5 * rise(z, 191, 222) + 7 * rise(-z, 29, 116) - 4 * rise(z, 32, 82)
}
export function ridge(u, z) {
  const verge = rise(abs(u), 9, 31)
  const scree = rise(z, 28, 45) * (1 - rise(z, 67, 86)) + rise(-z, 29, 57) * (1 - rise(-z, 118, 144))
  return grade(z) + verge * scree * (2.3 + 1.57 * sin(u * 0.18 + z * 0.035) + 0.74 * cos(u * 0.45 - z * 0.29))
}
export function dhoramHeight(x, z) {
  return abs(x - DHORAM) < dhoramWidths[0] ? ridge(x - DHORAM, z) : 0.1
}
