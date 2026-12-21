import { walkable } from './land.js'
import { interiorAt } from './places.js'

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const stride = 0.5
const reach = 228
const width = 2 * reach + 1
const center = reach * width + reach

// This pathfinder gives directions only. Every step still goes through
// normal movement prediction, collision tests and the authoritative server.
function straight(a, b) {
  const count = Math.ceil(distance(a, b) / 0.15)
  for (let i = 1; i <= count; i++) {
    const x = a.x + ((b.x - a.x) * i) / count,
      z = a.z + ((b.z - a.z) * i) / count
    if (!walkable(x, z)) return false
  }
  return true
}

export function pathTo(start, goal, range = 1.15) {
  if (
    interiorAt(start.x) !== interiorAt(goal.x) ||
    distance(start, goal) > (interiorAt(start.x) >= 0 ? 111 : 60)
  )
    return null
  if (distance(start, goal) <= range) return []
  // A bounded flood fills the current city only. The actor is always the
  // origin of the lattice, even if they are pressed up against furniture.
  const prev = new Int32Array(width * width)
  const queue = new Int32Array(width * width)
  const at = (i) => ({
    x: start.x + ((i % width) - reach) * stride,
    z: start.z + (Math.floor(i / width) - reach) * stride,
  })
  queue[0] = prev[center] = center
  let end = 1
  for (let k = 0; k < end; k++) {
    const u = queue[k],
      a = at(u)
    if (distance(a, goal) <= range) {
      const points = []
      for (let index = u; index !== center; index = prev[index]) points.push(at(index))
      const path = []
      let current = start
      // Keep turns around the stonework, discard the straight grid steps.
      for (let i = points.length - 1; i >= 0;) {
        let j = 0
        while (j < i && !straight(current, points[j])) j++
        current = points[j]
        path.push(current)
        i = j - 1
      }
      return path
    }
    for (const step of [1, -1, width, -width]) {
      const v = u + step
      if (prev[v] || v < width || v >= width * (width - 1) || v % width === 0 || v % width === width - 1)
        continue
      const b = at(v)
      if (!walkable(b.x, b.z)) {
        prev[v] = -1
        continue
      }
      if (!walkable((a.x + b.x) / 2, (a.z + b.z) / 2)) continue
      queue[end++] = v
      prev[v] = u
    }
  }
  return null
}

// When following a guide, slow down at a corner to accommodate the server
// tick. Stale movement is cancelled if combat starts or a door changes rooms.
export function followGuide(p, g, now) {
  if (!g || p.hp <= 0 || p.combat > 0 || g.room !== interiorAt(p.x)) return null
  while (g.steps.length && distance(p, g.steps[0]) < 0.24) {
    g.steps.shift()
    g.best = Infinity
  }
  if (!g.steps.length || distance(p, g.goal) <= g.range) return null
  const next = g.steps[0],
    d = distance(p, next)
  if (d < g.best - 0.035) {
    g.best = d
    g.last = now
  }
  if (now - g.last > 1500) {
    const path = pathTo(p, g.goal, g.range)
    if (g.retry || !path?.length) return null
    Object.assign(g, { steps: path, retry: true, best: Infinity, last: now })
    return followGuide(p, g, now)
  }
  return { x: (next.x - p.x) / Math.max(0.92, d), z: (next.z - p.z) / Math.max(0.92, d) }
}

export function walkGuide(p, goal, range, name) {
  const steps = pathTo(p, goal, range)
  if (!steps?.length) return null
  return { goal, steps, range, name, room: interiorAt(p.x), best: Infinity, steer: true }
}
