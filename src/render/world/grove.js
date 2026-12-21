import { riftSites } from '../../expeditions/rifts/rift-sites.js'
import { biome } from '../../world/frontier.js'
// Shared by the renderer and simulation. The terrain imports below are only
// called lazily, after the shared land module has finished initialising.
import { naturalHeight as height, trail, clear } from '../../world/land.js'
import { unobstructed, caveTrail } from './fallbanks.js'
import { LIMIT } from '../../world/places.js'

export const sectorSize = 12
const PI2 = Math.PI * 2

export function stream(seed) {
  return () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 4294967296
  }
}

// A fresh stream per sector keeps terrain identical for every client,
// regardless of exploration order. Never read or advance a neighbour's seed.
export function grove(sx, sz) {
  const rand = stream(38401 ^ Math.imul(sx, 199933) ^ Math.imul(sz, 751713))
  const trees = [],
    rocks = [],
    shrubs = []
  function grid(n, fn) {
    for (let i = 0; i < n; ++i) {
      for (let j = 0; j < n; ++j) {
        const x = (sx + (i + 0.12 + rand() * 0.76) / n) * sectorSize
        const z = (sz + (j + 0.12 + rand() * 0.76) / n) * sectorSize
        if (Math.max(Math.abs(x), Math.abs(z)) < LIMIT + 45) fn(x, z)
      }
    }
  }

  grid(3, (x, z) => {
    const y = height(x, z)
    if (y < -0.33 || clear(x, z) < 0 || trail(x, z) < 2.52) return
    const clustered = Math.sin(x * 0.29) * Math.cos(z * 0.33)
    const alpine = z < -93
    const woods = !alpine && Math.max(Math.abs(x), z) > 106
    const pine =
      alpine || (woods ? rand() + clustered * 0.3 > 0.13 : rand() + clustered * 0.38 + z * 0.009 > 0.5)
    if (rand() < (alpine ? Math.max(0.08, (y - 6) * 0.09) : woods ? 0.05 : 0.14 - clustered * 0.15)) return
    const kind = (pine ? 2 : 0) + (rand() > 0.5 ? 1 : 0)
    let s = 0.66 + rand() * 0.63
    if (woods) s *= 1.22 + 0.25 * clustered
    if (alpine) s *= Math.max(0.49, 1.3 - y * 0.055)
    const a = rand() * PI2
    // Keep views through the sanctuary and the western fire pit open.
    if (Math.hypot(x + 13, z - 46) < 0.7) s *= 0.46
    if (z > 7 && z < 11 && Math.abs(x) < 4.5) s *= 0.62
    if (x > 8 && x < 11 && z > 0 && z < 3) s *= 0.78
    if (Math.hypot(x + 8.75, z - 4.2) < 2.3) {
      x -= 1.65
      s *= 0.84
    }
    if (Math.hypot(x + 9.9, z + 4.9) < 0.7) x -= 0.64
    if (Math.hypot(x + 8.85, z - 8.87) < 0.7) x -= 2.8
    trees.push({ x, z, kind, a, s, r: 0.44 * s })
    for (let i = 0; i < 8; ++i) {
      const angle = rand() * PI2
      const d = (rand() * 1.42 + 0.66) * s
      const px = x + Math.cos(angle) * d,
        pz = z + Math.sin(angle) * d
      const py = height(px, pz)
      if (trail(px, pz) < 1.62 || py < -0.44 || py > 11.5) continue
      shrubs.push({ fern: rand() < 0.72, x: px, y: py, z: pz, a: angle, s: 0.39 + rand() * 0.58 })
    }
  })

  grid(2, (x, z) => {
    if (clear(x, z) <= 0.28 || trail(x, z) <= 2.7 || height(x, z) <= -0.79) return
    let size = 0.76 + rand() * 1.38
    if (Math.hypot(x - 5, z + 8) < 2) size *= 0.45
    if (Math.hypot(x + 8.6, z - 2.3) < 1.2) {
      x -= 0.58
      size *= 0.56
    }
    const angle = rand() * PI2
    for (let i = 0; i < 8; ++i) {
      const dx = i ? rand() * 2.55 - 1.27 : 0
      const dz = i ? rand() * 1.69 - 0.84 : 0
      const px = x + (dx * Math.cos(angle) + dz * Math.sin(angle)) * size
      const pz = z + (dx * Math.sin(angle) - dz * Math.cos(angle)) * size
      if (trail(px, pz) < 1.78 || clear(px, pz) < -0.49) continue
      const w = size * (i === 0 ? 1 : (0.36 + rand() * 0.43) / Math.sqrt(i))
      const a = angle + rand() * 0.75
      const h = w * (0.74 + rand() * 0.82)
      // Reserve space for the torch, columns and their stepped bases.
      if (
        Math.hypot(px + 8.75, pz - 4.2) < w + 0.89 ||
        Math.hypot(px + 7, pz - 2) < w + 0.98 ||
        Math.hypot(px + 9, pz + 5) < w + 1.13
      )
        continue
      const r = 0.76 * w
      if (trees.some((t) => Math.hypot(px - t.x, pz - t.z) < r * 0.89 + t.r)) continue
      rocks.push({ x: px, z: pz, w, h, a, r, variant: i })
    }
  })
  // Slabs of exposed granite break the treeline. A collidable core is
  // shared with the host and never crosses a route or landing zone.
  if (sz * sectorSize < -98) {
    grid(2, (x, z) => {
      const w = 1.6 + rand() * 2.2
      if (trail(x, z) < 2.9 + w || clear(x, z) < w || height(x, z) < 3.2 || rand() < 0.51) return
      const a = rand() * PI2
      rocks.push({
        x,
        z,
        w,
        h: w * (1.9 + rand() * 2.7),
        a,
        r: w * 0.79,
        variant: Math.floor(rand() * 3),
        crag: true,
      })
    })
  }
  function groundCover(n, fn) {
    grid(n, (x, z) => {
      if (caveTrail(x, z) > 0.71) fn(x, z)
    })
  }
  // Preserve the deterministic grove stream and old collision positions
  // outside the three fighting circles. Narrow the wooded edge irregularly.
  const outsideRing = ({ x, z, r = 0 }) =>
    !riftSites.some((site) => {
      const dx = x - site.x,
        dz = z - site.z
      if (Math.abs(dx) > 16 || Math.abs(dz) > 16) return false
      return dx * dx + dz * dz < (10 + r + 0.7 * Math.sin(dx * 0.8 + dz)) ** 2
    })
  return {
    // Thin trees in the grazing meadows and leave long views of the
    // eastern escarpments. Do this after sampling to keep the shared seed.
    trees: trees
      .filter(unobstructed)
      .filter(outsideRing)
      .filter((tree) => {
        const { x, z, a } = tree
        const { rust, marsh, warmth, ice } = biome(x, z)
        const glade = 0.5 + 0.5 * Math.sin(x * 0.076 + Math.cos(z * 0.135)) * Math.cos(z * 0.092)
        const chance = Math.max(0.31 * glade, rust * 0.88, marsh * 0.79, ice * 0.38, warmth * glade * 0.72)
        if (a / PI2 < chance) return false
        if (warmth > 0.28 && Math.cos(a * 2.7) < warmth * 0.94) tree.kind %= 2
        if (rust > 0.36 || marsh > 0.48) tree.kind %= 2
        return true
      }),
    rocks: rocks.filter(unobstructed).filter(outsideRing),
    shrubs: shrubs
      .filter(unobstructed)
      .filter(outsideRing)
      .filter(({ x, z, a }) => a / PI2 > biome(x, z).rust * 0.94),
    grid: groundCover,
    rand,
  }
}

const cache = new Map()
export function blockers(sx, sz) {
  const key = sx * 100 + sz
  if (!cache.has(key)) {
    const { trees, rocks } = grove(sx, sz)
    const objects = trees.concat(rocks.filter((o) => o.w > 0.53 && o.h > 0.46))
    cache.set(
      key,
      objects.map(({ x, z, r }) => ({ x, z, r })),
    )
  }
  return cache.get(key)
}
