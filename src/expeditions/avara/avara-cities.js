import { sides, avaraLots, gates } from './avara-obstacles.js'
import { grade } from './avara-terrain.js'
import { lines, AVARA } from './avara-plan.js'
import { guildhall, loomTower, windmill } from './avara-guilds.js'
import { causeway, hull } from './avara-road.js'
import {
  oak,
  char,
  cream,
  red,
  teal,
  iron,
  gilt,
  lantern,
  ember,
  turquoise,
  wheel,
  sail,
  ring,
} from './avara-sails.js'

// The west-pulling third line and the 2–3–1 order match the carvings
// in the ledger. Even a late arrival can read both puzzles in the scene.
function instrument(b, i) {
  const x = lines[i].x - AVARA + (i === 17 ? 4 : 0),
    z = lines[i].z - 2.28,
    y = grade(z)
  const loom = i === 8 || i === 9
  for (const s of sides) {
    b.box('wood', char, x + s * 2.7, y + 2.35, z, 0.29, 4.7, 0.42)
    lantern(b, x + s * 2.7, y + 4.99, z)
  }
  for (const v of [0.61, 4.36]) b.box('wood', oak, x, y + v, z, 6.1, 0.29, 0.45)
  if (i === 17) {
    b.box('cloth', cream, x, y + 2.5, z, 4.88, 3.54, 0.12)
    for (let n = -4; n <= 4; n++) {
      const px = x + n * 0.51,
        h = 1.44 + Math.cos(1.3 * n)
      b.box('wood', char, px, y + 1 + h * 0.5, z + 0.16, 0.088, h, 0.06)
      for (const s of sides)
        for (let k = 1; k < 5; k++)
          b.beam(
            'metal',
            teal,
            px,
            y + 1 + (h * k) / 5,
            z + 0.16,
            px + s * 0.29,
            y + 0.7 + (h * k) / 5,
            z + 0.16,
            0.084,
          )
    }
    return
  }
  if (i === 2 || i === 8) {
    b.pipe('wood', oak, x - 1.6, y + 1.79, z, x + 1.6, y + 1.79, z, 0.58)
    wheel(b, x, y + 1.88, z + 0.68, 1.08, loom ? turquoise : ember)
    for (const s of sides) b.pipe('metal', gilt, x + s * 1.14, y + 1.9, z, x + s * 1.14, y + 4.3, z, 0.093)
    return
  }
  const ropes = loom ? [2, 3, 1] : [1, 2, 3, 4]
  for (const [j, n] of ropes.entries()) {
    const u = x + (j - (ropes.length - 1) / 2) * (loom ? 1.39 : 1.04)
    const v = n === 3 ? -1 : 1
    b.pipe('wood', oak, u, y + 0.69, z, u, y + 4.31, z, 0.072)
    if (loom) {
      for (let k = 0; k < n; k++) {
        const h = y + 2.61 + 0.62 * (k - (n - 1) / 2)
        ring(b, u, h, z + 0.03, 0.21, 0.115, gilt, false, false, 8)
        b.beam('glow', turquoise, u - 0.11, h + 0.14, z + 0.12, u + 0.11, h - 0.14, z + 0.12, 0.095)
      }
    } else {
      b.face('cloth', v < 0 ? teal : red, [
        [u, y + 3.89, z],
        [u + 0.84 * v, y + 3.53, z + 0.17],
        [u, y + 3.11, z],
      ])
      b.beam('metal', gilt, u, y + 2.52, z, u + v * 0.48, y + 1.21, z + 0.28, 0.097)
      b.sphere('metal', gilt, u + v * 0.48, y + 1.21, z + 0.28, 0.17)
    }
  }
}

function sanctuary(b, i, anchors) {
  const x = lines[i].x - AVARA,
    z = lines[i].z - 4,
    y = grade(z)
  const gaol = i === 3
  const c = gaol ? ember : turquoise
  if (!gaol) {
    hull(b, x, y + 18, z - 8, 3.1)
    for (const sign of sides) {
      const v = x + sign * 9
      sail(b, v, y + 26, z - 4, sign * 19, 28, 5, teal)
      b.drum('wood', char, v, y + 39, z - 4, 0.29, 0.61, 33, 10)
      b.beam('metal', gilt, v, y + 54, z - 4, x, y + 28, z + 8, 0.17)
      anchors.push([v, y + 54, z - 4, 11])
    }
    b.drum('metal', gilt, x, y + 35, z - 12, 5, 6, 16, 10)
    b.drum('metal', teal, x, y + 52, z - 12, 0.16, 7.2, 21, 10)
    b.box('stone', cream, x, y + 27, z - 4, 16, 9, 18)
    wheel(b, x, y + 28, z + 5.25, 4, c)
  }
  for (const s of sides) {
    const u = x + s * 5
    b.drum('stone', gaol ? iron : cream, u, y + 5.16, z, 0.76, 1, 10.36, 8)
    b.drum('metal', gilt, u, y + 10.91, z, 0.37, 1.19, 1.6)
    b.beam('wood', oak, u, y + 8.66, z, x, y + 11.52, z, 0.57)
    lantern(b, u, y + 11.94, z, c)
    if (gaol) {
      b.drum('metal', iron, u, y + 18, z, 0.56, 0.63, 14)
      b.beam('metal', iron, u, y + 24, z, x + 11 * s, y + 24, z, 0.77)
      for (let i = 0; i < 6; i++) b.box('metal', iron, x + s * 10.4, y + 22 - i * 0.82, z, 0.3, 0.85, 0.39)
      b.drum('metal', iron, x + s * 10.4, y + 17.33, z, 1.78, 1.92, 0.38, 10)
      b.drum('metal', iron, x + s * 10.4, y + 11.33, z, 1.78, 1.92, 0.38, 10)
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5
        b.box(
          'metal',
          gilt,
          x + s * 10.4 + 1.58 * Math.cos(a),
          y + 14.36,
          z + 1.58 * Math.sin(a),
          0.12,
          6,
          0.12,
        )
      }
    } else b.beam('metal', gilt, u, y + 10.8, z, u, y + 23, z, 0.24)
  }
  b.box('wood', char, x, y + 8, z, 11, 0.73, 0.77)
  wheel(b, x, y + 9.91, z + 0.47, 1.9, c)
  if (gaol) b.box('metal', iron, x, y + 24, z, 12, 0.87, 0.94)
}
export function cities(piece, anchors) {
  const road = causeway(piece, anchors)
  const groups = road.groups
  for (const lot of avaraLots) groups.push(piece((b) => guildhall(b, lot, anchors)))
  for (const z of gates) groups.push(piece((b) => loomTower(b, z, anchors)))
  for (const i of [1, 2, 8, 9, 17]) groups.push(piece((b) => instrument(b, i)))
  const gatesUp = []
  for (const i of [3, 10]) {
    groups.push(piece((b) => sanctuary(b, i, anchors)))
    const { x, z } = lines[i]
    gatesUp.push(
      piece(
        (b) => {
          for (let k = -7; k <= 7; k++)
            b.drum('metal', i === 3 ? iron : gilt, k * 0.61, 3.92, 0, 0.089, 0.155, 7.85, 7)
          for (let k = 0; k < 4; k++) b.box('metal', gilt, 0, 0.39 + 2.23 * k, 0, 9, 0.19, 0.28)
        },
        x - AVARA,
        z - 4,
      ),
    )
  }
  const mills = avaraLots
    .filter((l) => l[4] >= 20)
    .map(([x, z, w, d, h]) => {
      const mill = piece((b) => windmill(b, Math.min(w, d) * 0.78), x, z + d * 0.5 + 1.5)
      mill.position.y = grade(z) + h - 2.1
      return mill
    })
  return {
    groups,
    update(w, p, t, strength) {
      road.update(t, strength)
      for (const [j, g] of gatesUp.entries()) {
        const open = p.avaraQuest >= (j === 0 ? 2 : 5)
        g.position.y = grade(g.position.z) + (open ? 7.3 : 0)
      }
      for (const [k, mill] of mills.entries()) mill.rotation.z = w.time * (0.17 + 0.019 * k) + 0.77 * k
    },
  }
}
