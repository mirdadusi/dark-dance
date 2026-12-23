import { OTHRYS, othrysZone } from '../expeditions/othrys/othrys-plan.js'
import { MIRETH, mirethZone } from '../expeditions/mireth/mireth-plan.js'
import { spans } from '../expeditions/mireth/mireth-terrain.js'
import { crosslinks } from '../expeditions/mireth/mireth-obstacles.js'
import { AVARA, avaraZone } from '../expeditions/avara/avara-plan.js'
import { LETHRA, skiff, lethraZone } from '../expeditions/lethra/lethra-plan.js'
import { NORTH, northZone } from '../expeditions/norrveil/norrveil-plan.js'
import { DHORAM, cage, dhoramZone } from '../expeditions/dhoram/dhoram-plan.js'
import { ORSAVA } from '../expeditions/orsava/orsava-plan.js'
import { SELKA, selkaZone } from '../expeditions/selka/selka-plan.js'
import { expeditionAt } from '../expeditions/regions.js'
import { walkable } from './land.js'
import { interiorAt } from './places.js'
import { floorAt } from '../expeditions/abyss/abyss-plan.js'

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const stride = 0.5

// Each JS agent services one synchronous search at a time. Reuse its largest
// two arrays across route legs. Queue entries outside [0, end) are ignored.
let visited = new Int32Array(0), frontier = new Int32Array(0)
function searchSpace(length) {
  if (length > visited.length) {
    visited = new Int32Array(length)
    frontier = new Int32Array(length)
  } else visited.fill(0, 0, length)
  return { prev: visited.subarray(0, length), queue: frontier }
}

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

const roads = [
  [selkaZone, SELKA, -160],
  [dhoramZone, DHORAM, -290],
  [lethraZone, LETHRA, -700],
  [avaraZone, AVARA, -700],
  [mirethZone, MIRETH, -680],
  [othrysZone, OTHRYS, -750],
]
function via(start, goal, range, cx, waypoints) {
  const bends = waypoints.map(([u, z]) => ({ x: cx + u, z }))
  const steps = []
  let cursor = start
  for (const point of [...bends, goal]) {
    const leg = localPath(cursor, point, point === goal ? range : 0.5)
    if (!leg) return null
    steps.push(...leg)
    cursor = leg.at(-1) ?? cursor
  }
  return steps
}

// Walk the selected bank along the unbroken forest spans. Switch to
// the centre only at a pier or crosswalk, never in the water between.
function forestRoute(start, goal, range) {
  const side =
    goal.i === 24
      ? 1
      : goal.i === 25
      ? -1
      : Math.abs(start.x - MIRETH) > 9 && Math.abs(start.x - MIRETH) < 15
      ? Math.sign(start.x - MIRETH)
      : 0
  if (!side) return
  const x = side * 12
  const north = goal.z < start.z
  const runs = []
  for (const [a, b] of spans) {
    const last = runs.at(-1)
    if (last?.[1] === a) last[1] = b
    else runs.push([a, b])
  }
  if (!north) runs.reverse()
  const stopovers = []
  for (const [a, b] of runs) {
    const high = Math.min(a, Math.max(start.z, goal.z))
    const low = Math.max(b, Math.min(start.z, goal.z))
    if (high <= low) continue
    const [from, to] = north ? [high, low] : [low, high]
    if (from !== start.z) stopovers.push([0, from])
    // A single forest can be longer than the 192 m search window.
    const bridges = crosslinks.filter((z) => z < high && z > low)
    if (!north) bridges.reverse()
    stopovers.push([x, from], ...bridges.map((z) => [x, z]), [x, to])
    if (to !== goal.z) stopovers.push([0, to])
  }
  if (stopovers.length) return via(start, goal, range, MIRETH, stopovers)
}

export function pathTo(start, goal, range = 1.15) {
  // The connecting ports remain accessible without winning a prior
  // expedition. Keep the route clear of Nima's hounds and the frost guard.
  if (goal.x === cage.x && goal.z === cage.z && Math.abs(start.x - ORSAVA) < 70 && start.z > 16)
    return via(start, goal, range, ORSAVA, [
      [0, 20],
      [-14, 12],
      [-14, -8],
      [0, -23],
    ])
  if (goal.x === skiff.x && goal.z === skiff.z && northZone(start.x) === 0 && start.z > 16)
    return via(start, goal, range, NORTH, [
      [0, 26],
      [13, 16],
      [15, 0],
      [16, -14],
      [0, -29],
    ])
  // Only short approaches need a search grid. The road can be over a kilometre
  // long. Towers block its northern end in Highweir and Garn Hold.
  if (Math.abs(start.z - goal.z) > 55) {
    for (const [zone, x, limit] of roads) {
      if (zone(start.x) !== 0 || zone(goal.x) !== 0) continue
      // Enter at the nearest arch and stay under cover for the entire
      // journey, even when the gallery passes through a town.
      if (x === OTHRYS && (goal.i === 18 || start.x <= OTHRYS - 9)) {
        const a = { x: x - 12, z: start.z }, b = { x: x - 12, z: goal.z }
        const entrance = localPath(start, a, 0.5)
        const exit = localPath(b, goal, range)
        if (entrance && exit && straight(a, b)) return [...entrance, b, ...exit]
      }
      if (x === MIRETH) {
        const way = forestRoute(start, goal, range)
        if (way) return way
      }
      const a = { x, z: Math.max(limit, start.z) },
        b = { x, z: Math.max(limit, goal.z) }
      const toRoad = localPath(start, a, 0.6)
      const fromRoad = localPath(b, goal, range)
      if (!toRoad || !fromRoad || !straight(a, b)) return null
      return [...toRoad, b, ...fromRoad]
    }
  }
  return localPath(start, goal, range)
}
function localPath(start, goal, range) {
  const abyss = floorAt(start.x)
  // The deep halls are much longer than wide. Bound the two axes
  // separately so their route buffers stay as small as a city search.
  const across = abyss ? 148 : 228
  const longRoad = abyss || expeditionAt(start.x)?.zone === 0
  const along = longRoad ? 378 : 228
  const width = 2 * across + 1
  const center = along * width + across
  if (
    interiorAt(start.x) !== interiorAt(goal.x) ||
    distance(start, goal) > (longRoad ? 192 : interiorAt(start.x) >= 0 ? 111 : 60)
  )
    return null
  if (distance(start, goal) <= range) return []
  if (
    (selkaZone(start.x) >= 0 ||
      dhoramZone(start.x) >= 0 ||
      lethraZone(start.x) >= 0 ||
      avaraZone(start.x) >= 0 ||
      mirethZone(start.x) >= 0 ||
      othrysZone(start.x) >= 0 ||
      goal === cage ||
      goal === skiff) &&
    straight(start, goal)
  )
    return [{ x: goal.x, z: goal.z }]
  // A bounded flood fills the current city only. The actor is always the
  // origin of the lattice, even if they are pressed up against furniture.
  const { prev, queue } = searchSpace(width * (2 * along + 1))
  const at = (i) => ({
    x: start.x + ((i % width) - across) * stride,
    z: start.z + (Math.floor(i / width) - along) * stride,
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
      for (let i = points.length - 1; i >= 0; ) {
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
      if (prev[v] || v < width || v >= prev.length - width || v % width === 0 || v % width === width - 1)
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
  if (g.pending) return { x: 0, z: 0 }
  // A grid endpoint can sit just inside interaction range. Cutting the last
  // corner would leave the player outside it with no prompt.
  while (g.steps.length > 1 && distance(p, g.steps[0]) < 0.24) {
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
    if (g.retry) return null
    g.retry = true
    if (g.plan) {
      g.plan(p)
      return { x: 0, z: 0 }
    }
    const path = pathTo(p, g.goal, g.range)
    if (!path?.length) return null
    Object.assign(g, { steps: path, best: Infinity, last: now })
    return followGuide(p, g, now)
  }
  return { x: (next.x - p.x) / Math.max(0.92, d), z: (next.z - p.z) / Math.max(0.92, d) }
}

export function walkGuide(p, goal, range, name) {
  const steps = pathTo(p, goal, range)
  if (!steps?.length) return null
  return { goal, steps, range, name, room: interiorAt(p.x), best: Infinity, steer: true }
}
