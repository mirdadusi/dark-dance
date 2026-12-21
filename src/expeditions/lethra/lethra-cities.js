import { arches, sentinels, sides, lethraLots } from './lethra-obstacles.js'
import {
  gold,
  stone,
  slate,
  night,
  ice,
  jade,
  ivory,
  bronze,
  amber,
  arch,
  armillary,
  column,
  compass,
  dial,
  hoop,
  skiffModel,
} from './lethra-instruments.js'
import { ridge, grade } from './lethra-terrain.js'
import { dials, LETHRA } from './lethra-plan.js'
const { min, cos, sin, PI } = Math
const tau = 2 * PI

// Each roof has a flared copper skirt, a raised ogee profile and a
// ribbed lantern. The northern city prefers shallow gilt observatory caps.
function dome(b, x, y, z, r, cap) {
  const outline = cap
    ? [
        [0, 1.08],
        [0.16, 1.02],
        [0.49, 0.89],
        [0.72, 0.66],
        [0.92, 0.17],
      ]
    : [
        [0, 1],
        [0.28, 1.14],
        [0.52, 1.12],
        [0.8, 1.01],
        [1.11, 0.68],
        [1.36, 0.29],
        [1.65, 0.09],
      ]
  const h = outline.at(-1)[0] * r
  for (let i = 1; i < outline.length; i++) {
    const [a, u] = outline[i - 1],
      [c, v] = outline[i]
    b.drum('metal', cap ? 0xb2834c : 0x2d6872, x, y + ((a + c) * r) / 2, z, v * r, u * r, (c - a) * r, 20)
    for (let j = 0; j < 10; j++) {
      const t = ((j + 0.5) * tau) / 10
      const p = (a, d) => [x + cos(t) * (d + 0.008) * r, y + a * r, z + sin(t) * (d + 0.008) * r]
      b.beam('metal', cap ? bronze : gold, ...p(a, u), ...p(c, v), 0.025 * r)
    }
  }
  b.drum('metal', gold, x, y - 0.02 * r, z, 1.035 * r, 1.12 * r, 0.139 * r, 20)
  b.drum('metal', gold, x, y + h + 0.09 * r, z, 0.029 * r, 0.185 * r, 0.28 * r, 12)
  b.sphere('metal', gold, x, y + h + 0.31 * r, z, 0.141 * r, 0.141 * r, 0.141 * r, true)
  b.drum('metal', bronze, x, y + h + 0.68 * r, z, 0, 0.065 * r, 0.66 * r, 8)
}
function palace(b, [x, z, w, d, h]) {
  const north = z < 0,
    r = min(w, d) * 0.455,
    base = ridge(x, z),
    y = base + h
  const tower = h >= 14,
    m = Math.sign(x)
  b.footprint(x, z, w + 1, d + 1)
  b.box('tile', tower ? stone : 0xc2b7a2, x, (base + y - 2) / 2, z, w, h + 2, d)
  for (const [dy, t, c] of [
    [0.62, 1.37, slate],
    [1.5, 0.18, gold],
    [h * 0.52, 0.24, ivory],
    [h - 0.52, 0.67, ivory],
    [h - 0.06, 0.24, gold],
  ])
    b.box(c === gold ? 'metal' : 'tile', c, x, base + dy, z, w + 0.65, t, d + 0.65)
  // Deep reveals, shutters and warm slit lights under a lintel on each facade.
  for (const s of sides) {
    const u = x + s * (w / 2 + 0.065)
    for (let i = -1; i <= 1; i++) {
      const v = z + i * d * 0.26
      const tall = tower && i === 0
      const a = base + h * 0.7
      b.box('metal', bronze, u, a, v, 0.19, 0.34 * h, 0.173 * d)
      b.box('dark', night, u + 0.13 * s, a, v, 0.16, 0.3 * h, 0.128 * d)
      b.box('glow', tall ? ice : amber, u + 0.221 * s, a, v, 0.051, 0.23 * h, 0.059 * d)
      b.box('metal', bronze, u + 0.25 * s, a, v, 0.058, 0.24 * h, 0.014 * d)
      if (s === -m) {
        b.box('metal', bronze, u + 0.18 * s, base + 3, v, 0.49, 3.8, 1.5)
        b.box('wood', night, u + 0.45 * s, base + 2.86, v, 0.2, 3.6, 1.23)
        b.box('metal', gold, u + 0.56 * s, base + 4.96, v, 1.35, 0.19, 2.1)
      }
      const q = z + s * (d / 2 + 0.116)
      b.box('dark', night, x + i * w * 0.25, a, q, w * 0.136, h * 0.267, 0.24)
      b.box('glow', north ? amber : ice, x + i * w * 0.25, a, q + 0.14 * s, w * 0.066, h * 0.224, 0.09)
    }
    for (const k of sides) {
      const v = z + k * d * 0.48
      b.box('tile', ivory, u, base + h * 0.5, v, 0.56, h + 0.3, 0.71)
      b.box('metal', gold, u, y + 0.48, v, 0.66, 0.23, 0.74)
      b.drum('metal', tower ? bronze : jade, u, y + 1.63, v, 0, 0.49, 2.27, 6)
    }
  }
  const l = tower ? 4.7 : 1.75,
    roof = y + l
  b.drum('tile', ivory, x, y + l * 0.5, z, r, r * 1.11, l, 20)
  if (tower) {
    for (let j = 0; j < 20; j++) {
      const t = (tau * j) / 20
      const a = x + r * cos(t),
        c = z + r * sin(t)
      b.box('metal', bronze, a, y + l * 0.5, c, r * 0.195, l * 0.86, 0.31, PI / 2 - t)
      b.box(
        'glow',
        north ? amber : ice,
        a + 0.17 * cos(t),
        y + l * 0.5,
        c + 0.17 * sin(t),
        r * 0.11,
        l * 0.64,
        0.09,
        PI / 2 - t,
      )
    }
  }
  dome(b, x, roof, z, r, north)
  if (h >= 20) {
    const a = base + h * 0.704
    for (const s of sides)
      dial(b, x, a, z + s * (d / 2 + 0.56), min(w * 0.325, h * 0.19), north ? amber : ice)
  }
  b.footprint()
}

function doorway(b, x, z, entry) {
  const y = ridge(x, z)
  arch(b, x, y, z - 4, 4.32, 6.45, 0.78)
  dial(b, x, y + 10.94, z - 3.1, 2.15, entry ? ice : amber)
  for (const s of sides) {
    const a = x + s * 3.1
    b.drum('tile', stone, a, y + 1, z - 2.95, 0.36, 0.78, 2)
    b.light(a, y + 2.16, z - 2.95, entry ? ice : amber, 18, 3)
    b.sphere('glow', entry ? ice : amber, a, y + 2, z - 2.95, 0.26, 0.38, 0.26, true)
  }
}

// Two flights flank the ramp. The rail follows the same grade used by
// the walkable surface and the incline under each tread.
function quay(b) {
  for (const s of sides) {
    for (let i = 0; i < 46; i++) {
      const z = 611 + i * 0.5,
        y = grade(z + 0.25)
      b.box('tile', stone, s * 15.25, y - 0.15, z + 0.25, 19, 0.49, 0.5)
      b.box('metal', bronze, s * 15.25, y + 0.089, z + 0.461, 19, 0.041, 0.067)
    }
    for (let z = 611; z < 634; z++) {
      const x = s * 5.45
      b.beam('tile', slate, x, grade(z) + 0.16, z, x, grade(z + 1) + 0.16, z + 1, 0.49, 0.59)
      b.beam('metal', gold, x, grade(z) + 0.49, z, x, grade(z + 1) + 0.49, z + 1, 0.09)
    }
    for (const v of [612, 616, 624, 628, 632]) {
      const x = s * 5.45,
        y = grade(v)
      b.drum('tile', slate, x, y + 0.51, v, 0.32, 0.49, 1.54, 8)
      b.drum('metal', bronze, x, y + 1.25, v, 0.41, 0.27, 0.11, 8)
      b.sphere('glow', ice, x, y + 1.59, v, 0.16, 0.34, 0.16, true)
    }
  }
}

function market(b) {
  for (const s of sides) {
    const x = s * 29
    for (let n = 0; n < 3; n++) {
      const z = -249 - n * 8,
        y = grade(z)
      b.footprint(x, z, 4.8, 6.7)
      for (const k of sides) {
        const u = x + k * 2
        b.beam('wood', bronze, u, y, z - 3, u, y + 3.8, z - 3, 0.12)
        b.beam('wood', bronze, u, y, z + 3, u, y + 3.8, z + 3, 0.12)
        b.box('banner', n % 2 ? 0x854431 : jade, x + k * 1.21, y + 4.15, z, 2.88, 0.13, 6.6, 0, -k * 0.43)
        b.box('metal', gold, x + k * 2.52, y + 3.53, z, 0.12, 0.17, 6.62)
      }
      b.box('wood', bronze, x, y + 0.55, z, 2.1, 1.1, 4.95)
      b.box('cloth', 0x355468, x, y + 1.13, z, 2.25, 0.1, 5.1)
      for (let i = 0; i < 6; i++)
        b.drum(
          'metal',
          i % 2 ? gold : bronze,
          x,
          y + 1.46,
          z - 1.95 + i * 0.78,
          0.15,
          0.29,
          0.58 + i * 0.04,
          8,
        )
      b.footprint()
    }
  }
}
function observatory(b) {
  const z = -319,
    y = grade(z)
  // The face of the giant meridian is tipped towards the lake.
  hoop(b, 0, y + 19, z, 17, 1.07, bronze, 1.15, 72)
  for (const r of [15.61, 16.76, 17.63]) hoop(b, 0, y + 19, z, r, 1.07, gold, 0.19, 72)
  for (let i = 0; i < 72; i++) {
    const t = (i * tau) / 72
    const p = (r) => [r * cos(t), y + 19 + 0.878 * r * sin(t), z + 0.48 * r * sin(t)]
    b.beam('metal', gold, ...p(i % 6 ? 15.7 : 14.8), ...p(17.3), i % 6 ? 0.14 : 0.51)
    if (i % 6 === 0) b.sphere('glow', ice, ...p(14.55), 0.21, 0.21, 0.21, true)
  }

  for (const s of sides) {
    const x = s * 12
    column(b, x, grade(-382), -382, 1.61, 21)
    b.beam('metal', gold, x, grade(-382) + 19, -382, 0, grade(-382) + 24, -382, 0.37)
  }
}
export function cities(piece) {
  const groups = []
  for (const start of [-700, -344, -285, 240, 565, 625]) {
    groups.push(
      piece((b) => {
        for (const lot of lethraLots)
          if (lot[1] >= start && lot[1] < start + (start === -344 ? 59 : start === 565 ? 60 : 80))
            palace(b, lot)
        if (start === -344) observatory(b)
        if (start === -285) market(b)
        if (start === 565) quay(b)
        if (start === 625) skiffModel(b, 0, grade(670), 670)
        if (start === 240) doorway(b, -22, 280, true)
        if (start === -700) doorway(b, 20, -670, false)
      }),
    )
  }
  for (const z of arches)
    groups.push(
      piece((b) => {
        const y = grade(z)
        arch(b, 0, y, z, 7.7, 7.84, 0.91)
        for (const s of sides) {
          b.drum('metal', gold, 7.7 * s, y + 9.1, z, 0.034, 1.27, 2.48, 10)
          b.box('banner', jade, s * 6.54, y + 6, z, 1.56, 6.84, 0.13)
          b.box('metal', gold, s * 6.54, y + 4.64, z + 0.1, 0.061, 4.06, 0.04)
          for (const side of sides) {
            const x = s * 6.54
            b.beam('metal', gold, x, y + 7.86, z + 0.11, x + side * 0.49, y + 7.21, z + 0.11, 0.068)
            b.beam('metal', gold, x + side * 0.49, y + 7.21, z + 0.11, x, y + 6.6, z + 0.11, 0.068)
          }
          b.sphere('glow', ice, s * 6.54, y + 7.21, z + 0.12, 0.17, 0.17, 0.07)
        }
        dial(b, 0, y + 15.48, z + 0.84, 1.7, z < 0 ? amber : ice)
      }),
    )
  for (const z of sentinels)
    groups.push(
      piece((b) => {
        for (const s of sides) {
          const x = 6.1 * s,
            y = grade(z)
          b.drum('tile', ivory, x, y + 1.17, z, 0.18, 0.39, 2.34, 8)
          b.drum('metal', gold, x, y + 2.6, z, 0.43, 0.22, 0.52, 8)
          b.drum('glow', amber, x, y + 3.27, z, 0.27, 0.25, 0.91, 6)
          b.drum('metal', jade, x, y + 3.98, z, 0.045, 0.58, 0.58, 8)
          b.light(x, y + 3.19, z, amber, 11, 2.87)
        }
      }),
    )
  for (const i of [1, 2, 8, 9, 15, 16, 17]) {
    const { x: worldX, z } = dials[i],
      x = worldX - LETHRA,
      y = ridge(x, z)
    groups.push(
      piece((b) => {
        if (i === 15 || i === 16) {
          arch(b, x, y, z, 4.05, 3.41, 0.5)
          dial(b, x, y + 7.61, z + 0.41, 1.33, ice)
        } else if (i === 2 || i === 8) {
          b.drum('metal', bronze, x, y + 0.11, z, 1.34, 1.66, 0.25, 20)
          b.drum('tile', slate, x, y + 0.21, z, 1.23, 1.32, 0.19, 24)
          armillary(b, x, y + 2.55, z, 1.64)
          b.light(x, y + 1.08, z, ice, 9, 2.67)
        } else {
          b.drum('metal', bronze, x, y + 0.02, z, 3.12, 3.23, 0.089, 36)
          b.drum('metal', i === 1 ? 0x20485f : night, x, y + 0.065, z, 3, 3.03, 0.026, 36)
          compass(b, x, y + 0.102, z, 2.75, i === 1 ? ice : amber)
        }
      }),
    )
  }
  return groups
}
