import { selkaZone } from '../expeditions/selka/selka-plan.js'
import { selkaHeight } from '../expeditions/selka/selka-terrain.js'
import { selkaObstacles, insideSelka } from '../expeditions/selka/selka-obstacles.js'
import { northZone } from '../expeditions/norrveil/norrveil-plan.js'
import { fjordHeight, insideNorth, northObstacles } from '../expeditions/norrveil/norrveil-obstacles.js'
import { orsavaZone } from '../expeditions/orsava/orsava-plan.js'
import { desertHeight, insideSun, sunObstacles } from '../expeditions/orsava/orsava-obstacles.js'
import { onEirn, EIRN, shoreWidth, shoreHeight } from '../expeditions/eirn/eirn-plan.js'
import { coastObstacles } from '../expeditions/eirn/eirn-obstacles.js'
import { riftSites } from '../expeditions/rifts/rift-sites.js'
import { floorAt, abyssHeight, registerAbyss } from '../expeditions/abyss/abyss-plan.js'
import { reaches, relief } from './frontier.js'
import { CAVES, caveAt, registerCliffs } from './caverns.js'
import { insideCave, registerCaveRocks } from '../render/world/cave-floor.js'
import { riverbed } from '../render/world/fallbanks.js'
import { BUILDINGS, insideHouse, registerHouses } from './houses.js'
// Shared by the simulation, landscape, flora and chart. North points toward -Z.
import { blockers, sectorSize } from '../render/world/grove.js'
import { LIMIT, VILLAGES, CASTLES, DUNGEONS, INTERIORS, WILDS, interiorAt } from './places.js'
import { tracks, uplift, plinths } from '../render/world/ranges.js'
import { palaceFloors, insideFloor, palaceHeight } from './palace-plan.js'
import { cityClearance, cityRoads, depthFloors, registerBuildings } from './plan.js'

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
const clamp = (x) => Math.max(0, Math.min(1, x))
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
// Footprints for the solid masonry in realm.js. An arch is open between its
// supports. Only the pedestal of a brazier or column blocks a walking mage.
function masonry(add) {
  const pillar = (x, z, r) => add({ x, z, r: r * 1.35 })
  const torch = (x, z) => add({ x, z, r: 0.61 })
  const arch = (x, z, r, a = 0) => {
    for (const sign of [-1, 1]) pillar(x + sign * r * Math.cos(a), z - sign * r * Math.sin(a), 0.53)
  }
  arch(-5.3, -5.7, 2.18, -0.39)
  arch(-9.26, -7.3, 1.96, -0.39)
  pillar(7.7, 1.1, 0.59)
  pillar(-7, 2, 0.64)
  for (const [x, z] of [
    [-4, -1.7],
    [3.95, 1.7],
    [-8.75, 4.2],
    [11, -8],
  ])
    torch(x, z)
  SITES.forEach(({ x, z }, i) => {
    for (const s of [-1, 1]) {
      torch(x + 5.33 * s, z + 2)
      torch(x + 3.12 * s, z - 4.65)
      if (i === 0) {
        arch(x + 4.4 * s, z - 6, 2.17)
        pillar(x + 6 * s, z, 0.7)
      } else if (i === 3) {
        pillar(x + s * 5.6, z - 5, 1.01)
        pillar(x + s * 7, z - 0.3, 0.67)
        for (let d = 6.6; d <= 10.6; d += 0.8) add({ x: x + s * d, z: z - 6, r: 1.08 })
      }
    }
    if (i === 0) arch(x, z - 6, 2.2)
    if (i === 1)
      for (let j = 0; j < 9; j++) {
        const a = (Math.PI * j) / 8
        pillar(x + Math.cos(a) * 7, z - Math.sin(a) * 7, 0.51)
      }
    if (i === 3) arch(x, z - 6.3, 3.75)
  })
  for (const [x, z] of [
    [-19, -12],
    [-7, 18],
    [13, -13],
    [28, 37],
    [5, -26],
    [-29, 11],
    [39, -31],
    [-42, -37],
    [16, 8],
  ]) {
    pillar(x - 3.1, z, 0.52)
    torch(x + 2.9, z)
  }
}

// Index each footprint in every four-unit cell it overlaps, including the
// actor's clearance. This also covers trees across adjacent sector boundaries.
export const actorRadius = 0.3
const cell = (x) => Math.floor(x / 4)
const key = (i, j) => i * 1024 + j
const loaded = new Set()
let grid
function buildGrid() {
  grid = new Map()
  function add(o) {
    const rx = o.r + actorRadius + (o.halfX || 0)
    const rz = o.r + actorRadius + (o.halfZ || 0)
    for (let i = cell(o.x - rx); i <= cell(o.x + rx); i++) {
      for (let j = cell(o.z - rz); j <= cell(o.z + rz); j++) {
        const k = key(i, j)
        if (!grid.has(k)) grid.set(k, [])
        grid.get(k).push(o)
      }
    }
  }
  masonry(add)
  plinths.forEach(add)
  registerBuildings(add)
  registerHouses(add)
  registerCliffs(add)
  registerCaveRocks(add)
  registerAbyss(add)
  coastObstacles.forEach(add)
  sunObstacles.forEach(add)
  northObstacles.forEach(add)
  selkaObstacles.forEach(add)
  return add
}

// Grow collision cells only near explored terrain. The extra sector accounts
// for trunk offsets and crags that straddle the edge of a cell.
let addBlocker
function ensure(x, z) {
  if (!grid) addBlocker = buildGrid()
  if (x > LIMIT + 4) return
  const a = Math.floor(x / sectorSize),
    b = Math.floor(z / sectorSize)
  if (loaded.has(key(a, b))) return
  for (let i = a - 1; i <= a + 1; i++)
    for (let j = b - 1; j <= b + 1; j++) {
      const k = key(i, j)
      if (loaded.has(k + 1000000)) continue
      loaded.add(k + 1000000)
      blockers(i, j).forEach(addBlocker)
    }
  loaded.add(key(a, b))
}

export function obstacle(x, z) {
  ensure(x, z)
  const bucket = grid.get(key(cell(x), cell(z)))
  if (bucket)
    for (const o of bucket) {
      if (o.halfX !== undefined) {
        const px = Math.max(o.x - o.halfX, Math.min(x, o.x + o.halfX))
        const pz = Math.max(o.z - o.halfZ, Math.min(z, o.z + o.halfZ))
        if ((x - px) ** 2 + (z - pz) ** 2 < (o.r + actorRadius) ** 2) return { x: px, z: pz, r: o.r }
      } else if ((x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + actorRadius) ** 2) return o
    }
}

export function walkable(x, z) {
  if (Math.abs(x) <= LIMIT && Math.abs(z) <= LIMIT) return !obstacle(x, z)
  const i = interiorAt(x)
  if (i < 0) return false
  const valley = selkaZone(x)
  if (valley >= 0) return insideSelka(valley, x, z) && !obstacle(x, z)
  const north = northZone(x)
  if (north >= 0) return insideNorth(north, x, z) && !obstacle(x, z)
  const zone = orsavaZone(x)
  if (zone >= 0) return insideSun(zone, x, z) && !obstacle(x, z)
  if (onEirn(x)) return z >= -81 && z <= 63 && Math.abs(x - EIRN) <= shoreWidth(z) && !obstacle(x, z)
  const c = caveAt(x)
  const floor = floorAt(x)
  if (floor) return insideFloor(floor.halls, x - floor.cx, z) && !obstacle(x, z)
  if (c >= 0) return insideCave(c, x - CAVES[c].cx, z) && !obstacle(x, z)
  if (i >= INTERIORS.length) return insideHouse(BUILDINGS[i - INTERIORS.length], x, z) && !obstacle(x, z)
  const dx = x - INTERIORS[i].cx
  if (i < 2) return insideFloor(palaceFloors, dx, z) && !obstacle(x, z)
  return (
    depthFloors.some(([a, b, w, d]) => Math.abs(dx - a) <= w / 2 && Math.abs(z - b) <= d / 2) &&
    !obstacle(x, z)
  )
}

// Slab intersection in XZ for solid walls, stalls and sarcophagi.
function hitsWall(o, a, dx, dz) {
  let lo = 0,
    hi = 1
  for (const [offset, v, r] of [
    [o.x - a.x, dx, o.halfX + o.r],
    [o.z - a.z, dz, o.halfZ + o.r],
  ]) {
    if (!v) {
      if (Math.abs(offset) > r) return false
      continue
    }
    const near = (offset - r) / v,
      far = (offset + r) / v
    lo = Math.max(lo, Math.min(near, far))
    hi = Math.min(hi, Math.max(near, far))
    if (hi < lo) return false
  }
  return true
}

// Test the whole shot segment to prevent fast bolts skipping narrow trunks.
export function clearShot(a, b) {
  if (interiorAt(a.x) !== interiorAt(b.x)) return false
  const dx = b.x - a.x,
    dz = b.z - a.z,
    len2 = dx * dx + dz * dz || 1
  ensure(a.x, a.z)
  // Projectiles advance by less than a metre per substep. Their segment
  // lies in a single loaded sector unless it crosses one of its edges.
  if (len2 < sectorSize * sectorSize) {
    if (Math.floor(a.x / sectorSize) !== Math.floor(b.x / sectorSize) ||
        Math.floor(a.z / sectorSize) !== Math.floor(b.z / sectorSize)) ensure(b.x, b.z)
  } else {
    const count = Math.ceil(Math.hypot(dx, dz) / sectorSize)
    for (let i = 1; i <= count; i++) ensure(a.x + (dx * i) / count, a.z + (dz * i) / count)
  }
  const i1 = cell(Math.max(a.x, b.x)),
    j1 = cell(Math.max(a.z, b.z))
  for (let i = cell(Math.min(a.x, b.x)); i <= i1; i++) {
    for (let j = cell(Math.min(a.z, b.z)); j <= j1; j++) {
      const bucket = grid.get(key(i, j))
      if (!bucket) continue
      for (const o of bucket) {
        if (o.halfX !== undefined) {
          if (hitsWall(o, a, dx, dz)) return false
          continue
        }
        const x = o.x - a.x,
          z = o.z - a.z
        const t = clamp((x * dx + z * dz) / len2)
        if ((x - t * dx) ** 2 + (z - t * dz) ** 2 < o.r * o.r) return false
      }
    }
  }
  return true
}
