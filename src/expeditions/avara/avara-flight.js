import { AVARA, lines, RIDE_SECONDS, rideProgress } from './avara-plan.js'

// Advance from the signed voyage clock instead of integrating velocity.
// The road below the flight stays walkable, including at a reconnect.
function flightZ(north, t) {
  const from = lines[north ? 18 : 19],
    to = lines[north ? 19 : 18]
  return from.z + (to.z - from.z) * t
}
export function boardKite(p, i, events) {
  p.gust = i === 18 ? RIDE_SECONDS : -RIDE_SECONDS
  p.echo = null
  p.weaveUntil = 0
  p.safe = RIDE_SECONDS + 1
  p.yaw = i === 18 ? Math.PI : 0
  p.x = AVARA
  p.z = lines[i].z
  events.push({ type: 'toll', id: p.id, x: p.x, z: p.z })
}
export function advanceFlight(p, dt, events) {
  const remaining = Math.abs(p.gust) - dt
  const north = p.gust > 0
  p.gust = remaining > 1e-8 ? (north ? remaining : -remaining) : 0
  p.z = flightZ(north, p.gust ? rideProgress(p) : 1)
  if (!p.gust) events.push({ type: 'toll', id: p.id, x: p.x, z: p.z })
}
export function validFlight(p) {
  return (
    p.gust == null ||
    p.gust === 0 ||
    (Number.isFinite(p.gust) &&
      Math.abs(p.gust) <= RIDE_SECONDS &&
      p.hp > 0 &&
      p.x === AVARA &&
      Math.abs(p.z - flightZ(p.gust > 0, rideProgress(p))) < 1e-5)
  )
}
