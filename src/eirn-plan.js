// North is negative Z. Eirn has a separate world-space band so shots,
// navigation and distant players can use the normal room isolation rules.
export const EIRN = 2600
export const EIRN_RADIUS = 70
export const onEirn = (x) => Math.abs(x - EIRN) < EIRN_RADIUS
export const ports = [
  [0, 59, 'Ferry to the Fen'],
  [0, 48, 'Ferryman Linn'],
  [-25, 31, 'The Wedding Skiff'],
  [21, 18, 'Keeper Maera'],
  [-21, 6, 'West capstan'],
  [1, -6, 'Keel capstan'],
  [23, -12, 'East capstan'],
  [0, -25, 'The Lost Flagship'],
  [0, -47, 'The Bridal Altar'],
  [-12, -60, 'West bell'],
  [0, -75, 'North bell'],
  [12, -60, 'East bell'],
].map(([x, z, name], i) => ({ x: EIRN + x, z, name, i }))
export const TIDE_SECONDS = 144
export const tideLevel = (time) => 0.08 - 0.5 * Math.cos((time * 2 * Math.PI) / TIDE_SECONDS)
export const risingTide = (time) => time % TIDE_SECONDS < TIDE_SECONDS / 2
export const laneAt = (x) => (x < EIRN - 5.5 ? 0 : x > EIRN + 5.5 ? 2 : 1)
export const inNave = (p) => Math.abs(p.x - EIRN) <= 16.5 && p.z <= -44 && p.z >= -81
const smooth = (v) => {
  const x = Math.max(0, Math.min(1, v))
  return x * x * (3 - 2 * x)
}
export function shoreWidth(z) {
  const coast = 32 + 10 * smooth((z + 15) / 44) + 2.4 * Math.sin(z * 0.22) + 1.7 * Math.sin(z * 0.6)
  return 16.5 + (coast - 16.5) * smooth((z + 44) / 17) - 28 * smooth((z - 48) / 19)
}
export function shoreHeight(x, z) {
  const u = x - EIRN
  // The cathedral rests on a raised stone quay. Preserve a level nave
  // all the way to the edges of the three flood lanes.
  const quay = 3 * smooth((-z - 37) / 6)
  const edge = Math.min(shoreWidth(z) - Math.abs(u) + quay, 64 - z, z + 82 + quay)
  // An inlet curves around the wedding wreck to the lighthouse headland.
  // The mud covers boots at high tide and can be crossed at any hour.
  const bay = smooth((-u - 14 + 1.6 * Math.cos(0.35 * z)) / 13) * smooth((12 - Math.abs(z - 29)) / 8)

  const rise = Math.max(
    smooth((Math.abs(z + 12) - 18) / 12),
    smooth((8 - Math.abs(u)) / 5),
    smooth((12 - Math.hypot(u - 21, z - 18)) / 5),
    smooth((-z - 22) / 14),
  )
  const ripple = (0.13 * Math.sin(u * 0.47 + z * 0.21) + 0.085 * Math.cos(z * 0.59 - u * 0.27)) * (1 - rise)
  return 0.06 + 0.97 * rise + ripple - 1.45 * smooth((3 - edge) / 6) - bay * 1.25 * smooth(edge / 4)
}
export function inShallows(p, time) {
  return onEirn(p.x) && shoreHeight(p.x, p.z) + 0.12 < tideLevel(time)
}
export const coastName = (p) =>
  p.z < -40
    ? 'Salt Cathedral'
    : p.z < 10
    ? 'Orchard of Masts'
    : p.z < 30 && p.x > EIRN + 9
    ? 'Gullwatch'
    : 'Widow’s Sound'
