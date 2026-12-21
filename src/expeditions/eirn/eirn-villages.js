import { stream } from '../../render/world/grove.js'
import { cottages, beacon } from './eirn-obstacles.js'
import { EIRN, shoreHeight } from './eirn-plan.js'
import { rope } from './eirn-vessels.js'

const { PI, sin, cos } = Math
const iron = 0x343238,
  timber = 0x563925,
  oak = 0xa77853,
  gilt = 0xc18a4d,
  fire = 0xffac47
const wall = 0x8c938b,
  mortar = 0xb3ada0
const signs = [-1, 1]
const floor = (x, z) => shoreHeight(EIRN + x, z)
const circle = 2 * PI

// Rotate a cottage around its doorway axis before batching the whole street.
// This keeps windows, nets and framing in the same cutaway as the roof.
function turn(b, x, z, a) {
  const local = (u, y, v) => [x + cos(a) * u + sin(a) * v, y, z + cos(a) * v - sin(a) * u]
  return {
    box: (m, c, u, y, v, w, h, d, r = 0, ...rest) => b.box(m, c, ...local(u, y, v), w, h, d, r + a, ...rest),
    beam: (m, c, u, y, v, U, Y, V, ...rest) => b.beam(m, c, ...local(u, y, v), ...local(U, Y, V), ...rest),
    face: (m, c, pts) =>
      b.face(
        m,
        c,
        pts.map((p) => local(...p)),
      ),
    light: (u, y, v, ...rest) => b.light(...local(u, y, v), ...rest),
  }
}

function cottage(b, { x, z, w, d, facing, upper, stilts }, i) {
  b.footprint(x, z, ...(facing % 2 ? [d, w] : [w, d]))
  const { box, face, beam, light } = turn(b, x, z, facing * PI * 0.5)
  const base = 1.27 + (stilts ? 0.31 : 0)
  const half = w * 0.5,
    front = d * 0.5
  const eave = base + (upper ? 5.12 : 3.26),
    peak = eave + half * (0.73 + (i % 3) * 0.11)
  const tile = stilts ? 0x7d4942 : [0x434d5b, 0x646e69, 0x534959][i % 3]
  const stain = stilts ? 0x337771 : 0x762f25
  const plaster = stilts ? 0x82a8a4 : [0xd4c19b, 0xc3bbab, 0xc9a887][i % 3]
  if (stilts) {
    for (const s of signs)
      for (const u of [-1, 0, 1])
        box('wood', timber, (half - 0.24) * u, 0.3, s * (front - 0.25), 0.38, 2.4, 0.38)
    box('wood', oak, 0, base - 0.17, 0, w + 0.65, 0.32, d + 0.68)
  } else box('stone', wall, 0, 0.4, 0, w + 0.13, 1.87, d + 0.13)
  box(stilts ? 'wood' : 'plaster', plaster, 0, (base + eave) / 2, 0, w, eave - base, d)
  const roof = peak - eave
  const pitch = Math.atan2(roof, half)
  for (const s of signs) {
    const f = s * front
    face('plaster', plaster, [
      [-half, eave, f],
      [half, eave, f],
      [0, peak, f],
    ])
    box('wood', timber, 0, eave, f, w + 0.3, 0.23, 0.26)
    box('wood', timber, 0, base + 0.14, f, w + 0.3, 0.22, 0.26)
    if (upper) box('wood', oak, 0, base + 2.89, f, w + 0.25, 0.24, 0.21)
    box('wood', timber, 0, eave + roof * 0.5, f, 0.28, roof, 0.2)
    box(
      'roof',
      tile,
      (s * (half + 0.36)) / 2,
      (peak + eave - 0.36 * Math.tan(pitch)) / 2,
      0,
      (half + 0.47) / cos(pitch),
      0.22,
      d + 1.15,
      0,
      -s * pitch,
    )
    box('wood', timber, s * (half + 0.38), eave - 0.38 * Math.tan(pitch), 0, 0.19, 0.23, d + 1.28)
    for (const t of signs) {
      beam(
        'wood',
        timber,
        0,
        peak,
        f + s * 0.57,
        t * (half + 0.5),
        eave - 0.5 * Math.tan(pitch),
        f + s * 0.57,
        0.21,
      )
      box('wood', timber, t * half, (base + eave) / 2, f, 0.24, eave - base + 0.34, 0.24)
      beam('wood', oak, t * half * 0.58, eave, f, 0, eave + roof * 0.74, f, 0.14)
      box('wood', timber, t * 1.02, base + 1.38, f, 0.19, 2.9, 0.18)
    }
    const pane = (x, y, z, angle = 0) => {
      const along = cos(angle),
        across = -sin(angle)
      const part = (type, col, o, h, n, w, d, p) =>
        box(type, col, x + along * o - across * n, y + h, z + across * o + along * n, w, d, p, angle)
      part('wood', timber, 0, 0, 0.01, 1.16, 1.44, 0.15)
      part('glow', i % 3 ? 0xffc15b : fire, 0, 0, 0.09, 0.91, 1.18, 0.025)
      part('wood', timber, 0, 0, 0.13, 0.067, 1.27, 0.065)
      for (const q of signs) {
        part('wood', timber, 0, q * 0.18, 0.13, 1, 0.072, 0.077)
        part('wood', stain, q * 0.74, 0, 0.06, 0.36, 1.32, 0.11)
      }
      part('wood', oak, 0, -0.7, 0.1, 1.37, 0.11, 0.29)
    }
    pane(s * (half - 1.09), base + 1.59, front)
    pane(s * half, base + 1.63, 0, s * PI * 0.5)
    pane(0, eave + 0.86, f, s === 1 ? 0 : PI)
    if (upper) {
      pane(s * (half - 1.09), base + 3.99, front)
      pane(s * half, base + 3.98, 0, s * PI * 0.5)
    }
  }
  // Braces, copper gutters and a drip rail break up long weathered gables.
  for (const s of signs) {
    box('metal', 0x6d573f, s * (half + 0.44), eave - 0.44, 0, 0.149, 0.16, d + 1.22)
    box('metal', 0x6d573f, s * (half + 0.21), (eave + base) / 2, -front, 0.13, eave - base, 0.13)
    for (const t of signs) {
      beam('wood', timber, s * half, eave - 0.15, t * front, s * (half - 1.05), eave - 0.96, t * front, 0.142)
      beam('wood', timber, s * half, base + 0.24, t * front, s * half, base + 1.54, t * (front - 0.96), 0.131)
    }
  }
  box('wood', timber, 0, peak + 0.05, 0, 0.28, 0.25, d + 1.25)
  box('stone', mortar, -half * 0.52, peak - 0.23, -front * 0.58, 0.78, 3.21, 0.87)
  box('stone', wall, -half * 0.52, peak + 1.38, -front * 0.58, 0.99, 0.19, 1.03)
  box('wood', timber, 0, base + 1.19, front, 1.74, 2.48, 0.21)
  box('wood', stain, 0, base + 1.16, front + 0.15, 1.48, 2.29, 0.17)
  for (const h of [0.31, 1.93]) box('metal', iron, -0.29, base + h, front + 0.25, 0.9, 0.13, 0.075)
  box('metal', gilt, 0.48, base + 1.11, front + 0.25, 0.13, 0.14, 0.12)
  box('wood', oak, 0, base + 0.07, front + 0.38, 1.88, 0.19, 0.84)
  box('wood', timber, 0, base + 2.64, front + 0.34, 2.37, 0.19, 1.38, 0, 0, 0.21)
  light(0.8, base + 1.68, front + 0.6, fire, 11, 1.25)
  b.footprint()
}

function lighthouse(b) {
  const { box, drum, beam } = b
  b.footprint(beacon.x, beacon.z, 5.4, 5.4)
  const { x, z } = beacon
  drum('stone', wall, x, 1, z, 2.8, 3, 2.64, 12)
  drum('stone', mortar, x, 7.4, z, 1.52, 2.57, 12.88, 12)
  for (const y of [2.2, 2.51, 6, 6.37, 10, 10.36, 13.55]) {
    const r = 2.84 - y * 0.083
    drum('stone', y > 3 ? 0x814636 : wall, x, y, z, r, r + 0.05, 0.32, 12)
  }
  for (let i = 0; i < 9; i++) {
    const a = PI * i * 0.5,
      y = 3.63 + i * 1.12,
      r = 2.64 - 0.08 * y
    box('wood', timber, x + r * sin(a), y, z + r * cos(a), 0.68, 1.27, 0.19, a)
    box('glow', fire, x + (r + 0.11) * sin(a), y, z + (r + 0.11) * cos(a), 0.31, 1.11, 0.07, a)
  }
  drum('stone', wall, x, 13.96, z, 2.53, 1.61, 0.62, 16)
  drum('metal', iron, x, 14.4, z, 2.69, 2.67, 0.27, 16)
  drum('glow', 0xffd26e, x, 15.52, z, 1.22, 1.27, 2.13, 16)
  for (let i = 0; i < 16; i++) {
    const a = (circle * i) / 16,
      na = (circle * (i + 1)) / 16
    beam(
      'metal',
      iron,
      x + 2.42 * sin(a),
      15.39,
      z + 2.42 * cos(a),
      x + 2.42 * sin(na),
      15.39,
      z + 2.42 * cos(na),
      0.09,
    )
    box('metal', iron, x + 2.42 * sin(a), 14.91, z + 2.42 * cos(a), 0.087, 0.97, 0.087)
    box('metal', gilt, x + 1.33 * sin(a), 15.52, z + 1.33 * cos(a), 0.11, 2.4, 0.13)
  }
  drum('metal', iron, x, 16.63, z, 1.82, 1.92, 0.31, 16)
  drum('roof', 0x375661, x, 17.78, z, 0.083, 1.98, 2.36, 16)
  drum('metal', gilt, x, 19.5, z, 0.04, 0.16, 2)
  b.light(x, 15.63, z, 0xffbb60, 61, 8.1)
  b.footprint()
}

// Cork floats, mooring posts, lobster pots and salt-stained herring racks.
function racks(b, x, z) {
  const y = floor(x, z)
  for (const s of signs) b.drum('wood', timber, x + s * 2, y + 1, z, 0.118, 0.16, 2.62, 8)
  const from = [x - 2, y + 2.18, z],
    to = [x + 2, y + 2.18, z]
  rope(b, from, to, 0.38, 0.064)
  for (let i = 0; i <= 12; i++) {
    const u = i / 12
    const px = x + 4 * u - 2,
      py = y + 2.18 - 1.52 * u * (1 - u)
    b.sphere('wood', 0xce8d52, px, py, z, 0.092)
    for (const s of signs) {
      const offset = s * Math.min(1, 2 + Math.min(0, -s * 4 * (u - 0.5)))
      b.beam('wood', 0x917456, px, py, z, px + offset, py - Math.abs(offset) * 1.46, z + 0.21, 0.022)
    }
  }
}
function barrel(b, x, z, y) {
  b.drum('wood', oak, x, y + 0.55, z, 0.413, 0.427, 1.15, 10)
  for (const h of [0.16, 0.87, 1.08]) b.drum('metal', iron, x, y + h, z, 0.44, 0.44, 0.063, 10)
}
function moor(b, x, z) {
  const { box, drum, light } = b
  const y = floor(x, z)
  drum('wood', timber, x, y, z, 0.139, 0.23, 3.74, 8)
  for (let k = 0; k < 4; k++) drum('wood', 0xc2a674, x, y + 1.19 + 0.078 * k, z, 0.181, 0.18, 0.072, 8)
  box('metal', iron, x, y + 2, z, 0.33, 0.13, 0.36)
  box('glow', fire, x, y + 2.21, z, 0.24, 0.31, 0.26)
  drum('metal', iron, x, y + 2.46, z, 0.058, 0.29, 0.26, 6)
  light(x, y + 2.1, z, fire, 16, 2.22)
}
function market(b) {
  const { box, beam, face } = b
  for (const [x, z] of [
    [-5, 49],
    [6, 33],
    [27, 16],
  ]) {
    const y = floor(x, z)
    for (const s of signs) {
      box('wood', timber, x + s * 1.63, y + 1.19, z, 0.12, 2.84, 0.12)
      beam('wood', timber, x + s * 1.65, y + 2.58, z, x + s * 1.65, y + 2.27, z + 1.65, 0.098)
      for (let j = 0; j < 4; j++) {
        const a = x + s * j * 0.41
        face('cloth', j % 2 ? 0xa35032 : 0xdbb87a, [
          [a, y + 2.62, z],
          [a + s * 0.41, y + 2.62, z],
          [a + s * 0.41, y + 2.24, z + 1.7],
          [a, y + 2.24, z + 1.7],
        ])
      }
    }
    box('wood', oak, x, y + 0.46, z + 0.57, 3.25, 0.95, 0.93)
    for (let i = 0; i < 5; i++) {
      const u = x + i * 0.56 - 1.17
      box('wood', timber, u, y + 1.06, z + 0.57, 0.51, 0.22, 0.64)
      for (let k = 0; k < 3; k++)
        b.sphere('metal', 0x9cafad, u + 0.09 * cos(k * 4), y + 1.18, z + 0.38 + k * 0.18, 0.22, 0.057, 0.086)
    }
  }
}

export function portVillage(piece) {
  piece(0, 0, (b) => {
    cottages.forEach((house, i) => cottage(b, house, i))
    lighthouse(b)
    for (const [x, y, z, endX, endY] of [
      [-6, 4.21, 54, 7, 5.46],
      [-7.5, 6.12, 42, 5.5, 4.12],
      [15, 5.21, 24, 27, 5.12],
    ]) {
      const sag = 0.94
      rope(b, [x, y, z], [endX, endY, z], sag, 0.05, 14)
      for (let j = 1; j < 14; j++) {
        const f = j / 14
        const dx = x + (endX - x) * f,
          dy = y + (endY - y) * f - 4 * sag * f * (1 - f)
        if (j % 4 === 0) {
          b.drum('metal', iron, dx, dy - 0.11, z, 0.067, 0.19, 0.22, 6)
          b.drum('glow', fire, dx, dy - 0.36, z, 0.14, 0.13, 0.31, 6)
          b.drum('metal', gilt, dx, dy - 0.53, z, 0.15, 0.07, 0.07, 6)
        } else {
          b.face('cloth', j % 3 === 0 ? 0xc8864c : j % 2 ? 0x2d545b : 0x9c3d2c, [
            [dx - 0.26, dy, z],
            [dx + 0.26, dy, z],
            [dx + 0.17, dy - 0.51, z + 0.11],
          ])
        }
      }
    }
    market(b)
    for (const [x, z] of [
      [-7, 35],
      [11, 47],
      [25, 32],
      [17, 9],
      [-14, 57],
    ])
      racks(b, x, z)
    for (const [x, z] of [
      [-2.8, 57],
      [2.8, 57],
      [-3.4, 44],
      [4, 43],
      [-21, 33],
      [23, 21],
      [14, 15],
      [-3.1, 14],
      [3, -17],
      [-2.8, -28],
    ])
      moor(b, x, z)
    for (const [x, z] of [
      [-4.9, 54],
      [5, 54],
      [7, 47],
      [-6, 44],
      [-6.3, 36],
      [15, 39],
      [25, 14],
      [14, 10],
      [24.8, 23],
      [-22, 31],
    ]) {
      const y = floor(x, z)
      barrel(b, x, z, y)
      barrel(b, x + 0.91, z + 0.46, y)
      b.box('wood', oak, x + 0.22, y + 0.37, z + 1.09, 0.92, 0.89, 0.84, 0.13)
    }
    // The dry centre remains navigable at either extreme of the tide.
    for (const [from, to] of [
      [-35, 12],
      [53, 63],
    ]) {
      for (let z = from; z <= to; z += 0.51) {
        const y = floor(0, z)
        b.box('wood', 0x956e4e, 0, y - 0.067, z, 4 + 0.09 * sin(z * 9), 0.19, 0.486, 0, 0, 0.017 * sin(z))
      }
      for (const s of signs)
        for (let z = from; z < to; z += 4.5) {
          const x = s * 2.15
          b.drum('wood', timber, x, 0.49, z, 0.13, 0.19, 2.4, 8)
          if (z + 4.5 < to) rope(b, [x, 1.61, z], [x, 1.61, z + 4.5], 0.26, 0.051)
        }
    }
  })
}

export function outcrops(piece) {
  piece(0, 0, (b) => {
    const rand = stream(11789)
    // Salt spray weathers the last ranks of offshore stacks into fins.
    for (let i = 0; i < 37; i++) {
      const s = i % 2 ? -1 : 1
      const x = s * (49 + rand() * 22),
        z = 82 - rand() * 179
      const h = 3 + rand() ** 2 * 20
      for (let k = 0; k < 7; k++) {
        const w = 2 + rand() * 5
        b.sphere(
          'stone',
          0x567078,
          x + rand() * 9,
          -2,
          z + rand() * 7,
          w,
          h * (0.45 + 0.56 * rand()),
          w * 0.71,
        )
      }
    }
    for (let i = 0; i < 1250; i++) {
      const x = (rand() - 0.5) * 95,
        z = rand() * 110 - 44
      const y = floor(x, z)
      if (y < -0.18 || Math.abs(x) < 4 || Math.min(...[31, 18, 48].map((a) => Math.abs(a - z))) < 1.6)
        continue
      const r = 0.055 + rand() ** 3 * 0.25
      b.sphere('stone', rand() > 0.51 ? 0x666961 : 0x939789, x, y, z, r, r * 0.49, r * 0.79)
      if (y < 0.37 || rand() < 0.66) continue
      for (let j = 0; j < 7; j++) {
        const a = circle * rand(),
          u = x + 0.18 * cos(a),
          v = z + 0.18 * sin(a),
          h = 0.13 + rand() * 0.46
        b.face('cloth', j < 3 ? 0x77733a : 0xa89358, [
          [u - 0.042, y - 0.03, v],
          [u + 0.11 + h * 0.34, y + h, v + 0.12 * cos(a * 3)],
          [u + 0.042, y - 0.03, v - 0.051],
        ])
      }
    }
  })
}
