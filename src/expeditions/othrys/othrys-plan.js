import { MIRETH } from '../mireth/mireth-plan.js'
import { LETHRA } from '../lethra/lethra-plan.js'

export const OTHRYS = 9000,
  FORGE = 9300,
  AXIS = 9500
export const othrysCenters = [OTHRYS, FORGE, AXIS]
export const othrysWidths = [112, 46, 46]
export const othrysZone = (x) =>
  x <= OTHRYS - othrysWidths[0]
    ? -1
    : othrysCenters.findIndex((center, i) => Math.abs(x - center) < othrysWidths[i])
export const rail = { x: MIRETH, z: -205, name: 'Cliff railway to Othrys' }
export const chart = { x: LETHRA, z: -290, name: 'Yrsa’s original chart' }

// Stops 0..23 are physical stations, except 19 which refers to the chart
// back in Halion. The puzzle answers have their own wire numbers.
export const stations = [
  [0, 0, 720, 'Cliff railway to Yewbridge'],
  [0, 6, 700, 'Bram’s scale'],
  [0, -6, 680, 'Weighing stones'],
  [0, -8, 250, 'The Falling Forge'],
  [1, 0, 24, 'Return to Chalkhaven'],
  [1, 0, -29, 'Anvil'],
  [1, -4, -32, 'Iron press'],
  [1, 4, -32, 'Turning die'],
  [0, 6, -300, 'Soren’s gauge'],
  [0, -6, -327, 'Wheel tracing'],
  [0, 8, -720, 'The Broken Axis'],
  [2, 0, 24, 'Return to Redwatch'],
  [2, 0, -29, 'Axle'],
  [2, -4, -32, 'Chain winch'],
  [2, 4, -32, 'Locking tooth'],
  [0, 0, 660, 'Express to Redwatch'],
  [0, 0, -280, 'Express to Chalkhaven'],
  [0, 0, -700, 'Sky chart'],
  [0, -12, 0, 'Covered gallery'],
  [-1, 0, chart.z, chart.name],
  [1, -4, 16, 'Practice press'],
  [1, 4, 16, 'Practice die'],
  [2, -4, 16, 'Practice winch'],
  [2, 4, 16, 'Practice lock'],
].map(([zone, u, z, name], i) => ({ zone, x: (zone < 0 ? LETHRA : othrysCenters[zone]) + u, z, name, i }))

export function othrysRegion(p) {
  const zone = othrysZone(p.x)
  if (zone > 0) return stations[zone === 1 ? 3 : 10].name
  if (p.z > 610) return 'Chalkhaven'
  if (p.z < -235 && p.z > -376) return 'Redwatch'
  if (p.x < OTHRYS - 8) return 'Covered Gallery'
  if (p.z > 284) return 'The Chalk Shelf'
  if (p.z > 216) return 'Forge Lift'
  return p.z > -235 ? 'The Broken Highlands' : 'The Crater Rim'
}

export const STARFALL_SECONDS = 180
const fallStart = STARFALL_SECONDS - 36,
  warningStart = fallStart - 12
export function starfallAt(time) {
  const t = time % STARFALL_SECONDS
  return {
    t,
    warning: t >= warningStart && t < fallStart,
    falling: t >= fallStart,
    remaining: (t < warningStart ? warningStart : t < fallStart ? fallStart : STARFALL_SECONDS) - t,
    progress: t < fallStart ? 0 : (t - fallStart) / (STARFALL_SECONDS - fallStart),
  }
}

export const ribs = [-5, 5].map((u) => ({ u, z: -37, halfX: 2.5, halfZ: 2 }))
export const gap = { u: 0, z: -34, r: 3 }
export const sheltered = (u, z, zone) =>
  zone === 1
    ? ribs.some((b) => Math.abs(u - b.u) <= b.halfX && Math.abs(z - b.z) <= b.halfZ)
    : (u - gap.u) ** 2 + (z - gap.z) ** 2 <= gap.r ** 2

// A path segment has one warning at a time. No samples fall inside the
// cities, next to lifts or along the west gallery. Project from the clock
// instead of streaming a new set of meteors to each spectator.
const shelves = [568, 510, 450, 390, 330, 180, 120, 60, 0, -60, -120, -182, -430, -490, -550, -610, -663]
export const impactRadius = 4.5
const stagger = 0.25,
  warningSeconds = 3,
  waveSeconds = 4
export function impactsAt(time) {
  const t = time % STARFALL_SECONDS
  const out = []
  if (t < fallStart) return out
  const day = Math.floor(time / STARFALL_SECONDS)
  for (const [i, z] of shelves.entries()) {
    const elapsed = t - fallStart - (i % 4) * stagger
    const wave = Math.floor(elapsed / waveSeconds)
    const remaining = warningSeconds - (elapsed % waveSeconds)
    if (elapsed < 0 || remaining <= 0) continue
    const pattern = (day * 7 + wave * 3 + i * 11) % 5
    out.push({
      x: OTHRYS + 3 * (pattern - 1),
      z: z + 4 * (((day + wave + i * 5) % 7) - 3),
      r: impactRadius,
      remaining,
    })
  }
  return out
}

// The simulation divides slow frames into steps no larger than 1/30 s.
// Check only boundaries we crossed. Sampling half a stagger before the
// boundary avoids rounding at the exact instant the warning disappears.
const none = Object.freeze([])
export function landingsAt(time, dt) {
  const slot = Math.floor(time / stagger)
  if (slot === Math.floor((time - dt) / stagger)) return none
  const boundary = slot * stagger
  if (boundary % STARFALL_SECONDS < fallStart + warningSeconds) return none
  const half = stagger / 2
  return impactsAt(boundary - half).filter((m) => m.remaining === half)
}
