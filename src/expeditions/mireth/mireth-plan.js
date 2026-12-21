import { AVARA } from '../avara/avara-plan.js'

export const MIRETH = 8000,
  GROVE = 8300,
  NURSERY = 8500
export const mirethCenters = [MIRETH, GROVE, NURSERY]
export const mirethWidths = [112, 46, 46]
export const mirethZone = (x) =>
  x <= MIRETH - mirethWidths[0]
    ? -1
    : mirethCenters.findIndex((center, i) => Math.abs(x - center) < mirethWidths[i])
export const barge = { x: AVARA - 5, z: -275, name: 'Reed barge to Mireth' }

// Route numbers stay stable in the quest log, guide and network protocol.
// The last two markers are guide destinations, with no associated command.
export const roots = [
  [0, 0, 650, 'Reed barge to Tarnholt'],
  [0, 6, 620, 'Iona’s street register'],
  [0, -12, 580, 'Mill lamp'],
  [0, -12, 300, 'The Inverted Grove'],
  [1, 0, 24, 'Return to Iverfen'],
  [1, 0, -29, 'Mirror pool'],
  [1, -4, -32, 'Orchard lamp'],
  [1, 4, -32, 'Silver veil'],
  [0, 6, -178, 'Bram’s bench'],
  [0, -12, -220, 'Oldest tree'],
  [0, 12, -650, 'The Royal Nursery'],
  [2, 0, 24, 'Return to Yewbridge'],
  [2, 0, -29, 'Throne garden'],
  [2, -4, -32, 'Root knife'],
  [2, 4, -32, 'Graft binding'],
  [0, 0, 600, 'Hand ferry to Yewbridge'],
  [0, 0, -190, 'Hand ferry to Iverfen'],
  [0, 0, -625, 'Throne seed'],
  [0, 12, 640, 'Ferry steps lamp'],
  [0, 12, -205, 'Rail switch'],
  [1, -4, 16, 'Practice lamp'],
  [1, 4, 16, 'Practice veil'],
  [2, -4, 16, 'Practice cut'],
  [2, 4, 16, 'Practice binding'],
  [0, 12, 264, 'Canopy walk'],
  [0, -12, 264, 'Lamp trail'],
].map(([zone, u, z, name], i) => ({ zone, x: mirethCenters[zone] + u, z, name, i }))

export function mirethRegion(p) {
  const zone = mirethZone(p.x)
  if (zone > 0) return roots[zone === 1 ? 3 : 10].name
  if (p.z > 538) return 'Iverfen'
  if (p.z > 266) return 'The Drowned Forest'
  if (p.z > -145) return p.x > MIRETH + 6 ? 'Canopy Walk' : 'The Lantern Canal'
  if (p.z > -240) return 'Yewbridge'
  return 'The Flooded Orchard'
}

export const FOG_SECONDS = 150
export function fogAt(time) {
  const t = time % FOG_SECONDS,
    warning = t >= 95 && t < 105,
    fog = t >= 105
  return {
    t,
    warning,
    fog,
    remaining: (fog ? FOG_SECONDS : warning ? 105 : 95) - t,
    progress: fog ? (t - 105) / 45 : 0,
  }
}

// All coordinates are local to the arena floor. Neither reflection nor
// draining sap can move the damage boundary while a warning is playing.
export const rooted = { u: -4, z: -32, r: 4 }
export const falsePool = { u: 6, z: -32, r: 4 }
export const beds = [-5, 5].map((u) => ({ u, z: -42, halfX: 3, halfZ: 19 }))
export const sheltered = (u, z, zone) =>
  zone === 1
    ? (u - rooted.u) ** 2 + (z - rooted.z) ** 2 <= rooted.r ** 2
    : beds.some((b) => Math.abs(u - b.u) <= b.halfX && Math.abs(z - b.z) <= b.halfZ)
