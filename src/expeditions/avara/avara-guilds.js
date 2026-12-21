import { sides } from './avara-obstacles.js'
import { grade } from './avara-terrain.js'
import {
  oak,
  char,
  ash,
  cream,
  iron,
  gilt,
  ember,
  teal,
  red,
  lantern,
  sail,
  turquoise,
  wheel,
} from './avara-sails.js'

const { PI, cos, sin, min, hypot } = Math
// Windows are recessed behind a sill, two timber shutters and leaded
// panes. Their interiors differ between the foundry and the sail lofts.
function windowBay(b, x, y, z, w, h, side, color) {
  const box = (d, u, v, l, a, c, m = 'wood') => b.box(m, c, x + side * d, y + v, z + u, 0.14, a, l)
  box(0.06, 0, 0, w, h, char)
  box(0.15, 0, 0, w * 0.7, h * 0.89, iron, 'metal')
  box(0.22, 0, -0.04, w * 0.55, h * 0.78, color, 'glow')
  for (const s of sides) {
    box(0.25, s * w * 0.42, 0, 0.24 * w, h, oak)
    box(0.31, s * w * 0.43, h * 0.3, 0.29 * w, 0.11, char)
    box(0.31, s * w * 0.43, -h * 0.35, 0.29 * w, 0.11, char)
    box(0.24, 0, s * h * 0.5, w * 1.14, 0.17, ash, 'stone')
  }
  box(0.29, 0, 0, 0.063, h * 0.89, char)
  box(0.29, 0, h * 0.12, w * 0.71, 0.067, char)
}
function gable(b, x, y, z, w, d, r, paint) {
  const span = w * 0.5 + 0.66,
    len = hypot(span, r)
  for (const s of sides) {
    b.box('roof', paint, x + s * span * 0.5, y + r * 0.5, z, len, 0.34, d + 1.6, 0, -s * Math.atan2(r, span))
    b.box('wood', char, x + s * span, y, z, 0.32, 0.52, d + 1.78)
    const v = z + s * (d / 2 + 0.009)
    b.face('plaster', cream, [
      [x - w / 2, y, v],
      [x + w / 2, y, v],
      [x, y + r, v],
    ])
    b.box('wood', char, x, y + r * 0.5, v, 0.34, r, 0.27)
    for (const k of sides) {
      b.beam('wood', oak, x + k * span, y, v + s * 0.8, x, y + r, v + s * 0.8, 0.32)
      b.beam('wood', char, x + k * span * 0.6, y, v, x, y + r * 0.67, v, 0.25)
      b.box('metal', iron, x + k * span * 0.36, y + 0.22 * r, v, 1.14, r * 0.33, 0.36)
      b.box('glow', ember, x + k * span * 0.36, y + 0.22 * r, v + s * 0.19, 0.68, r * 0.29, 0.09)
    }
  }
  b.box('metal', gilt, x, y + r + 0.05, z, 0.41, 0.42, d + 1.74)
  b.box('stone', ash, x - w * 0.21, y + r * 0.74, z - d * 0.31, 1.24, r * 0.92, 1.46)
  b.box('stone', iron, x - w * 0.21, y + r * 1.2, z - d * 0.31, 1.47, 0.38, 1.66)
}
function spire(b, x, y, z, r, paint, anchors) {
  const bottom = y
  b.drum('metal', iron, x, y + 0.48, z, r * 1.19, r * 0.98, 0.96, 12)
  b.drum('wood', oak, x, y + 1.1, z, r * 0.82, r, 1.12, 12)
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6
    b.drum('wood', char, x + r * 0.91 * cos(a), y + 2.6, z + r * 0.91 * sin(a), 0.21, 0.31, 3.8, 6)
    b.box(
      'glow',
      paint === teal ? turquoise : ember,
      x + r * 0.78 * cos(a),
      y + 2.7,
      z + r * 0.78 * sin(a),
      r * 0.32,
      2.4,
      0.15,
      PI / 2 - a,
    )
  }
  y += 4.4
  b.drum('metal', gilt, x, y, z, 1.18 * r, 1.06 * r, 0.49, 12)
  b.drum('roof', paint, x, y + 0.29 * r, z, 0.67 * r, 1.28 * r, 0.57 * r, 12)
  b.drum('metal', paint, x, y + 1.38 * r, z, 0.06 * r, 0.72 * r, 1.69 * r, 12)
  b.drum('metal', gilt, x, y + 0.63 * r, z, 0.69 * r, 0.75 * r, 0.19, 12)
  b.drum('metal', gilt, x, y + 2.53 * r, z, 0.037, 0.32, 0.95 * r, 8)
  b.sphere('metal', gilt, x, y + 2.25 * r, z, 0.09 * r)
  anchors.push([x, bottom + 4.4 + 2.76 * r, z, r * 1.58])
}
export function guildhall(b, lot, anchors) {
  const [x, z, w, d, h] = lot,
    y = grade(z)
  const loft = z < 0,
    tower = h >= 14,
    trim = loft ? teal : red
  const paint = tower ? (loft ? teal : 0x864128) : loft ? 0x4a7473 : 0x98472a
  const floors = tower ? 4 : h >= 11 ? 3 : 2
  const level = h / floors
  const face = -Math.sign(x)
  b.footprint(x, z, w + 0.96, d + 0.96)
  b.box('stone', ash, x, y + level * 0.5 - 0.71, z, w, level + 1.42, d)
  b.box('plaster', loft ? 0xe2dac0 : 0xedc494, x, y + (h + level) * 0.5, z, w + 0.13, h - level, d + 0.13)
  for (let i = 0; i <= floors; i++) {
    const v = y + level * i
    b.box(i ? 'wood' : 'stone', i ? char : iron, x, v + 0.09, z, w + 0.62, i ? 0.33 : 0.69, d + 0.63)
    if (i === floors) b.box('metal', gilt, x, v - 0.21, z, w + 0.51, 0.12, d + 0.48)
  }
  for (const s of sides) {
    const u = x + s * (w / 2 + 0.067)
    for (const k of sides) {
      const v = z + k * d * 0.489
      b.box('wood', char, u, y + h * 0.51, v, 0.49, h, 0.53)
      for (let i = 1; i < floors; i++) {
        const a = y + level * i
        b.beam('wood', oak, u, a, v, u, a + level, v - k * d * 0.21, 0.28)
        b.beam('wood', char, u, a, v, u - s * w * 0.21, a + level, v, 0.29)
      }
    }
    const v = z + s * (d / 2 + 0.1)
    for (let i = -1; i <= 1; i++) {
      const px = x + i * w * 0.25
      b.box('wood', char, px, y + (h + level) * 0.5, v, 0.26, h - level, 0.3)
      for (let j = 1; j < floors; j++) {
        const a = y + (j + 0.53) * level,
          u = px + w * 0.116
        b.box('wood', char, u, a, v, 1.6, 0.69 * level, 0.29)
        b.box('glow', loft && i === 0 ? turquoise : ember, u, a, v + s * 0.17, 0.87, 0.54 * level, 0.1)
        b.box('metal', iron, u, a, v + s * 0.26, 0.08, 0.54 * level, 0.09)
      }
    }
    if (s !== face) continue
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < floors; j++) {
        if (j === 0 && i === 0) continue
        windowBay(
          b,
          u,
          y + (j + 0.54) * level,
          z + i * d * 0.264,
          1.64,
          0.58 * level,
          s,
          j % 2 || !loft ? ember : turquoise,
        )
      }
    b.box('wood', char, u, y + 1.63, z, 0.47, 3.35, 2.16)
    b.box('wood', oak, u + s * 0.29, y + 1.53, z, 0.13, 3, 1.68)
    for (const k of sides) {
      b.box('metal', iron, u + s * 0.39, y + 1.48 + k * 0.82, z, 0.09, 0.19, 1.66)
      b.beam('wood', char, u, y + 2.3, z + k * 1.19, u + s * 1.56, y + 3.1, z + k * 1.19, 0.18)
    }
    b.box('roof', paint, u + s * 0.96, y + 3.53, z, 2.47, 0.26, 3.56, 0, -s * 0.27)
    if (loft) {
      // The lofts suspend their canvas from roof irons while the cuts
      // dry. The hems lift over the public walk and catch the warm light.
      const k = z % 3 === 0 ? red : teal
      const post = u + s * 0.61
      const reach = Math.min(5.5, d * 0.37)
      b.beam('wood', char, post, y + h + 0.28, z, post, y + h + 4, z, 0.18)
      b.beam('metal', gilt, post, y + h + 3.4, z, post + s * reach, y + h - 3.1, z, 0.14)
      sail(b, post, y + Math.max(4, h - 4), z, s * reach, 7.6, 1.44, k)
    }
    if (!tower) {
      b.box('cloth', trim, u + s * 0.56, y + level + 0.24, z + 2.43, 0.97, 0.94, 0.13)
      b.box('metal', gilt, u + s * 0.56, y + level + 0.84, z + 2.43, 1.18, 0.09, 0.12)
    }
  }
  if (tower) spire(b, x, y + h, z, min(w, d) * 0.455, paint, anchors)
  else gable(b, x, y + h, z, w, d, min(w * 0.53, 6.1), paint)
  b.footprint()
}

export function loomTower(b, z, anchors) {
  const y = grade(z),
    color = z < 0 ? teal : red
  const tram = z === 625 || z === -305
  const h = tram ? 13.5 : 9
  for (const s of sides) {
    const x = s * 6.8
    b.drum('stone', ash, x, y + 0.8, z, 0.8, 1.07, 1.64, 8)
    b.drum('wood', char, x, y + h * 0.5, z, 0.49, 0.73, h, 8)
    for (const j of [1.71, 2.24, h - 0.75, h - 0.14]) b.drum('metal', gilt, x, y + j, z, 0.71, 0.83, 0.26, 8)
    b.drum('metal', iron, x, y + h + 0.76, z, 0, 0.79, 1.63, 8)
    b.beam('wood', oak, x, y + 3.4, z, s * 2.85, y + 7.13, z, 0.44)
    b.beam('wood', char, x, y + 4.76, z, s * 3.94, y + 7.11, z, 0.41)
    b.box('cloth', color, x + s * 1.4, y + 5.23, z, 2.12, 4, 0.09)
    b.box('metal', gilt, x + s * 1.4, y + 3.41, z, 2.17, 0.23, 0.14)
    b.box('wood', char, x + s * 1.55, y + 7.14, z, 3.1, 0.29, 0.26)
    anchors.push([x, y + h + 0.48, z, tram ? 7 : 4.7])
    if (tram) sail(b, x, y + 7.69, z, s * 6.27, 5.5, 1.65, color)
    lantern(b, x - s * 0.78, y + 3.41, z + 0.36)
  }
  b.box('wood', char, 0, y + 7.3, z, 14, 0.68, 0.94)
  for (const s of sides) b.box('metal', gilt, 0, y + 7.3 + s * 0.34, z, 14, 0.13, 0.98)
  if (tram) {
    b.box('wood', oak, 0, y + 12.08, z, 14, 0.51, 0.5)
    b.box('wood', char, 0, y + 8.77, z, 4.7, 1.45, 3.36)
    for (const s of sides) {
      b.beam('metal', gilt, s * 2.28, y + 9.32, z, s * 1.41, y + 12.38, z, 0.18)
      wheel(b, s * 1.34, y + 12.22, z + 0.45, 0.88, turquoise)
    }
    sail(b, 0, y + 9.32, z + 1.72, 3, 2.62, 0.65, teal)
  } else {
    for (const s of sides) b.beam('wood', oak, s * 6.76, y + 7.64, z, 0, y + 10.66, z, 0.38)
    wheel(b, 0, y + 8.76, z + 0.2, 1.55, ember)
  }
}

export function windmill(b, r) {
  b.pipe('metal', gilt, 0, 0, -2.14, 0, 0, 0.47, 0.71)
  b.sphere('metal', gilt, 0, 0, 0.48, 0.69)
  for (let i = 0; i < 6; i++) {
    const angle = (i * PI) / 3
    const at = (d, w, v) => [r * (d * cos(angle) - w * sin(angle)), r * (d * sin(angle) + w * cos(angle)), v]
    b.beam('wood', char, 0, 0, 0, ...at(1, 0, 0), 0.21)
    for (let j = 0; j < 4; j++) {
      const a = 0.27 + 0.17 * j,
        c = a + 0.17
      b.face('cloth', j === 3 ? red : cream, [
        at(a, 0, 0),
        at(c, 0, 0),
        at(c, c * 0.23, 0.66),
        at(a, a * 0.23, 0.66),
      ])
      b.beam('wood', oak, ...at(a, 0, 0), ...at(a, a * 0.23, 0.66), 0.085)
    }
  }
}
