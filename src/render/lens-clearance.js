import { othrysObstacles } from '../expeditions/othrys/othrys-obstacles.js'
import { mirethObstacles } from '../expeditions/mireth/mireth-obstacles.js'
import { avaraObstacles } from '../expeditions/avara/avara-obstacles.js'
import { lethraObstacles } from '../expeditions/lethra/lethra-obstacles.js'
import { dhoramObstacles } from '../expeditions/dhoram/dhoram-obstacles.js'
import { selkaObstacles } from '../expeditions/selka/selka-obstacles.js'
import { northObstacles } from '../expeditions/norrveil/norrveil-obstacles.js'
import { sunObstacles } from '../expeditions/orsava/orsava-obstacles.js'
import { coastObstacles } from '../expeditions/eirn/eirn-obstacles.js'
import { registerBuildings } from '../world/plan.js'
import { registerHouses } from '../world/houses.js'

const { abs, max, min } = Math
const cell = x => Math.floor(x / 16)
const outerMargin = .48

// The probe starts at a point on the mage and expands to the lens width.
// A constant margin can reach 48 cm behind the mage into the wall they're
// facing, shortening a completely clear camera path on the street.
function cast(box, x, z, dx, dz, rise, margin) {
  const u = box.x - x
  const v = box.z - z
  let enter = 0,
    exit = 1
  // Solve |u - dx*t| <= w + margin*t, then intersect with the Z interval.
  // An outside start can enter only if the leading edge reaches the wall.
  if (abs(u) > box.w) {
    const gap = abs(u) - box.w, speed = (u > 0 ? dx : -dx) + margin
    if (speed <= gap) return 1
    enter = gap / speed
  }
  if (abs(v) > box.d) {
    const gap = abs(v) - box.d, speed = (v > 0 ? dz : -dz) + margin
    if (speed <= gap) return 1
    enter = max(enter, gap / speed)
  }
  // An exit needs the trailing edge to outrun the widening probe.
  if (abs(dx) > margin) exit = min(exit, (box.w + (dx > 0 ? u : -u)) / (abs(dx) - margin))
  if (abs(dz) > margin) exit = min(exit, (box.d + (dz > 0 ? v : -v)) / (abs(dz) - margin))
  if (exit <= enter || rise * enter > box.height) return 1
  return enter
}

export function lensClearance(
  register = [
    registerBuildings,
    registerHouses,
    (add) => coastObstacles.forEach(add),
    (add) => sunObstacles.forEach(add),
    (add) => northObstacles.forEach(add),
    (add) => selkaObstacles.forEach(add),
    (add) => dhoramObstacles.forEach(add),
    (add) => lethraObstacles.forEach(add),
    (add) => avaraObstacles.forEach(add),
    (add) => mirethObstacles.forEach(add),
    (add) => othrysObstacles.forEach(add),
  ],
) {
  // The maximum 10.8 m boom and its shoulder offset span at most four
  // cells. Register each static footprint once per touched cell, including
  // its widest probe margin. No per-frame candidate lists or visited sets.
  const columns = new Map()
  function add({ x, z, r, halfX = 0, halfZ = 0 }) {
    const w = halfX + r,
      d = halfZ + r
    // Luminous details, tables, narrow rails and lamp posts only use the
    // cutaway. Don't let a chain of little objects pump the zoom in and out.
    if (min(w, d) < 0.53 || max(w, d) < 0.69) return
    const box = { x, z, w, d, height: min(w, d) < 1.25 ? 2.45 : max(w, d) > 4 ? 38 : 10 }
    for (let i = cell(x - w - outerMargin); i <= cell(x + w + outerMargin); i++) {
      if (!columns.has(i)) columns.set(i, new Map())
      const column = columns.get(i)
      for (let j = cell(z - d - outerMargin); j <= cell(z + d + outerMargin); j++) {
        if (!column.has(j)) column.set(j, [])
        column.get(j).push(box)
      }
    }
  }
  register.forEach((fn) => fn(add))
  return (x, z, dx, dz, rise) => {
    let fraction = 1
    const endX = cell(max(x, x + dx)), endZ = cell(max(z, z + dz))
    for (let i = cell(min(x, x + dx)); i <= endX; i++) {
      const column = columns.get(i)
      if (!column) continue
      for (let j = cell(min(z, z + dz)); j <= endZ; j++) {
        const boxes = column.get(j)
        if (!boxes) continue
        for (const box of boxes) {
          const outer = cast(box, x, z, dx, dz, rise, outerMargin)
          if (outer === 1) continue
          const inner = cast(box, x, z, dx, dz, rise, 0.16)
          fraction = min(fraction, inner * 0.8 + outer * 0.2)
        }
      }
    }
    return fraction
  }
}
