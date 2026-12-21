import { skiffModel } from '../lethra/lethra-instruments.js'
import { skiff } from '../lethra/lethra-plan.js'
import { NORTH } from './norrveil-plan.js'
import { fjordHeight, northLots, lamps } from './norrveil-obstacles.js'
import { stream } from '../../world/grove.js'
import {
  compass,
  lightbox,
  doorway,
  sides,
  brass,
  timber,
  ink,
  slate,
  rime,
  silver,
  amber,
  polar,
} from './norrveil-masonry.js'

const { PI, cos, sin, hypot, atan2, abs } = Math
const floor = (x, z) => fjordHeight(x + NORTH, z)

function lattice(b, x, y, z, side, front, tint) {
  const at = (m, c, h, u, v, w, d, a) =>
    b.box(m, c, x + side * v + u * front, y + h, z + front * v + u * side, side ? d : w, a, side ? w : d)
  at('wood', timber, 0, 0, 0.06, 1.44, 0.2, 2.17)
  at('glow', tint, 0, 0, 0.165, 1.03, 0.04, 1.78)
  at('wood', ink, 0, 0, 0.21, 0.13, 0.12, 1.84)
  at('wood', timber, 0.28, 0, 0.22, 1.13, 0.14, 0.12)
  at('stone', rime, -1.03, 0, 0.19, 1.65, 0.53, 0.17)
}

function steeple(b, x, y, z, r, h, tint) {
  const tier = (m, c, v, a, d, k) => b.drum(m, c, x, y + h * v, z, r * a, r * d, h * k, 8, PI / 8)
  tier('stone', slate, 0.21, 0.82, 1, 0.48)
  tier('stone', silver, 0.46, 1.09, 0.82, 0.078)
  tier('glow', tint, 0.56, 0.63, 0.63, 0.145)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    b.drum(
      'metal',
      brass,
      x + r * 0.81 * sin(a),
      y + h * 0.56,
      z + r * 0.81 * cos(a),
      r * 0.105,
      r * 0.115,
      h * 0.18,
      5,
    )
  }
  if (r > 1.3)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      const u = x + r * 0.75 * sin(a),
        v = z + r * 0.75 * cos(a)
      const U = x + r * 0.92 * sin(a),
        V = z + r * 0.92 * cos(a)
      b.beam('metal', brass, U, y + h * 0.06, V, u, y + h * 0.45, v, 0.111)
      b.beam('metal', brass, u, y + h * 0.85, v, x, y + h, z, 0.069)
      b.box('metal', brass, u, y + h * 0.62, v, 0.31, 0.31, 0.37, 0, 0.785)
    }
  tier('roof', ink, 0.68, 0.73, 1.32, 0.11)
  tier('dark', rime, 0.73, 0.68, 0.79, 0.026)
  tier('roof', 0x234055, 0.865, 0.015, 0.69, 0.27)
  tier('metal', brass, 1, 0.021, 0.065, 0.114)
  b.sphere('glow', tint, x, y + h * 1.04, z, r * 0.087)
}

function roof(b, x, y, z, w, d, tint, random) {
  const pitch = w * (0.46 + 0.2 * random()),
    slope = atan2(pitch, w / 2)
  const length = hypot(pitch, w / 2)
  for (const s of sides) {
    const end = z + (s * d) / 2
    b.face('wood', 0x966158, [
      [x - w / 2, y, end],
      [x + w / 2, y, end],
      [x, y + pitch, end],
    ])
    b.box('roof', slate, x + (s * w) / 4, y + pitch / 2, z, length + 1.53, 0.376, d + 1.57, 0, -s * slope)
    b.box(
      'dark',
      0xe9f3ff,
      x + (s * w) / 4,
      y + 0.275 + pitch / 2,
      z,
      length + 1.53,
      0.32,
      d + 1.42,
      0,
      -s * slope,
    )
    b.box('wood', timber, x + s * (w / 2 + 0.5), y - 0.5, z, 0.34, 0.54, d + 1.7)
    for (let j = 0; j < 12; j++) {
      b.drum(
        'dark',
        0xb7e6ed,
        x + s * (w / 2 + 0.56),
        y - 1,
        z + d * (random() - 0.5),
        0.09,
        0.002,
        0.61 + random() * 0.72,
        5,
      )
    }
    for (const a of sides) {
      const zz = end + 0.81 * s
      b.beam('wood', timber, x + a * (w / 2 + 0.81), y - 0.74, zz, x - a * 0.71, y + pitch + 0.71, zz, 0.37)
      b.beam(
        'metal',
        brass,
        x + a * (w / 2 + 0.8),
        y - 0.71,
        zz + s * 0.22,
        x - a * 0.75,
        y + pitch + 0.75,
        zz + s * 0.22,
        0.08,
      )
      b.beam(
        'wood',
        timber,
        x + a * w * 0.43,
        y + 0.071,
        end + s * 0.091,
        x,
        y + pitch * 0.45,
        end + s * 0.091,
        0.24,
      )
    }
    b.box('wood', timber, x, y + pitch * 0.45, end, 0.29, pitch * 0.9, 0.4)
    b.box('metal', brass, x, y + pitch * 0.52, end + s * 0.22, 1.34, 1.34, 0.14, 0, 0.785)
    b.box('glow', tint, x, y + pitch * 0.52, end + s * 0.31, 0.81, 0.81, 0.11, 0, 0.785)
    b.beam(
      'wood',
      timber,
      x,
      y + pitch,
      z + s * (d / 2 - 1),
      x,
      y + pitch + 1.09,
      z + s * (d / 2 + 1.65),
      0.37,
    )
    b.sphere('metal', brass, x, y + pitch + 1.07, z + s * (d / 2 + 1.65), 0.24)
  }
  b.box('wood', timber, x, y + pitch + 0.23, z, 0.41, 0.42, d + 2.2)
  const u = x + w * 0.29,
    v = z - d * 0.19
  b.box('stone', 0x987469, u, y + pitch * 0.55, v, 1.17, pitch + 0.6, 1.05)
  b.box('stone', rime, u, y + pitch * 1.05 + 0.31, v, 1.36, 0.26, 1.26)
}

function hall(b, [x, z, w, d, h], random) {
  const y = floor(x, z),
    front = z + d / 2,
    peak = y + h
  const keep = z < -69,
    town = z < 0
  const tint = town && x > 0 ? polar : amber
  const trim = town ? slate : timber
  const wall = town ? 0x8792a2 : random() > 0.5 ? 0xaa6251 : 0x9e886e
  b.footprint(x, z, w, d)
  b.box(town ? 'stone' : 'wood', wall, x, y + h / 2 - 0.49, z, w, h + 0.97, d)
  b.box('stone', 0x68616a, x, y + 0.28, z, w + 0.36, 1.04, d + 0.36)
  const levels = keep ? 3 : h > 6 ? 2 : 1
  for (let level = 0; level < levels; level++) {
    const a = y + (level * h) / levels
    b.box(town ? 'stone' : 'wood', trim, x, a + 0.8, z, w + 0.49, 0.36, d + 0.49)
    for (const s of sides) {
      for (const q of sides) {
        lattice(b, x + (s * w) / 2, a + 2.24, z + q * d * 0.246, s, 0, tint)
        lattice(b, x + q * w * 0.319, a + 2.24, z + (s * d) / 2, 0, s, tint)
      }
      if (level || s < 0) lattice(b, x, a + 2.24, z + (s * d) / 2, 0, s, tint)
    }
  }
  b.box('wood', trim, x, peak - 0.03, z, w + 0.87, 0.45, d + 0.87)
  for (const s of sides) {
    if (!town)
      for (const r of sides) {
        const U = x + r * w * 0.185
        const top = y + 3.46
        b.box('wood', timber, U, y + h * 0.5, z + s * d * 0.496, 0.21, h, 0.28)
        b.beam('wood', timber, U, top, z + s * d * 0.5, x + r * w * 0.44, y + h, z + s * d * 0.5, 0.204)
        b.beam(
          'wood',
          timber,
          x + s * w * 0.5,
          y + 1,
          z + r * d * 0.075,
          x + s * w * 0.5,
          y + 3.86,
          z + r * d * 0.19,
          0.22,
        )
      }
    for (const q of sides) {
      const u = x + q * w * 0.49,
        v = z + s * d * 0.49
      b.box(town ? 'stone' : 'wood', trim, u, y + h / 2, v, 0.68, h, 0.68)
      b.box('metal', brass, u, peak - 0.86, v, 0.71, 0.18, 0.71)
      if (town) steeple(b, u, peak - 2, v, keep ? 1.86 : 1.04, keep ? 18 : 8, tint)
      else b.beam('wood', trim, u, y + h - 2.42, v, u + q * 1.02, peak, v, 0.35)
    }
  }
  if (keep) {
    steeple(b, x, peak - 2, z, w * 0.41, abs(x) > 1 ? 27 : 33, tint)
    b.box('dark', rime, x, peak + 0.35, z, w + 1, 0.32, d + 1)
    compass(b, x, peak - 3.1, front + 0.51, 2.4, tint, false, 'glow')
    for (const s of sides) {
      const u = x + s * (w * 0.267)
      b.box('stone', slate, u, y + h * 0.51, front + 0.19, 1.61, h * 1.04, 1.37)
      b.box('cloth', 0x84273c, u, y + h * 0.59, front + 0.91, 1.34, h * 0.68, 0.1)
      compass(b, u, y + h * 0.57, front + 0.99, 0.65, brass)
      lightbox(b, x + s * 3.1, y + 3.2, front + 1.04, tint)
    }
  } else roof(b, x, peak, z, w, d, tint, random)
  doorway(b, x, y, front + 0.15, keep ? 2.36 : 1.21, tint)
  b.footprint()
}

function strand(b, x, y, z, U, Y, Z, dip) {
  const p = (t) => [x + (U - x) * t, y + (Y - y) * t - 4 * t * (1 - t) * dip, z + (Z - z) * t]
  for (let i = 1; i <= 16; i++) {
    b.beam('dark', timber, ...p((i - 1) / 16), ...p(i / 16), 0.037)
    if (i % 4 === 2) {
      const [u, h, v] = p(i / 16)
      b.beam('metal', brass, u, h, v, u, h - 0.46, v, 0.025)
      lightbox(b, u, h - 0.83, v, amber, false)
    }
  }
}

// The hull follows a narrowing, rising bow. Two curved square sails are
// stitched from gores to catch the light independently of camera angle.
function icebreaker(b) {
  const z = 91
  // The lens can land between the raised sails in tactical view. Give the
  // rigging one cutaway footprint that ends just seaward of the player.
  b.footprint(0, z, 37, 15.2)
  function section(i, s, level) {
    const t = i / 8
    return [t * 14, 1.43 + level + 2.77 * t ** 6, z + s * (1 + 0.068 * level) * 4.5 * (1 - t ** 4)]
  }
  for (let i = -8; i < 8; i++) {
    b.face('wood', 0x75554b, [
      section(i, -1, 1),
      section(i + 1, -1, 1),
      section(i + 1, 1, 1),
      section(i, 1, 1),
    ])
    for (const s of sides) {
      b.face('wood', timber, [
        section(i, s, 1),
        section(i + 1, s, 1),
        section(i + 1, s, -4),
        section(i, s, -4),
      ])
      b.beam('metal', brass, ...section(i, s, 1), ...section(i + 1, s, 1), 0.29)
      b.beam('metal', slate, ...section(i, s, 0), ...section(i + 1, s, 0), 0.24)
      for (const h of [-0.6, -1.2, -1.8])
        b.beam('wood', 0x84584a, ...section(i, s, h), ...section(i + 1, s, h), 0.086)
      const [x, y, v] = section(i, s, 0.5)
      b.beam('wood', timber, ...section(i, s, 1), ...section(i, s, 1.67), 0.16)
      b.beam('metal', brass, ...section(i, s, 1.67), ...section(i + 1, s, 1.67), 0.1)
      if (abs(i) > 1 && abs(i) < 7) {
        b.sphere('metal', brass, x, y, v + s * 0.27, 0.73, 0.73, 0.19, true)
        b.sphere('wood', i % 2 ? 0x9d2834 : 0x214461, x, y, v + s * 0.35, 0.63, 0.63, 0.16, true)
        b.sphere('metal', silver, x, y, v + s * 0.47, 0.226, 0.226, 0.16, true)
      }
    }
  }
  for (const x of [-5, 5]) {
    const peak = x > 0 ? 17 : 14
    b.drum('wood', timber, x, peak / 2, z, 0.17, 0.41, peak)
    b.beam('wood', timber, x - 4.9, peak - 1, z, x + 4.9, peak - 1, z, 0.23)
    for (const s of sides) b.beam('wood', ink, x, peak, z, x + s * 6, 2.51, z + 2, 0.055)
    const p = (u, v) => [x + u, peak - 1 - v * 8, z - 0.18 - 1.6 * sin(v * PI)]
    for (let i = -4; i < 4; i++)
      for (let j = 0; j < 7; j++) {
        const a = j / 7,
          c = (j + 1) / 7
        b.face('cloth', i % 2 === 0 ? 0x8c2836 : 0x651e30, [p(i, a), p(i, c), p(i + 1, c), p(i + 1, a)])
      }
    for (const s of sides) {
      b.beam('metal', brass, x + s * 4, peak - 9, z - 0.21, x + s * 7, 3.55, z - 2, 0.048)
      b.beam('wood', ink, x + s * 4.86, peak - 1, z, x + s * 6.37, 3.21, z - 2, 0.046)
      b.beam('metal', brass, x + s * 4.86, peak - 1, z, x, peak, z, 0.044)
      b.beam('wood', ink, x, peak, z, x + s * 10, 3.04, z, 0.062)
      for (let j = 0; j < 7; j++) {
        const a = j / 7,
          c = (j + 1) / 7
        b.beam('metal', brass, ...p(s * 4, a), ...p(s * 4, c), 0.094)
      }
    }
    compass(b, x, peak - 5, z - 1.9, 2.72, brass)
  }
  for (const s of sides) {
    b.beam('wood', timber, 14 * s, 4.63, z, 15.46 * s, 8.35, z, 0.63)
    lightbox(b, 15.46 * s, 8.65, z)
  }
  b.footprint()
  b.box('wood', 0x824e3f, 0, 1.97, 85, 4, 0.21, 4.52, 0, 0, -0.17)
  for (const s of sides) {
    b.beam('wood', timber, s * 2, 1.69, 83, s * 2, 3.17, 83, 0.144)
    b.beam('metal', brass, s * 2, 3.17, 83, s * 2, 3.32, 87, 0.11)
    lightbox(b, s * 2, 3.45, 83, amber)
  }
  b.box('wood', 0xa57250, 0, 1.61, 80, 7.8, 0.22, 7.2)
  for (let i = 0; i < 4; i++)
    for (const s of sides) b.drum('wood', timber, s * 3.8, 1.41, 76 + 2.58 * i, 0.19, 0.24, 2.36)
}

export function ports(piece) {
  const random = stream(83017)
  return [false, true].map((town) =>
    piece((b) => {
      for (const lot of northLots) if (lot[1] < 0 === town) hall(b, lot, random)
      if (!town) icebreaker(b)
      else skiffModel(b, skiff.x - NORTH, fjordHeight(skiff.x, skiff.z), skiff.z)
      for (const [x, z] of lamps) {
        if (z < 0 !== town) continue
        const s = x > 0 ? -1 : 1,
          y = floor(x, z)
        b.drum('stone', slate, x, y + 0.39, z, 0.36, 0.53, 0.91, 8)
        b.drum('wood', timber, x, y + 2.19, z, 0.106, 0.19, 4.63, 8)
        b.box('wood', timber, x + 0.5 * s, y + 3.63, z, 1.53, 0.17, 0.21)
        b.beam('metal', brass, x, y + 2.62, z, x + 1.09 * s, y + 3.63, z, 0.08)
        b.box('metal', brass, x + 1.16 * s, y + 3.38, z, 0.027, 0.42, 0.04)
        lightbox(b, x + 1.16 * s, y + 2.86, z, amber)
        if (s > 0 && abs(x) < 9) strand(b, x, y + 4.25, z, -x, y + 4.25, z, 0.53)
      }
    }),
  )
}
