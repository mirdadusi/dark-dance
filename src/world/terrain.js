// Elevation and clearings must be computable before a forest sector is populated.
import { othrysZone } from '../expeditions/othrys/othrys-plan.js'
import { othrysHeight } from '../expeditions/othrys/othrys-terrain.js'
import { mirethZone } from '../expeditions/mireth/mireth-plan.js'
import { mirethHeight } from '../expeditions/mireth/mireth-terrain.js'
import { avaraZone } from '../expeditions/avara/avara-plan.js'
import { avaraHeight } from '../expeditions/avara/avara-terrain.js'
import { lethraZone } from '../expeditions/lethra/lethra-plan.js'
import { lethraHeight } from '../expeditions/lethra/lethra-terrain.js'
import { dhoramZone } from '../expeditions/dhoram/dhoram-plan.js'
import { dhoramHeight } from '../expeditions/dhoram/dhoram-terrain.js'
import { selkaZone } from '../expeditions/selka/selka-plan.js'
import { selkaHeight } from '../expeditions/selka/selka-terrain.js'
import { northZone } from '../expeditions/norrveil/norrveil-plan.js'
import { fjordHeight } from '../expeditions/norrveil/norrveil-obstacles.js'
import { orsavaZone } from '../expeditions/orsava/orsava-plan.js'
import { desertHeight } from '../expeditions/orsava/orsava-obstacles.js'
import { onEirn, shoreHeight } from '../expeditions/eirn/eirn-plan.js'
import { riftSites } from '../expeditions/rifts/rift-sites.js'
import { floorAt, abyssHeight } from '../expeditions/abyss/abyss-plan.js'
import { reaches, relief } from './frontier.js'
import { riverbed } from './fallbanks.js'
import { LIMIT, VILLAGES, CASTLES, DUNGEONS, INTERIORS, WILDS, interiorAt } from './places.js'
import { tracks, uplift } from './ranges.js'
import { palaceHeight } from './palace-plan.js'
import { cityClearance, cityRoads } from './plan.js'

export const SITES = [
  { x: -30, z: -24, name: 'Thorn Abbey' },
  { x: 35, z: -12, name: 'The Drowned Choir' },
  { x: -13, z: 34, name: 'Cinder Hollow' },
  { x: 10, z: -48, name: 'The Black Spire' },
]
export const roads = [
  [
    [0, 0],
    [-9, -9],
    [-19, -12],
    [-30, -24],
    [-20, -37],
    [1, -40],
    [10, -48],
  ],
  [
    [0, 0],
    [7, -6],
    [13, -13],
    [24, -10],
    [35, -12],
    [42, -23],
    [32, -38],
    [10, -48],
  ],
  [
    [0, 0],
    [-6, 7],
    [-7, 18],
    [-16, 26],
    [-13, 34],
    [1, 42],
    [28, 37],
    [38, 16],
    [35, -12],
  ],
  [
    [0, 0],
    [6, 5],
    [16, 8],
    [21, 19],
    [28, 37],
  ],
  [
    [-30, -24],
    [-37, -6],
    [-29, 11],
    [-16, 26],
  ],
  [
    [13, -13],
    [6, -26],
    [10, -48],
  ],
  [
    [-9, -9],
    [-10, -2],
    [-10, 7],
    [-19, 8],
    [-24, 9],
    [-27, 8],
    [-31, 9],
    [-35, 10.6],
    [-42, 10.6],
    [-48, 8],
    [-57, -9],
    [-73, -15],
    [-78, -42],
    [-78, -49],
  ],
  [
    [-24, 9],
    [-23, 21],
    [-16, 26],
  ],
  [
    [-30, -24],
    [-42, -37],
    [-58, -32],
    [-78, -42],
  ],
  [
    [-48, 8],
    [-53, 29],
    [-71, 41],
    [-68, 56],
    [-70, 66],
    [-78, 66],
    [-78, 62],
    [-62, 74],
    [-24, 65],
    [-13, 34],
  ],
  [
    [10, -48],
    [10, -59],
    [-2, -67],
    [-28, -79],
    [-57, -65],
    [-58, -32],
  ],
  [
    [10, -48],
    [10, -59],
    [36, -70],
    [58, -57],
    [81, -50],
    [81, -58],
  ],
  [
    [35, -12],
    [56, -5],
    [69, -19],
    [81, -50],
  ],
  [
    [56, -5],
    [58, 14],
    [59, 23],
    [66, 23.5],
    [71, 24.3],
    [74, 26],
    [77, 27],
    [82, 28],
    [88, 30],
    [99, 11],
    [94, -23],
    [81, -50],
  ],
  [
    [28, 37],
    [44, 23],
    [59, 23],
  ],
  [
    [74, 26],
    [68, 44],
    [51, 55],
    [36, 63],
    [12, 76],
    [-24, 65],
  ],
  [
    [51, 55],
    [49, 84],
    [59, 86],
    [59, 83],
  ],
  [
    [59, 86],
    [59, 100],
    [77, 109],
    [80, 96],
  ],
  [
    [-78, 62],
    [-78, 77],
    [-62, 74],
  ],
  [
    [59, 86],
    [80, 96],
    [99, 74],
    [88, 30],
  ],
  ...cityRoads,
  ...tracks,
]
const seg = roads.flatMap((r) =>
  r.slice(1).map(([x, z], i) => {
    let [u, v] = r[i],
      a = x - u,
      b = z - v
    return { u, v, a, b, inv: 1 / (a * a + b * b) }
  }),
)
// All terrain and foliage weights saturate at 15 units. Restrict
// nearest-segment queries to that radius on the world grid.
const roadCells = new Map()
const roadCell = (v) => Math.floor(v / 12)
for (const s of seg) {
  const x = s.u + s.a,
    z = s.v + s.b
  for (let i = roadCell(Math.min(s.u, x) - 15); i <= roadCell(Math.max(s.u, x) + 15); i++) {
    for (let j = roadCell(Math.min(s.v, z) - 15); j <= roadCell(Math.max(s.v, z) + 15); j++) {
      const k = i * 128 + j
      if (!roadCells.has(k)) roadCells.set(k, [])
      roadCells.get(k).push(s)
    }
  }
}
export const clamp = (x) => Math.max(0, Math.min(1, x))
const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x))
export function trail(x, z) {
  const nearby = roadCells.get(roadCell(x) * 128 + roadCell(z))
  if (!nearby) return 15
  let d = 15 * 15
  for (const s of nearby) {
    const u = x - s.u,
      v = z - s.v,
      t = clamp((u * s.a + v * s.b) * s.inv)
    d = Math.min(d, (u - t * s.a) ** 2 + (v - t * s.b) ** 2)
  }
  return Math.sqrt(d)
}
export function clear(x, z) {
  if (Math.max(Math.abs(x), Math.abs(z)) > 164) {
    let edge = 64
    for (const p of reaches) edge = Math.min(edge, Math.sqrt((x - p.x) ** 2 + (z - p.z) ** 2) - 6)
    for (const p of CASTLES) {
      // From the open forecourt the whole keep sits above the surrounding forest.
      edge = Math.min(
        edge,
        Math.max(Math.abs(x - p.x) - 23, Math.abs(z - p.z + 7) - 26),
        Math.max(Math.abs(x - p.x) - 14, Math.abs(z - p.z - 23) - 19),
      )
    }
    for (const p of DUNGEONS) edge = Math.min(edge, Math.sqrt((x - p.x) ** 2 + (z - p.z + 2) ** 2) - 15.9)
    return edge
  }
  let d = Math.sqrt(x * x + z * z) - 6.4
  for (const s of SITES) d = Math.min(d, Math.sqrt((x - s.x) ** 2 + (z - s.z) ** 2) - 8.1)
  for (const p of VILLAGES) {
    d = Math.min(d, Math.sqrt((x - p.x) ** 2 + (z - p.z) ** 2) - 15.7)
    if (z > p.z + 9) d = Math.min(d, Math.hypot(x - p.x, z - p.z - 11) - 8)
  }
  for (const p of CASTLES) d = Math.min(d, Math.max(Math.abs(x - p.x) - 20, Math.abs(z - p.z + 9) - 19))
  for (const p of DUNGEONS) d = Math.min(d, Math.sqrt((x - p.x) ** 2 + (z - p.z - 1) ** 2) - 15.9)
  for (const p of WILDS) d = Math.min(d, Math.sqrt((x - p.x) ** 2 + (z - p.z) ** 2) - 5.8)
  return Math.min(d, cityClearance(x, z))
}
export function river(z) {
  return 21 + 3.1 * Math.sin(z * 0.18) + 2.4 * Math.cos(z * 0.27)
}
export function height(x, z, road) {
  if (x > INTERIORS[0].cx - 39) {
    if (onEirn(x)) return shoreHeight(x, z)
    if (othrysZone(x) >= 0) return othrysHeight(x, z)
    if (mirethZone(x) >= 0) return mirethHeight(x, z)
    if (avaraZone(x) >= 0) return avaraHeight(x, z)
    if (lethraZone(x) >= 0) return lethraHeight(x, z)
    if (dhoramZone(x) === 0) return dhoramHeight(x, z)
    if (selkaZone(x) === 0) return selkaHeight(x, z)
    if (northZone(x) === 0) return fjordHeight(x, z)
    if (orsavaZone(x) === 0) return desertHeight(x, z)
    if (floorAt(x)) return abyssHeight(z)
    const i = interiorAt(x)
    if ((i >= 0 && i < 2) || i === INTERIORS.length) {
      if (z <= -40) return palaceHeight(z)
      if (i === INTERIORS.length) return 0.1
      const w = Math.abs(x - INTERIORS[i].cx)
      // Five broad rising treads, with an aisle up to the throne.
      if (w <= 5 && z < -4 && z >= -12) return 0.1 + 0.19 * Math.min(5, Math.ceil((-4 - z) / 0.48))
    }
    return 0.1
  }
  return terrainHeight(x, z, road)
}

// Ease the three combat floors into the local contours. The procedural
// forest still samples the old heights, so new clearings only remove blockers.
export function terrainHeight(x, z, road, clearance) {
  const y = naturalHeight(x, z, road, clearance)
  for (const site of riftSites) {
    const dx = x - site.x,
      dz = z - site.z
    if (Math.abs(dx) >= 12 || Math.abs(dz) >= 12) continue
    const radius = Math.sqrt(dx * dx + dz * dz)
    if (radius < 12) {
      const centre = naturalHeight(site.x, site.z)
      const blend = 0.1 + 0.9 * smooth((radius - 5) / 7)
      return centre + (y - centre) * blend
    }
  }
  return y
}

export function naturalHeight(x, z, road, clearance = clear(x, z)) {
  const f = smooth((clearance + 2) / 7)
  const riverX = river(z)
  const d = Math.abs(x - riverX)
  road ??= trail(x, z)
  const roll =
    0.35 * Math.sin(x * 0.31) * Math.cos(0.23 * z) +
    0.27 * Math.cos(z * 0.22 - x * 0.17) +
    0.18 * Math.cos(0.53 * x + 0.34 * z)
  const rough =
    0.052 * Math.sin(1.7 * x - 0.46 * z) * Math.cos(1.13 * z) + 0.017 * Math.cos(3.2 * x + 2.7 * z)
  const hill = (0.7 + 0.58 * Math.sin(x * 0.19 + z * 0.13)) * smooth((road - 3) / 6)
  const bank = 1 - smooth((d - 1.6) / 3.1)
  let elevation = uplift(x, z, road)
  if (clearance < 12 && z < -180) {
    for (const p of reaches)
      if ((x - p.x) ** 2 + (z - p.z) ** 2 < 18 * 18) {
        const blend = smooth((clearance + 1) / 13)
        elevation = uplift(p.x, p.z, 0) * (1 - blend) + elevation * blend
      }
  }
  if (z < -110 && clearance < 5) {
    for (const p of WILDS) {
      if ((x - p.x) ** 2 + (z - p.z) ** 2 < 11 * 11) {
        const landing = uplift(p.x, p.z, 0)
        elevation = landing + (elevation - landing) * f
      }
    }
  }
  const ground =
    elevation + 0.1 + f * (roll + hill + relief(x, z, road)) + rough * smooth((clearance + 4) / 3)
  const creek = -0.78 + rough + 0.07 * Math.sin(z * 1.1)
  const rim = smooth((Math.max(Math.abs(x), Math.abs(z)) - (LIMIT - 2)) / 8)
  const localHeight = ground + (creek - ground) * bank * smooth((road - 1) / 2) + rim * (4 + roll * 4)
  return riverbed(x, z, localHeight, rough, riverX)
}
