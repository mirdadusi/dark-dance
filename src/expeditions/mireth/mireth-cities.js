import { grade } from './mireth-terrain.js'
import { mirethLots, sides, arches, cityPiers } from './mireth-obstacles.js'
import { roots, MIRETH } from './mireth-plan.js'
import {
  lantern,
  ribs,
  copper,
  timber,
  brass,
  mint,
  honey,
  ink,
  reed,
  stone,
  rose,
} from './mireth-lanterns.js'
const { abs, sin, cos, min, PI } = Math
const TAU = 2 * PI

// Each home stands on a corbelled stem. Galleries are open to the
// street below the carved windows. Roofs split into fans like a leaf.
function house(b, [x, z, w, d, h], n) {
  const upper = z < 0,
    y = grade(z),
    r = min(w, d) * 0.47
  const colour = upper ? 0x933727 : 0x256d68
  const light = upper ? 0xd58135 : n % 3 ? 0xe58142 : 0x52cfad
  const shell = upper ? 0x794731 : 0x678881
  const count = h > 14 ? 3 : 2
  b.footprint(x, z, w, d)
  for (const s of sides)
    for (const t of sides) {
      const u = x + w * 0.39 * s,
        v = z + d * 0.39 * t
      b.drum('wood', timber, u, (y - 2) * 0.5, v, 0.42, 0.71, y + 6, 7)
      b.drum('metal', copper, u, y + 0.56, v, 0.53, 0.53, 0.28, 7)
      b.beam('wood', timber, u, y + 1, v, x + w * 0.25 * s, y + 3, z + d * 0.25 * t, 0.38)
    }
  b.box('stone', 0x44483e, x, y + 0.48, z, w - 0.3, 0.95, d - 0.14)
  b.box('wood', timber, x, y + 1.85, z, w * 0.73, 2.1, d * 0.73)
  b.box('wood', 0xa58251, x, y + 2.94, z, w + 0.22, 0.36, d + 0.22)
  b.box('metal', copper, x, y + 2.77, z, w + 0.25, 0.13, d + 0.25)
  const reach = x - Math.sign(x) * w * 0.49
  b.box('cloth', n % 2 ? colour : 0xb9975c, reach, y + 2.58, z, 2.15, 0.12, d * 0.65, 0, Math.sign(x) * 0.25)
  for (let i = 0; i < 4; i++) {
    const start = z + (i - 1.5) * d * 0.149
    b.box('wood', ink, reach, y + 1.13, start, 0.9, 0.57, d * 0.14)
    for (let j = 0; j < 3; j++)
      b.sphere(
        'cloth',
        [0xc03516, 0xffac2f, 0x88aa44, 0x8c3685][i],
        reach,
        y + 1.53,
        start + (j - 1) * 0.32,
        0.23,
        0.22,
        0.21,
      )
  }
  for (const s of sides) {
    b.drum('wood', ink, reach, y + 1.43, z + s * d * 0.33, 0.11, 0.14, 2.7, 7)
    lantern(b, reach, y + 2.22, z + s * d * 0.36, light, 0.66)
  }
  for (let floor = 0; floor < count; floor++) {
    const span = (h - 3) / count,
      H = y + 3 + span * (floor + 0.5)
    b.drum('plaster', shell, x, H, z, r * 0.95, r, span, 10)
    b.drum('wood', ink, x, H + span * 0.43, z, r * 1.11, r * 1.02, 0.37, 10)
    b.drum('metal', brass, x, H + span * 0.43, z, r * 1.14, r * 1.14, 0.067, 10)
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10
      const window = (type, c, dx, dy, dz, width, height, depth) => {
        b.box(
          type,
          c,
          x + sin(a) * (r * 0.942 + dz) + cos(a) * dx,
          H + dy,
          z + cos(a) * (r * 0.942 + dz) - sin(a) * dx,
          width,
          height,
          depth,
          a,
        )
      }
      window('wood', timber, 0, 0, 0, r * 0.5, span * 0.7, 0.21)
      window('glow', light, 0, 0, 0.115, r * 0.35, span * 0.58, 0.07)
      window('metal', copper, 0, 0, 0.17, 0.12, span * 0.61, 0.067)
      for (const s of sides) window('wood', timber, 0, s * 0.14 * span, 0.21, r * 0.4, 0.086, 0.07)
    }
  }
  const base = y + h,
    peak = base + 1.54 * r
  b.drum('roof', colour, x, base + r * 0.24, z, r * 0.63, r * 1.34, r * 0.54, 10)
  b.drum('roof', ink, x, base + r * 0.96, z, r * 0.08, r * 0.665, r * 1.1, 10)
  b.drum('metal', brass, x, base + 0.05, z, r * 1.31, r * 1.34, 0.19, 10)
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) * TAU) / 10
    const u = sin(a) * r,
      v = cos(a) * r
    b.beam(
      'metal',
      copper,
      x + u * 1.39,
      base,
      z + v * 1.39,
      x + u * 0.64,
      base + 0.52 * r,
      z + v * 0.64,
      0.13,
    )
    b.beam('metal', brass, x + u * 0.64, base + 0.52 * r, z + v * 0.64, x, peak + r * 0.12, z, 0.086)
  }
  b.drum('metal', brass, x, peak + 0.51, z, 0.04, 0.16, 2.6, 8)
  b.sphere('glow', light, x, peak + 0.71, z, 0.28, 0.61, 0.28)
  if (upper) {
    // Crown the living market with lifted fans and hanging votives.
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10
      const dx = sin(a) * r,
        dz = cos(a) * r,
        X = x + dx * 1.47,
        Z = z + dz * 1.47
      b.beam('wood', timber, x + dx * 0.53, base - 3, z + dz * 0.53, X, base + 1.23, Z, 0.51)
      b.beam('metal', brass, X, base + 1.23, Z, X, base - 2.59, Z, 0.053)
      lantern(b, X, base - 2.67, Z, honey, 1.04)
      b.face('cloth', i % 2 ? 0xa24628 : 0x692a32, [
        [x + dx * 0.51, base + r * 0.87, z + dz * 0.51],
        [x + dx + cos(a) * r * 0.31, base + 0.84, z + dz - sin(a) * r * 0.31],
        [X, base + 1.23, Z],
        [x + dx - cos(a) * r * 0.31, base + 0.84, z + dz + sin(a) * r * 0.31],
      ])
    }
  }
  b.footprint()
}

function gate(b, x, y, z, market, upper) {
  const size = market ? 5.45 : 4.15,
    h = market ? 8 : 12
  const colour = upper ? rose : reed
  for (const s of sides) {
    const a = x + s * size
    b.drum('stone', 0x645f52, a, y + 2, z, 0.49, 0.79, 4, 8)
    for (let i = 0; i < 4; i++)
      b.drum('metal', i % 2 ? brass : copper, a, y + 0.35 + i * 0.98, z, 0.59, 0.65, 0.23, 8)
    b.beam('wood', timber, a, y + 1.65, z, x + s * (size - 2.21), y + 5.69, z, 0.42)
    b.beam('metal', brass, a, y + 4.66, z, x + s * (size - 1.5), y + 4.66, z, 0.14)
    lantern(b, x + s * (size - 1.42), y + 3.99, z, upper ? honey : mint, 1.31, true)
    b.box('banner', colour, a + s * 0.91, y + 2.61, z, 1.24, 4.87, 0.08)
    for (let i = 0; i < 3; i++) b.box('metal', brass, a + s * 0.91, y + 0.37 + i * 0.16, z, 1.25, 0.069, 0.12)
  }
  ribs(b, x, y + 3.89, z, size, h - 3.89, 0.71, 0xa78365, 'wood')
  ribs(b, x, y + 3.89, z + 0.44, size, h - 3.89, 0.13, brass)
  ribs(b, x, y + 3.89, z + 0.55, size - 0.76, h - 5, 0.084, copper)
  if (market && upper) {
    for (let q = 0; q < 8; q++) {
      const X = x + (q - 3.5) * 1.17,
        H = y + h * 0.76 + Math.pow(abs(X - x) / 4.3, 1.71)
      b.beam('metal', brass, X, y + h + 0.18, z, X, H - 0.18, z, 0.067)
      b.box('cloth', q % 2 ? rose : 0xefa234, X, H + 0.37, z, 0.84, 1.41, 0.096)
      b.sphere('glow', honey, X, H - 0.54, z, 0.14, 0.27, 0.15)
    }
    b.beam('wood', timber, x - 5.3, y + h + 0.25, z, x + 5.3, y + h + 0.25, z, 0.58)
  }
  b.box('metal', brass, x, y + h, z, 0.69, 0.69, 0.69, 0, PI * 0.25)
  b.drum('metal', copper, x, y + h + 1.65, z, 0, 0.33, 3.8, 8)
  if (!market) {
    for (let q = 1; q <= 4; q++) {
      const radius = size - q * 0.14,
        base = y + 3.9
      ribs(b, x, base, z - q * 2, radius, h - 4, 0.68, stone, 'stone')
      b.box('stone', stone, x, y - 0.22 - q * 0.14, z - q * 2, 2 * radius, 0.4, 1.89, 0, 0, -0.28)
    }
    b.box('stone', ink, x, y + 2.1, z - 8, 8.2, 9, 0.52)
    b.box('glow', upper ? honey : mint, x, y + 2.1, z - 7.7, 4.28, 5, 0.25)
    for (let i = -3; i <= 3; i++) b.box('metal', ink, x + i * 0.59, y + 2.25, z - 7.41, 0.2, 5.75, 0.3)
  }
}

function shrine(b, x, z) {
  const y = grade(z)
  b.box('wood', timber, x, y + 0.58, z, 3.7, 1.1, 1.62)
  b.box('metal', brass, x, y + 1.14, z, 3.92, 0.1, 1.74)
  b.box('cloth', 0xefe1a4, x, y + 1.23, z, 2.63, 0.085, 1.54, 0, 0, 0.17)
  for (let i = -3; i <= 3; i++) b.box('wood', ink, x + i * 0.28, y + 1.294, z, 0.064, 0.033, 0.82, 0, 0, 0.17)
  for (const s of sides) lantern(b, x + s * 1.69, y + 1.6, z, honey, 0.7, true)
}

function gondola(b, x, z, east) {
  const h = east ? 2.36 : -0.37,
    c = east ? rose : reed
  // Perched hand ferries with a high hooked stern and a rope wheel.
  b.box('wood', timber, x, h + 0.44, z, 2.38, 0.86, 6.6)
  for (const s of sides) {
    const a = x + s * 1.12
    b.beam('wood', ink, a, h + 0.41, z - 3, a, h + 0.41, z + 3, 0.32, 0.71)
    b.beam('metal', brass, a, h + 0.91, z - 3, a, h + 0.91, z + 3, 0.13)
    for (const d of sides) {
      b.beam('wood', ink, a, h + 0.43, z + d * 3, x, h + 2.31, z + d * 4.68, 0.37, 0.45)
      b.beam('metal', brass, a, h + 0.92, z + d * 3, x, h + 2.43, z + d * 4.68, 0.14)
      b.beam('wood', ink, a, h + 0.74, z + d * 1.82, a, h + 2.91, z + d * 1.82, 0.15)
    }
    b.box('cloth', c, x + s * 0.73, h + 3.01, z, 1.58, 0.15, 4.26, 0, -s * 0.44)
  }
  lantern(b, x, h + 2.83, z + 4.68, honey, 0.88, true)
}
function ferries(b) {
  gondola(b, -7.2, 655, false)
  gondola(b, 7.7, 595, false)
  gondola(b, -7.2, -191, true)
  for (const z of [600, -190]) {
    const y = grade(z)
    b.beam('metal', brass, -7, y + 6, z, 7, y + 6, z, 0.11)
    for (const s of sides) {
      b.drum('wood', timber, s * 6.79, y + 3, z, 0.21, 0.33, 6.86, 8)
      b.drum('metal', copper, s * 6.79, y + 6, z, 0.72, 0.72, 0.34, 9)
      lantern(b, s * 6.79, y + 6.84, z, mint, 0.75)
    }
  }
}

function mechanism(piece, x, z) {
  const y = grade(z)
  return piece((b) => {
    lantern(b, x, y + 2.66, z - 2.28, mint, 1.65, true)
    b.sphere('glow', mint, x, y + 3.8, z - 2.28, 0.19, 0.72, 0.19)
  })
}
function mill(piece) {
  const wheel = piece(
    (b) => {
      for (let i = 0; i < 22; i++) {
        const a = (TAU * i) / 22,
          u = sin(a),
          v = cos(a)
        b.box('wood', timber, u * 3.46, v * 3.46, 0, 0.88, 0.47, 1.53, 0, -a)
        b.box('metal', brass, u * 3.49, v * 3.49, 0.79, 0.89, 0.1, 0.092, 0, -a)
        if (i % 2 === 0) b.beam('wood', timber, 0, 0, 0, u * 3.36, v * 3.36, 0, 0.17)
      }
      b.sphere('metal', brass, 0, 0, 0, 0.55, 0.55, 0.57)
    },
    -19,
    589.6,
  )
  wheel.position.y = grade(590) + 3.6
  return wheel
}

export function cities(root, piece) {
  const groups = []
  for (const [from, to] of cityPiers) {
    groups.push(
      piece((b) => {
        for (const [i, lot] of mirethLots.entries()) if (lot[1] >= from && lot[1] <= to) house(b, lot, i)
        for (const z of arches) if (z >= from && z <= to) gate(b, 0, grade(z), z, true, z < 0)
        for (const s of sides) {
          const extent = from === 545 || from === -250 ? 27 : 19
          for (let z = from; z <= to; z += 7) {
            const x = s * extent,
              y = grade(z)
            b.drum('stone', ink, x, -1, z, 0.46, 0.54, 4 + y * 2, 7)
            b.box('wood', timber, x, y - 0.25, z, 1, 1.1, 7)
          }
        }
      }),
    )
  }
  groups.push(
    piece((b) => {
      shrine(b, 6, 617.72)
      shrine(b, 6, -180.28)
      for (const [x, z] of [
        [-12, 580],
        [12, 640],
      ]) {
        b.drum('stone', ink, x, grade(z) + 0.88, z - 2.28, 0.48, 0.73, 1.86, 8)
        b.drum('metal', copper, x, grade(z) + 1.85, z - 2.28, 0.62, 0.56, 0.26, 8)
        b.drum('dark', ink, x, grade(z) + 2.32, z - 2.28, 0.35, 0.48, 0.82, 8)
      }
      ferries(b)
      for (const i of [3, 10]) {
        const { x, z } = roots[i]
        gate(b, x - MIRETH, grade(z), z - 4, false, i === 10)
      }
      const y = grade(-205)
      for (const s of sides) b.box('metal', copper, 12 + s * 0.69, y + 0.19, -207, 0.18, 0.28, 6)
      b.beam('metal', brass, 12, y + 0.32, -207.28, 12, y + 1.66, -208.24, 0.23)
      b.sphere('glow', honey, 12, y + 1.76, -208.24, 0.25)
      const wood = grade(-220)
      for (let j = 0; j < 3; j++) {
        const a = (j * TAU) / 3,
          q = a + TAU / 3
        b.beam(
          'glow',
          mint,
          -13 + sin(a),
          wood + 2 + cos(a),
          -222.16,
          -13 + sin(q),
          wood + 2 + cos(q),
          -222.16,
          0.11,
        )
      }
    }),
  )
  const wheel = mill(piece),
    lamps = [mechanism(piece, -12, 580), mechanism(piece, 12, 640)]
  return {
    groups,
    tick(w, p, t) {
      wheel.rotation.z = -t * 0.3
      for (const [i, lamp] of lamps.entries()) lamp.visible = p.mirethQuest >= 2 || !!(p.lamps & (1 << i))
    },
  }
}
