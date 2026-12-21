import { floors } from '../expeditions/abyss/abyss-plan.js'
import { DUNGEONS, VILLAGES } from '../world/places.js'
import { marketHouses } from '../world/plan.js'
import { clearShot } from '../world/land.js'

// Shared landmarks, never one entity per fragment. A save only needs the slot
// and the world time at which it reappears. Keep the existing slot order.
export const breakables = []
export const REPAIR_SECONDS = 120
const bins = new Map()
const cell = (x) => Math.floor(x / 8)
const key = (i, j) => i * 1024 + j

function place(x, z, kind, scale = 1) {
  const prop = { x, z, kind, scale, slot: breakables.length }
  breakables.push(prop)
  // Pad by the largest bolt contact radius. A projectile step only needs
  // a single lookup, even as the number of dungeon floors increases.
  for (let i = cell(x - 1); i <= cell(x + 1); i++)
    for (let j = cell(z - 1); j <= cell(z + 1); j++) {
      const k = key(i, j)
      if (!bins.has(k)) bins.set(k, [])
      bins.get(k).push(prop)
    }
}

place(3.2, -3.2, 'crate', 1.05)
place(4.2, -3.4, 'cask')
place(3.8, -2.55, 'cask', 0.72)
place(-4.3, 2.3, 'cask', 0.87)
place(-5.3, 2.2, 'crate')
for (const [i, town] of VILLAGES.entries()) {
  for (const [x, z, width, depth] of marketHouses[i]) {
    const a = town.x + x - width / 2 + 0.68
    const front = town.z + z + depth / 2
    place(a, front + 0.76, 'cask', 0.85)
    place(a + 0.8, front + 0.87, 'crate', 0.78)
  }
}
for (const [x, z] of [
  [-50.7, 18.5],
  [-37, 20.95],
  [-51.2, 4],
  [-40, 10.1],
  [63, 7.57],
  [70.6, 6.54],
  [92, 28.1],
  [66.4, 33.2],
]) {
  place(x, z, 'crate')
  place(x + 1.02, z, 'cask', 1.02)
}

function cemetery(cx, aisles, wings) {
  for (const s of [-1, 1]) {
    for (const [i, z] of aisles.entries()) {
      place(cx + s * 3, z, i % 2 === 0 && s < 0 ? 'mana' : 'urn', i % 2 ? 0.89 : 1)
      if (i % 2 === 0) place(cx + s * 3.9, z + 0.4, 'urn', 0.61)
    }
    for (const z of wings) {
      place(cx + s * 24, z, 'mana')
      place(cx + s * 25, z + 0.2, 'urn', 0.72)
    }
  }
}

for (const { cx } of DUNGEONS) cemetery(cx, [14, 1, -35, -53], [-14])
for (const { cx } of floors) cemetery(cx, [11, -10, -60, -109, -144], [-20, -82])

export function restoreBreakables(w) {
  const broken = {}
  for (let i = 0; i < breakables.length; i++) {
    const until = w.broken?.[i]
    if (Number.isFinite(until) && until > w.time && until <= w.time + REPAIR_SECONDS) broken[i] = until
  }
  return broken
}

export function repairBreakables(w) {
  for (const slot in w.broken) if (w.broken[slot] <= w.time) delete w.broken[slot]
}

function smash(w, owner, prop, yaw, events) {
  const { x, z, slot, kind } = prop
  w.broken[slot] = Math.floor(w.time * 10) / 10 + REPAIR_SECONDS
  let mana = 0
  if (kind === 'mana' && owner?.hp > 0 && Math.hypot(owner.x - x, owner.z - z) < 22) {
    mana = Math.min(8, Math.max(0, owner.maxMp - owner.mp))
    owner.mp += mana
  }
  events.push({ type: 'shatter', id: owner?.id, x, z, slot, yaw, kind, mana })
}

// Destructibles don't intercept attacks on enemies. A bolt keeps flying,
// and a fireball still explodes at the point the mage aimed for.
export function shatterBolt(w, b, events) {
  const nearby = bins.get(key(cell(b.x), cell(b.z)))
  if (!nearby) return
  for (const prop of nearby) {
    const dx = prop.x - b.x,
      dz = prop.z - b.z
    if (dx * dx + dz * dz > (0.36 + prop.scale * 0.34) ** 2 || w.broken[prop.slot] > w.time) continue
    if (clearShot(b, prop)) smash(w, w.players[b.owner], prop, Math.atan2(b.vx, b.vz), events)
  }
}

export function shatterArea(w, p, target, radius, events) {
  for (let i = cell(target.x - radius); i <= cell(target.x + radius); i++)
    for (let j = cell(target.z - radius); j <= cell(target.z + radius); j++) {
      const nearby = bins.get(key(i, j))
      if (!nearby) continue
      for (const prop of nearby) {
        const dx = prop.x - target.x,
          dz = prop.z - target.z
        if (dx * dx + dz * dz > radius * radius || w.broken[prop.slot] > w.time) continue
        if (clearShot(target, prop)) smash(w, p, prop, Math.atan2(dx, dz), events)
      }
    }
}
