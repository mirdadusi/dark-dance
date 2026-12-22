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

// Intersect a swept lens against a building footprint. A near miss reduces
// the offset progressively so grazing an eave doesn't snap the camera.
function cast(box, x, z, dx, dz, rise, margin) {
  const x0 = box.x - x
  const z0 = box.z - z
  const w = box.w + margin
  const d = box.d + margin
  let enter = 0,
    exit = 1
  if (abs(dx) < 1e-6) {
    if (abs(x0) > w) return 1
  } else {
    const a = (x0 - w) / dx,
      b = (x0 + w) / dx
    enter = max(enter, min(a, b))
    exit = min(exit, max(a, b))
  }
  if (abs(dz) < 1e-6) {
    if (abs(z0) > d) return 1
  } else {
    const a = (z0 - d) / dz,
      b = (z0 + d) / dz
    enter = max(enter, min(a, b))
    exit = min(exit, max(a, b))
  }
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
  const objects = []
  function add({ x, z, r, halfX = 0, halfZ = 0 }) {
    const w = halfX + r,
      d = halfZ + r
    // Luminous details, tables, narrow rails and lamp posts only use the
    // cutaway. Don't let a chain of little objects pump the zoom in and out.
    if (min(w, d) < 0.53 || max(w, d) < 0.69) return
    objects.push({ x, z, w, d, height: min(w, d) < 1.25 ? 2.45 : max(w, d) > 4 ? 38 : 10 })
  }
  register.forEach((fn) => fn(add))
  return (x, z, dx, dz, rise) => {
    let fraction = 1
    for (const box of objects) {
      if (abs(box.x - x) > box.w + abs(dx) + 1 || abs(box.z - z) > box.d + abs(dz) + 1) continue
      const outer = cast(box, x, z, dx, dz, rise, 0.48)
      if (outer === 1) continue
      const inner = cast(box, x, z, dx, dz, rise, 0.16)
      fraction = min(fraction, inner * 0.8 + outer * 0.2)
    }
    return fraction
  }
}
