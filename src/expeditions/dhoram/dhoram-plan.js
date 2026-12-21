import { ORSAVA } from '../orsava/orsava-plan.js'

// All positions are in world metres. Keep station IDs stable across saves,
// packet actions and the map. North is negative Z.
export const DHORAM = 5200,
  CHOIR = 5500,
  CRUCIBLE = 5700
export const dhoramCenters = [DHORAM, CHOIR, CRUCIBLE],
  dhoramWidths = [112, 46, 46]
export const dhoramZone = (x) =>
  x <= DHORAM - dhoramWidths[0] ? -1 : dhoramCenters.findIndex((cx, i) => Math.abs(x - cx) < dhoramWidths[i])
export const cage = { x: ORSAVA + 11, z: -29, name: 'Freight cage to Dhoram' }
export const bells = [
  [0, 0, 302, 'Cage to Veyra'],
  [0, 5, 276, 'Sada’s prism'],
  [0, -12, 243, 'Cable release'],
  [0, -23, 103, 'The Hanging Choir'],
  [1, 0, 24, 'Return to Karstwatch'],
  [1, 0, -29, 'Suspended organ'],
  [1, -6, -32, 'Low bell'],
  [1, 6, -32, 'High bell'],
  [0, 11, -172, 'Rain cistern'],
  [0, -9, -203, 'Torven’s tuning frame'],
  [0, 24, -276, 'Black Crucible'],
  [2, 0, 24, 'Return to Garn Hold'],
  [2, 0, -29, 'Casting bed'],
  [2, -6, -32, 'Quench wheel'],
  [2, 6, -32, 'Steam vent'],
  [0, 0, 264, 'Lift to Garn Hold'],
  [0, 0, -188, 'Lift to Karstwatch'],
].map(([zone, u, z, name], i) => ({ zone, x: dhoramCenters[zone] + u, z, name, i }))

export function dhoramRegion(p) {
  const zone = dhoramZone(p.x)
  if (zone > 0) return bells[zone === 1 ? 3 : 10].name
  return p.z > 219 ? 'Karstwatch' : p.z < -145 ? 'Garn Hold' : p.z > 48 ? 'The Bell Shaft' : 'Chain Gorge'
}

// The server uses the same schedule as the swaying warning strips in the
// client. No per-bridge clocks to save, transmit or advance in empty rooms.
export const STORM_SECONDS = 96
export const stormSpans = [170, 0, -240]
export const flashTimes = [72, 80, 88]
export function stormAt(time) {
  const t = time % STORM_SECONDS
  const index = t < 72 || t >= 88 ? 0 : t < 80 ? 1 : 2
  const remaining = flashTimes[index] - t + (t >= 88 ? STORM_SECONDS : 0)
  return { index, z: stormSpans[index], remaining, warning: remaining <= 2 }
}
export const exposed = (p, index) => Math.abs(p.x - DHORAM) < 5 && Math.abs(p.z - stormSpans[index]) <= 15
