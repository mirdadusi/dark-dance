import { roomShift } from './geography.js'
// The last two waystones lead to river terraces, not directly into combat.
// Keep this coordinate data independent of simulation and rendering.
export const FALLS = [
  { name: 'Veilfall', x: 26, z: -139, color: '#70e8fa' },
  { name: 'Wyrmwater', x: 27, z: 123, color: '#ffb571' },
]
export const CAVES = FALLS.map(({ x, z, color }, i) => ({
  name: i ? 'Cinderdeep' : 'The Glass Hollow',
  x: x + 2,
  z: z - 11,
  cx: roomShift + 1120 + 90 * i,
  entryZ: 17,
  color,
  boss: i ? 'Veyrath, the Cinder King' : 'Istriel, the Hollow Queen',
  level: i ? 14 : 5,
}))
export const elders = FALLS.map(({ x, z, color }, i) => ({
  name: i ? 'Elder Thane' : 'Elder Neris',
  kind: i ? 'elderCoal' : 'elderTide',
  x: x + 2.7,
  z: z - 2.35,
  color,
}))
export const caveAt = (x) => CAVES.findIndex((c) => Math.abs(x - c.cx) < 39)
export const fallAt = (p) => FALLS.findIndex((f) => Math.hypot(p.x - f.x, p.z - f.z) < 23)
export const caveMask = (p, i) => p?.pilgrimage?.[i]?.mask ?? 0
export function registerCliffs(add) {
  for (const f of FALLS) {
    for (const [a, b, c, d] of [
      [-12, 14, -8, -0.4],
      [-11, -7, -0.4, 2],
      [4, 6, -0.4, 1.5],
      [10, 12, -0.4, 1.5],
    ]) {
      add({
        x: f.x - 6 + (a + b) / 2,
        z: f.z - 13 + (c + d) / 2,
        halfX: (b - a) / 2 - 0.22,
        halfZ: (d - c) / 2 - 0.22,
        r: 0.22,
      })
    }
  }
}
