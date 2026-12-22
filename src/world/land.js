// Stable surface API for movement, visuals and navigation. North points toward -Z.
import { othrysZone } from '../expeditions/othrys/othrys-plan.js'
import { othrysObstacles, insideOthrys } from '../expeditions/othrys/othrys-obstacles.js'
import { mirethZone } from '../expeditions/mireth/mireth-plan.js'
import { mirethObstacles, insideMireth } from '../expeditions/mireth/mireth-obstacles.js'
import { avaraZone } from '../expeditions/avara/avara-plan.js'
import { avaraObstacles, insideAvara } from '../expeditions/avara/avara-obstacles.js'
import { lethraZone } from '../expeditions/lethra/lethra-plan.js'
import { lethraObstacles, insideLethra } from '../expeditions/lethra/lethra-obstacles.js'
import { dhoramZone } from '../expeditions/dhoram/dhoram-plan.js'
import { dhoramObstacles, insideDhoram } from '../expeditions/dhoram/dhoram-obstacles.js'
import { selkaZone } from '../expeditions/selka/selka-plan.js'
import { selkaObstacles, insideSelka } from '../expeditions/selka/selka-obstacles.js'
import { northZone } from '../expeditions/norrveil/norrveil-plan.js'
import { insideNorth, northObstacles } from '../expeditions/norrveil/norrveil-obstacles.js'
import { orsavaZone } from '../expeditions/orsava/orsava-plan.js'
import { insideSun, sunObstacles } from '../expeditions/orsava/orsava-obstacles.js'
import { onEirn, EIRN, shoreWidth } from '../expeditions/eirn/eirn-plan.js'
import { coastObstacles } from '../expeditions/eirn/eirn-obstacles.js'
import { floorAt, registerAbyss } from '../expeditions/abyss/abyss-plan.js'
import { CAVES, caveAt, registerCliffs } from './caverns.js'
import { insideCave, registerCaveRocks } from './cave-floor.js'
import { BUILDINGS, insideHouse, registerHouses } from './houses.js'
import { blockers, sectorSize } from './grove.js'
import { arenaZone, inArena } from './arena.js'
import { LIMIT, INTERIORS, interiorAt } from './places.js'
import { plinths } from './ranges.js'
import { palaceFloors, insideFloor } from './palace-plan.js'
import { depthFloors, registerBuildings } from './plan.js'
import { SITES, clamp } from './terrain.js'
export { SITES, roads, trail, clear, river, height, terrainHeight, naturalHeight } from './terrain.js'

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
  dhoramObstacles.forEach(add)
  lethraObstacles.forEach(add)
  avaraObstacles.forEach(add)
  mirethObstacles.forEach(add)
  othrysObstacles.forEach(add)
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
  if (arenaZone(x)) return inArena({ x, z })
  if (Math.abs(x) <= LIMIT && Math.abs(z) <= LIMIT) return !obstacle(x, z)
  const i = interiorAt(x)
  if (i < 0) return false
  const highlands = othrysZone(x)
  if (highlands >= 0) return insideOthrys(highlands, x, z) && !obstacle(x, z)
  const forest = mirethZone(x)
  if (forest >= 0) return insideMireth(forest, x, z) && !obstacle(x, z)
  const steppe = avaraZone(x)
  if (steppe >= 0) return insideAvara(steppe, x, z) && !obstacle(x, z)
  const plateau = lethraZone(x)
  if (plateau >= 0) return insideLethra(plateau, x, z) && !obstacle(x, z)
  const gorge = dhoramZone(x)
  if (gorge >= 0) return insideDhoram(gorge, x, z) && !obstacle(x, z)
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
