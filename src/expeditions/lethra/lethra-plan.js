import { NORTH } from '../norrveil/norrveil-plan.js'

// World metres. Preserve station indices for save, map and protocol compatibility.
export const LETHRA = 6200,
  PARALLAX = 6500,
  CROWN = 6700
export const lethraCenters = [LETHRA, PARALLAX, CROWN]
export const lethraWidths = [112, 46, 46]
export const lethraZone = (x) =>
  x <= LETHRA - lethraWidths[0] ? -1 : lethraCenters.findIndex((cx, i) => Math.abs(x - cx) < lethraWidths[i])
export const skiff = { x: NORTH, z: -62, name: 'Ice skiff to Lethra' }
export const dials = [
  [0, 0, 670, 'Skiff to Skallvik'],
  [0, 7, 643, 'Drowned dial'],
  [0, -9, 601, 'Belfry clock'],
  [0, -22, 280, 'Vault of Parallax'],
  [1, 0, 24, 'Return to Stillglass'],
  [1, 0, -29, 'Suspended lens'],
  [1, -6, -32, 'Sun lens'],
  [1, 6, -32, 'Moon lens'],
  [0, 9, -280, 'Zenith stair'],
  [0, -10, -319, 'Meridian ring'],
  [0, 20, -670, 'Crown of Night'],
  [2, 0, 24, 'Return to Halion'],
  [2, 0, -29, 'Eclipse dais'],
  [2, -6, -32, 'West shutter'],
  [2, 6, -32, 'East shutter'],
  [0, 0, 625, 'Star gate to Halion'],
  [0, 0, -302, 'Star gate to Stillglass'],
  [0, 0, -645, 'Restored sundial'],
].map(([zone, u, z, name], i) => ({ zone, x: lethraCenters[zone] + u, z, name, i }))

export function lethraRegion(p) {
  const zone = lethraZone(p.x)
  if (zone > 0) return dials[zone === 1 ? 3 : 10].name
  return p.z > 550
    ? 'Stillglass'
    : p.z > 195
    ? 'The Mirror Reach'
    : p.z > -210
    ? 'White Ridge'
    : p.z > -405
    ? 'Halion'
    : 'Nightfall Rise'
}

export const ECLIPSE_SECONDS = 180
export function eclipseAt(time) {
  const t = time % ECLIPSE_SECONDS
  const totality = t >= 140
  return {
    t,
    totality,
    remaining: (totality ? ECLIPSE_SECONDS : 140) - t,
    progress: Math.max(0, t - 140) / 40,
  }
}
