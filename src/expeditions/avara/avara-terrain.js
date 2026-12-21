import { AVARA, KEEL, avaraZone, BASILICA } from './avara-plan.js'

const { abs, sin, cos, min, max } = Math
export function ramp(x, a, b) {
  const t = max(0, min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Road profile in metres. The high southern ridge, the winch deck,
// the dry lake bed and the basilica have level foundations.
export function grade(z) {
  return (
    10 +
    13 * ramp(z, 457, 569) -
    6 * ramp(z, 311, 399) * ramp(-z, -480, -407) -
    11 * ramp(-z, 110, 211) +
    10 * ramp(-z, 513, 618)
  )
}
export const gorge = (z) => ramp(-z, -42, -20) * ramp(z, -82, -60)
export const settlement = (z) =>
  max(ramp(z, 572, 582), 1 - ramp(abs(z + 296), 59, 76), 1 - ramp(abs(z - 250), 32, 54), ramp(-z, 611, 623))
export const track = (z) => (1 - settlement(z)) * (1.14 * sin(z * 0.064) + 0.75 * sin(z * 0.131))

// Wind erosion on the wild slopes. No noise on the central cartway, its
// shelter or the four level stops. This is also the collision surface.
export function prairie(u, z) {
  const x = abs(u),
    y = grade(z)
  if (x <= 5.5) return y
  const side = ramp(x, 6, 33) * (1 - settlement(z)) * (1 - gorge(z))
  const folds = 1.77 * sin(0.113 * u + 0.082 * z) + 0.72 * sin(z * 0.2 - 0.21 * u)
  const furrows = 0.27 * cos(0.36 * u + 0.18 * z) * sin(0.114 * z - 0.41 * u)
  return y + side * (folds + furrows + 1.56 * cos(z * 0.038 - u * 0.053) + 1.37)
}
export const gaolY = (z) => 0.1 - 3.25 * max(0, 1 - abs(z + 1) / 12)
export function keelY(u, z) {
  return 0.1 + 0.18 * (1 - ramp(abs(u), KEEL - 0.5, KEEL)) * ramp(-z, 18, 22)
}
export function avaraHeight(x, z) {
  const zone = avaraZone(x)
  if (zone === 1) return gaolY(z)
  if (zone === 2) return keelY(x - BASILICA, z)
  return prairie(x - AVARA, z)
}
