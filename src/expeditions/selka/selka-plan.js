import { EIRN } from '../eirn/eirn-plan.js'
import { SELKA, VALLEY_RADIUS, selkaHeight } from './selka-terrain.js'

// Coordinates and water are identical in the simulation, renderer and route planner.
export { SELKA }
export const MILL = 4700,
  ROOT = 4900
export const selkaCenters = [SELKA, MILL, ROOT],
  selkaWidths = [VALLEY_RADIUS, 46, 46]
export const selkaZone = (x) =>
  x <= SELKA - selkaWidths[0] ? -1 : selkaCenters.findIndex((cx, i) => Math.abs(x - cx) < selkaWidths[i])
export const cutter = { x: EIRN + 29, z: 18, name: 'River cutter to Selka' }
export const reeds = [
  [0, 0, 164, 'Cutter to Gullwatch'],
  [0, 5, 138, 'Linn’s soundings'],
  [0, -15, 112, 'Tollhouse winch'],
  [0, -24, 42, 'The Drowned Mill'],
  [1, 0, 24, 'Return to Reedcross'],
  [1, 0, -29, 'Wheel altar'],
  [1, -6, -32, 'Inlet wheel'],
  [1, 6, -32, 'Drain wheel'],
  [0, 5, -111, 'Aqueduct lift'],
  [0, -8, -136, 'Yrsa’s chart'],
  [0, 25, -144, 'Root Vault'],
  [2, 0, 24, 'Return to Highweir'],
  [2, 0, -29, 'Cedar shrine'],
  [2, -6, -32, 'Shallow ford'],
  [2, 6, -32, 'Root gate'],
  [0, 0, 126, 'Lift to Highweir'],
  [0, 0, -124, 'Lift to Reedcross'],
].map(([zone, u, z, name], i) => ({ zone, x: selkaCenters[zone] + u, z, name, i }))
export function selkaRegion(p) {
  const zone = selkaZone(p.x)
  if (zone > 0) return reeds[zone === 1 ? 3 : 10].name
  return p.z > 82 ? 'Reedcross' : p.z < -84 ? 'Highweir' : p.z > 16 ? 'The Mill Reach' : 'The Upstream Wood'
}
export const SURGE_SECONDS = 120
export function waterPhase(time) {
  const s = time % SURGE_SECONDS
  return s < 75 ? 'low' : s < 90 ? 'rising' : 'flood'
}
export function waterLevel(time) {
  const s = time % SURGE_SECONDS
  const k = Math.max(0, Math.min(1, (s - 75) / 15, (120 - s) / 5))
  return 0.02 + 0.9 * k * k * (3 - 2 * k)
}
export const flooded = (p, time) => selkaZone(p.x) === 0 && selkaHeight(p.x, p.z) + 0.12 < waterLevel(time)
