import { inOrsava, stops, sunCenters, sunWidths } from './orsava-plan.js'
import { EIRN, EIRN_RADIUS, onEirn, ports } from './eirn-plan.js'
import { LIMIT, roomShift } from './geography.js'
import { floors } from './abyss-plan.js'
import { reaches, reachName } from './frontier.js'
import { CAVES, FALLS } from './caverns.js'
import { BUILDINGS } from './houses.js'
// Coordinate contract used by simulation, rendering, map and network.
// Each interior has its own x range beyond the edge of the outdoor region.
export { LIMIT }
export const VILLAGES = [
  { x: -24, z: 7, name: 'Rookhaven', trader: 'Mara', color: '#e5915a' },
  { x: 74, z: 23, name: 'Alderwick', trader: 'Orin', color: '#69cead' },
]
export const CASTLES = [
  { x: -222, z: -48, name: 'Castle Veyr', cx: roomShift + 220, color: '#9e50cc' },
  { x: 226, z: -43, name: 'Sunspire Keep', cx: roomShift + 310, color: '#e5ad42' },
]
export const DUNGEONS = [
  {
    x: -212,
    z: 196,
    name: 'Ashen Crypt',
    cx: roomShift + 400,
    boss: 'The Bone Prior',
    color: '#65e2d2',
    wings: ['Sister Hush', 'The Bell Keeper'],
  },
  {
    x: 194,
    z: 199,
    name: 'Embervault',
    cx: roomShift + 490,
    boss: 'Lord of Cinders',
    color: '#ff7542',
    wings: ['The Kiln Saint', 'Vorr the Smith'],
  },
]
export const INTERIORS = [...CASTLES, ...DUNGEONS]
// Do not extend the saved dungeon/castle flags or reorder travel IDs when
// adding safe public rooms. Building indices are local to the city stories.
export const ROOMS = [
  ...INTERIORS,
  ...BUILDINGS,
  ...CAVES,
  ...floors.map((f) => ({ ...DUNGEONS[Number(f.fire)], ...f })),
  { ...reaches.find((s) => s.name === 'Fen of Bells'), name: 'Eirn', cx: EIRN, halfWidth: EIRN_RADIUS, entryZ: ports[0].z },
  ...[0, 5, 10].map((id, i) => ({
    ...(i ? stops[id - 1] : reaches.find((s) => s.name === 'The Red Scar')),
    name: ['Orsava', stops[4].name, stops[9].name][i],
    cx: sunCenters[i], halfWidth: sunWidths[i], entryZ: stops[id].z,
  })),

]
export const buildingAt = (x) => BUILDINGS.findIndex((b) => Math.abs(x - b.cx) < 39)
export const doorAt = (p) => BUILDINGS.findIndex((b) => Math.hypot(p.x - b.x, p.z - b.z) <= 2.65)
// The first seven travel IDs are persisted in existing campaigns.
export const WILDS = [
  { x: -59, z: -138, name: 'Frostvein Pass', color: '#91d7ff' },
  { x: -139, z: 48, name: 'Hollowpine', color: '#77f4b9' },
  { x: 113, z: -131, name: 'Rimewatch', color: '#dcb4ff' },
]
export function regionAt(x, z) {
  if (Math.max(Math.abs(x), Math.abs(z)) > LIMIT) return ''
  const reach = reachName(x, z)
  if (reach) return reach
  if (z < -91) return Math.abs(x - 21) < 16 ? 'The Whitewater' : x < 21 ? WILDS[0].name : WILDS[2].name
  if (x < -107) return WILDS[1].name
  if (z > 112) return 'Blackbriar Wood'
  return x > 108 ? 'The Gloaming' : ''
}
export const WAYPOINTS = [
  { x: 0, z: 0, name: 'Sanctuary' },
  ...VILLAGES.map((v) => ({ ...v, z: v.z + 2.35 })),
  ...INTERIORS,
  ...WILDS,
  ...FALLS,
  ...reaches,
]
// Every interior is stored east of the outdoor map. The vast majority
// of collision checks can reject the entire room list immediately.
export const interiorAt = (x) => x <= LIMIT ? -1 : ROOMS.findIndex((s) => Math.abs(x - s.cx) < (s.halfWidth ?? 39))
export const entrance = (i) => ({ x: ROOMS[i].cx, z: ROOMS[i].entryZ ?? (i < 2 ? 10 : 24) })
export const throne = (i) => ({ x: CASTLES[i].cx, z: -7 })
export const bossPoint = (i) => ({ x: DUNGEONS[i].cx, z: -62 })
export const wingPoint = (i, wing) => ({ x: DUNGEONS[i].cx + (wing ? 26 : -26), z: -17 })

// The return rift only opens after the lord falls. This check is shared by
// the interaction prompt, map button and server-authoritative exit action.
export function atExit(w, p, hall) {
  const near = (a) => Math.hypot(p.x - a.x, p.z - a.z) <= 4
  if (onEirn(p.x) || inOrsava(p.x)) return false // Expeditions use their own gates.
  const floor = ROOMS[hall]
  if (floor?.points)
    return near(floor.points[4]) || (floor.depth === 2 && w.abyss[floor.i]?.done && near(floor.points[3]))
  if (ROOMS[hall]?.entryZ != null)
    return Math.abs(p.x - ROOMS[hall].cx) <= 2.35 && p.z >= ROOMS[hall].entryZ - 2.65
  const d = hall - CASTLES.length
  return hall >= 0 && (near(entrance(hall)) || (w.dungeons[d] === true && near(bossPoint(d))))
}
