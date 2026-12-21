import { roomShift } from './geography.js'
// Coordinates are local to each building except door (x, z) and the interior's
// x origin (cx). The map, renderers and simulation consume the same footprints.
import { cathedralFloors, insideFloor, registerPalace } from './palace-plan.js'
const cathedral = {
  name: 'Saint Orra’s Cathedral',
  town: 0,
  x: -45,
  z: 3.75,
  exitYaw: 0,
  entryZ: 16,
  color: '#ffce7e',
  floors: cathedralFloors,
  rects: [[0, -14, 4.2, 1.8, 'altar']],
  circles: [],
}
const observatory = {
  name: 'Meridian Observatory',
  town: 1,
  x: 82,
  z: 36.6,
  exitYaw: Math.PI,
  entryZ: 12,
  color: '#75e9f4',
  radius: 15,
  rects: [[-10, 0, 2.4, 1.65, 'chart']],
  circles: [
    [0, 0, 1.85, 'orrery'],
    [10, 0, 1.15, 'prism'],
    [0, -10, 1.34, 'telescope'],
  ],
}
for (const sign of [-1, 1]) {
  cathedral.circles.push([sign * 16, -4, 1.22, 'shrine'])
  for (const z of [-16, -10, 2, 9, 16]) cathedral.circles.push([sign * 6.7, z, 0.88, 'pillar'])
  for (const z of [3.8, 5.6, 7.4, 11.3, 13.1]) cathedral.rects.push([sign * 4.05, z, 3.54, 0.87, 'pew'])
  for (const z of [-7, -1]) cathedral.circles.push([sign * 11.3, z, 0.72, 'pillar'])
}
for (let i = 0; i < 12; i++) {
  const a = ((i + 0.5) * Math.PI) / 6
  observatory.circles.push([13.57 * Math.sin(a), 13.57 * Math.cos(a), 0.65, 'pillar'])
}

function shop(name, town, x, z, kind, color, exitYaw = 0) {
  const room = {
    name,
    town,
    x,
    z,
    exitYaw,
    entryZ: 5.5,
    color,
    floors: [[0, 0, 14, 16]],
    rects: [
      [0, -4.5, 4.4, 1.52, kind],
      [-6.3, -1.8, 1.25, 8, 'shelf'],
      [6.3, -1.8, 1.25, 8, 'shelf'],
      [-4.6, 4.9, 2.7, 1.42, 'desk'],
      [4.6, 4.9, 2.7, 1.42, 'desk'],
    ],
    circles: [
      [4, -2.8, 0.33, 'pillar'],
      [-4, -2.8, 0.33, 'pillar'],
      [4, 2.8, 0.33, 'pillar'],
      [-4, 2.8, 0.33, 'pillar'],
    ],
  }
  for (const s of [-1, 1]) {
    for (const z of [-6.7, 6.7]) room.circles.push([4 * s, z, 0.26, 'post'])
    if (kind === 'bar')
      for (const offset of [-0.7, 0.7]) room.circles.push([s * 4.67 + offset, -6.27, 0.44, 'barrel'])
  }
  if (kind === 'bar' || kind === 'forge') room.rects.push([0, -7.72, 4.81, 0.84, 'hearth'])
  return room
}

export const BUILDINGS = [
  cathedral,
  observatory,
  shop('Lantern Inn', 0, -38.7, 20.5, 'bar', '#f1a767', Math.PI),
  shop('Rookhaven Scriptorium', 0, -53.85, 0.9, 'books', '#f6d7a3', Math.PI / 2),
  shop('The Silk House', 1, 77.1, 7.2, 'loom', '#84d4b8'),
  shop('Brass Workshop', 1, 91.85, 35, 'forge', '#ffa870', -Math.PI / 2),
].map((b, i) => ({ ...b, cx: roomShift + 580 + 90 * i }))

export function insideHouse(b, x, z) {
  const u = x - b.cx
  if (b.radius) return u * u + z * z <= b.radius * b.radius
  return insideFloor(b.floors, u, z)
}

export function registerHouses(add) {
  registerPalace(add, BUILDINGS[0].cx, true)
  for (const { cx, circles, rects } of BUILDINGS) {
    for (const [x, z, r] of circles) add({ x: cx + x, z, r })
    for (const [x, z, w, d] of rects) {
      const r = Math.min(0.18, w / 2, d / 2)
      add({ x: cx + x, z, r, halfX: w / 2 - r, halfZ: d / 2 - r })
    }
  }
}
