import { LETHRA } from '../lethra/lethra-plan.js'

export const AVARA = 7100,
  GAOL = 7400,
  BASILICA = 7600
export const avaraCenters = [AVARA, GAOL, BASILICA]
export const avaraWidths = [112, 46, 46]
export const avaraZone = (x) =>
  x <= AVARA - avaraWidths[0]
    ? -1
    : avaraCenters.findIndex((center, i) => Math.abs(x - center) < avaraWidths[i])
export const ferry = { x: LETHRA - 4, z: -272, name: 'Kite ferry to Avara' }

// Stable indices serve the map, the guide and the command registry. The
// practice controls are separate from the timed machinery in the arena.
export const lines = [
  [0, 0, 670, 'Kite ferry to Halion'],
  [0, 7, 638, 'Yrsa’s chart'],
  [0, -9, 600, 'West winch'],
  [0, -22, 250, 'The Sky Gaol'],
  [1, 0, 24, 'Return to Kestrel Rise'],
  [1, 0, -29, 'Winch deck'],
  [1, -4, -32, 'Cage winch'],
  [1, 4, -32, 'Chain brake'],
  [0, 9, -290, 'Linnet’s loom'],
  [0, -10, -329, 'Knotted lines'],
  [0, 20, -670, 'Basilica of Sails'],
  [2, 0, 24, 'Return to Tarnholt'],
  [2, 0, -29, 'Choir deck'],
  [2, -4, -32, 'Port sheet'],
  [2, 4, -32, 'Starboard sheet'],
  [0, 0, 625, 'Sail car to Tarnholt'],
  [0, 0, -305, 'Sail car to Kestrel Rise'],
  [0, 0, -645, 'Forest tracing'],
  [0, 0, 44, 'Ride north across the ravine'],
  [0, 0, -84, 'Ride south across the ravine'],
  [1, -4, 16, 'Practice cage'],
  [1, 4, 16, 'Practice brake'],
  [2, -4, 16, 'Practice port'],
  [2, 4, 16, 'Practice starboard'],
].map(([zone, u, z, name], i) => ({ zone, x: avaraCenters[zone] + u, z, name, i }))

export function avaraRegion(p) {
  const zone = avaraZone(p.x)
  if (zone > 0) return lines[zone === 1 ? 3 : 10].name
  if (p.z > 550) return 'Kestrel Rise'
  if (p.z > 70) return 'The Chain Fields'
  if (p.z > -110) return 'The Ravine'
  if (p.z > -215) return 'The Dry Lake'
  if (p.z > -400) return 'Tarnholt'
  return 'The Sail Bridge'
}

export const WIND_SECONDS = 120
export function windAt(time) {
  const t = time % WIND_SECONDS
  const warning = t >= 80 && t < 90
  const gust = t >= 90
  return {
    t,
    warning,
    gust,
    remaining: (gust ? WIND_SECONDS : warning ? 90 : 80) - t,
    progress: gust ? (t - 90) / 30 : 0,
  }
}

// A positive clock travels north. A negative one returns south. The journey
// finishes even if the wind window closes while the mage is above the gorge.
export const RIDE_SECONDS = 6
export const rideProgress = (p) => (p.gust ? 1 - Math.abs(p.gust) / RIDE_SECONDS : 0)
export const airLift = (p) => 22 * Math.sin(Math.PI * rideProgress(p))

// Even the innermost edge of either winch is clear of the chain.
export const GAOL_LANE = 2,
  KEEL = 2
export const alarmBounds = (zone) =>
  zone === 1
    ? [[0, 2 * GAOL_LANE]]
    : [
        [-(24 + KEEL) / 2, 24 - KEEL],
        [(24 + KEEL) / 2, 24 - KEEL],
      ]
