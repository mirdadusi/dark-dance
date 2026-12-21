import { market, terraces, obelisks, stalls } from './orsava-obstacles.js'
import {
  signs,
  minaret,
  dome,
  arch,
  lantern,
  sun,
  gold,
  copper,
  bronze,
  ink,
  lapis,
  ash,
  ivory,
  jade,
  flame,
  ice,
} from './orsava-masonry.js'

const { PI, cos, sin } = Math
const teal = 0x164155,
  russet = 0x843414,
  madder = 0xa61e18,
  amber = 0xdda13a

// Alternate shaded doors, balconies with carved rails and a pierced parapet.
// A house remains a single camera cutout all the way up to its roof lantern.
function house(b, [x, z, w, d, n, facing], index) {
  b.footprint(x, z, w, d)
  const high = z < 0,
    y = high ? 5.8 : 0.1
  const hue = (high ? [0x534659, 0x76565d, 0x473d59, 0x573747] : [0xad6744, 0xc17d52, 0x91603d, 0xdc9656])[
    index % 4
  ]
  const trim = high ? jade : bronze
  const color = high ? (index % 2 ? 0x358eb0 : 0x6a89b9) : index % 3 ? flame : 0xffc159
  const width = facing % 2 ? d : w
  const a = facing * PI * 0.5,
    front = (facing % 2 ? w : d) * 0.5
  const pt = (u, h, v) => [x + u * cos(a) + v * sin(a), y + h, z - u * sin(a) + v * cos(a)]
  const box = (m, c, u, h, v, l, t, d, roll = 0, pitch = 0) =>
    b.box(m, c, ...pt(u, h, front + v), l, t, d, a, roll, pitch)
  const h = 3.63 * n + 0.76
  b.box('stone', ink, x, y + 0.31, z, w + 0.22, 1.14, d + 0.22)
  b.box('plaster', hue, x, y + h * 0.5, z, w, h, d)
  for (const s of signs) {
    const u = s * (width * 0.5 - 0.25)
    box('stone', ash, u, h * 0.5, 0.02, 0.57, h, 0.42)
    box('metal', gold, u, h * 0.5, 0.24, 0.093, h, 0.063)
    b.drum('metal', trim, ...pt(u, h + 0.63, front - 0.32), 0.15, 0.42, 1.48, 6)
    b.sphere('metal', gold, ...pt(u, h + 1.57, front - 0.32), 0.2)
  }
  for (const k of [1, h - 0.12]) {
    b.box('stone', ash, x, y + k, z, w + 0.46, 0.41, d + 0.45)
    b.box('metal', copper, x, y + k + 0.27, z, w + 0.5, 0.09, d + 0.49)
  }
  for (let i = 0; i < n; i++) {
    const v = i * 3.63
    if (i > 0) {
      b.box('metal', trim, x, y + v, z, w + 0.37, 0.24, d + 0.37)
      box('wood', bronze, 0, v - 0.06, 0.56, width - 0.57, 0.28, 1.43)
      box('metal', gold, 0, v + 0.91, 1.16, width - 0.58, 0.12, 0.12)
      for (let j = -7; j <= 7; j++) {
        const u = ((width - 1.11) * j) / 14
        box('metal', copper, u, v + 0.48, 1.16, 0.104, 0.88, 0.14)
        box('metal', gold, u, v + 0.62, 1.17, 0.23, 0.23, 0.16, PI / 4)
      }
    }
    const count = Math.floor(width / 3)
    const m = Math.max(1, count >> 1)
    for (let j = -m; j <= m; j++) {
      const u = ((width - 3.54) * 0.5 * j) / m
      const door = !i && !j
      const at = v + (door ? 1.26 : 2.06),
        t = door ? 2.64 : 1.53
      box('metal', bronze, u, at, 0.09, 1.57, t + 0.25, 0.22)
      const blind = (index * 3 + i * 37 + j * 4) % 7 === 0
      if (blind && !door) {
        box('wood', ink, u, at, 0.23, 1.31, t, 0.069)
        for (let l = -4; l <= 4; l++) box('wood', trim, u, at + l * 0.145, 0.29, 1.24, 0.133, 0.09, 0, 0.37)
      } else box(door ? 'wood' : 'glow', door ? trim : color, u, at, 0.238, 1.28, t, 0.068)
      box('metal', gold, u, at, 0.29, 0.068, t, 0.063)
      for (const s of signs) {
        box('metal', trim, u, at + s * t * 0.33, 0.32, 1.43, 0.133, 0.085)
        box('metal', gold, u + s * 0.394, at + t * 0.5 + 0.29, 0.133, 0.996, 0.162, 0.18, (-s * PI) / 4)
      }
      box('metal', trim, u, at - t * 0.5, 0.23, 1.66, 0.19, 0.53)
      box('glow', color, u, at + t * 0.5 + 0.292, 0.121, 0.46, 0.46, 0.082, PI / 4)
    }
    for (const s of signs) {
      const offset = s * width * 0.5
      box('metal', bronze, offset, v + 2.01, -front, 0.28, 1.93, 1.69)
      box('glow', color, offset + 0.17 * s, v + 2.01, -front, 0.09, 1.68, 1.19)
      box('metal', trim, offset + 0.23 * s, v + 2.01, -front, 0.077, 1.81, 0.13)
    }
  }
  for (let i = -3; i <= 3; i++) box('stone', hue, ((width - 2.44) * i) / 6, h + 0.48, -0.3, 0.77, 0.94, 0.52)
  if (high) {
    const dark = index % 2 === 0 ? 0x2a1540 : 0x23575d
    for (const s of signs) {
      const x = s * width * 0.416
      box('metal', gold, x, h - 0.013, 0.61, 1.8, 0.101, 0.179)
      const length = Math.min(6.76, h - 2.1)
      box('cloth', dark, x, h - 0.16 - length / 2, 0.67, 1.27, length, 0.094)
      for (const q of signs)
        box('metal', gold, x + q * 0.568, h - 0.16 - length / 2, 0.72, 0.034, length, 0.044)
      box('metal', gold, x, h - length + 0.77, 0.72, 0.69, 0.69, 0.1, PI / 4)
      box('cloth', dark, x, h - length + 0.77, 0.79, 0.51, 0.51, 0.1, PI / 4)
      b.face('cloth', dark, [
        pt(x - 0.621, h - length - 0.16, front + 0.7),
        pt(x + 0.621, h - length - 0.16, front + 0.7),
        pt(x, h - length - 1.11, front + 0.7),
      ])
    }
  }
  if (index % 3) dome(b, x, y + h + 0.15, z, Math.min(w, d) * 0.38, high ? jade : copper, index % 4 === 1)
  else {
    b.box('plaster', hue, x, y + h + 1.21, z, w * 0.69, 2.52, d * 0.61)
    b.box('metal', trim, x, y + h + 2.52, z, w * 0.77, 0.23, d * 0.68)
    minaret(b, x, y + h + 2.61, z, 1.05, high ? 10 : 6.7, high ? lapis : ash, false)
  }
  if (!high) {
    for (let i = -4; i <= 4; i++) {
      const strip = (width - 1.09) / 9
      const color = i % 2 ? (index % 2 ? madder : teal) : amber
      box('cloth', color, i * strip, 3.2, 0.98, strip + 0.017, 0.067, 2.41, 0, 0.28)
      box('cloth', color, i * strip, 2.754, 2.1, strip + 0.017, 0.31, 0.095)
    }
  }
  b.light(...pt(1.47, 2.4, front + 0.73), color, 14, 2.32)
  b.footprint()
}

function booth(b, x, z, j) {
  const s = Math.sign(x)
  b.footprint(x, z, 2.25, 4.2)
  const timber = 0x6a3620
  b.box('wood', timber, x, 0.62, z, 1.99, 1.12, 3.92)
  b.box('wood', 0x945437, x, 1.13, z, 2.17, 0.13, 4.08)
  b.box('cloth', j % 3 ? teal : madder, x, 1.22, z + 0.45, 2.22, 0.041, 1.93)
  b.box('cloth', j % 3 ? teal : madder, x - 1.09 * s, 0.824, z + 0.45, 0.06, 0.795, 1.93)
  for (const u of signs) {
    for (const v of signs) {
      b.drum('wood', timber, x + u * 0.927, 1.94, z + v * 1.91, 0.067, 0.088, 3.85, 7)
      b.sphere('metal', gold, x + u * 0.927, 3.84, z + v * 1.91, 0.16)
    }
    b.beam('wood', timber, x + u * 0.93, 3.31, z - 2.25, x + u * 0.93, 3.31, z + 2.25, 0.134)
    b.beam('wood', timber, x, 4.18, z - 2.25, x + 0.93 * u, 3.31, z - 2.25, 0.1)
    for (let i = 0; i < 11; i++) {
      const v = z + (i - 5) * 0.406
      const color = i % 2 ? ivory : [madder, teal, 0x703856][j % 3]
      b.box('cloth', color, x + 0.754 * u, 3.53, v, 2.04, 0.086, 0.416, 0, -u * 0.72)
      b.face('cloth', color, [
        [x + u * 1.52, 2.88, v - 0.2],
        [x + u * 1.54, 2.88, v + 0.2],
        [x + u * 1.54, 2.54, v],
      ])
    }
  }
  lantern(b, x - s * 1.17, 2.34, z + 1.8, flame)
  for (let i = -2; i <= 2; i++) {
    const v = z + i * 0.71
    const u = x - 0.4 * s
    if ((i + j) % 3 === 0) {
      b.drum('metal', copper, u, 1.41, v, 0.34, 0.18, 0.38)
      b.drum('metal', gold, u, 1.69, v, 0.122, 0.31, 0.23)
      b.drum('metal', gold, u, 1.85, v, 0.181, 0.11, 0.14)
    } else {
      b.drum('wood', 0x976441, u, 1.36, v, 0.34, 0.25, 0.23)
      const tint = [0xec7b16, 0x981c12, 0xa0ae42][(i + j + 3) % 3]
      for (let k = 0; k < 8; k++)
        b.sphere('plaster', tint, u + 0.21 * cos(k), 1.51 + (k % 2) * 0.07, v + 0.202 * sin(k), 0.111)
    }
  }
  b.footprint()
}

function shade(b, z, y, w, h, tint) {
  const at = (u, v) => [u * w, y + h * (0.38 + 0.62 * u * u) + v * 0.2 - 0.24 * sin(v * PI), z + v * 2.7]
  for (let i = -8; i < 8; i++) {
    const t = i / 8,
      s = (i + 1) / 8
    for (let j = 0; j < 4; j++) {
      const v = j * 0.25,
        V = v + 0.25
      b.face('cloth', j % 3 || i % 2 ? tint : amber, [at(t, v), at(t, V), at(s, V), at(s, v)])
    }
    b.beam('metal', gold, ...at(t, 1), ...at(s, 1), 0.065)
    if (i % 2) {
      const [x, a, v] = at(t + 0.0625, 1)
      b.face('cloth', tint, [at(t, 1), at(s, 1), [x, a - 0.54, v]])
    }
  }
}

function barge(b) {
  const wood = 0x6e3a23
  // The trade barge moors broadside against the tip of the glass quay.
  for (let j = -10; j <= 10; j++) {
    const h = j * j * 0.023,
      d = 6.9 - 0.045 * j * j
    b.box('wood', wood, j, h * 0.53 - 1.09, 84, 1.024, 2.52 + h * 0.91, d)
    for (const s of signs) {
      b.box('metal', gold, j, h + 0.19, 84 + s * d * 0.49, 1.03, 0.12, 0.26)
      b.box('metal', bronze, j, h - 0.21, 84 + s * d * 0.5, 1.03, 0.16, 0.17)
      if (Math.abs(j) > 2) b.box('wood', wood, j, h + 0.65, 84 + s * d * 0.49, 0.14, 1.18, 0.16)
    }
  }
  b.box('wood', wood, 0, 0.08, 80.34, 4.21, 0.17, 3.2)
  for (const s of signs) {
    b.box('wood', wood, s * 4, 2.64, 84, 0.2, 5.47, 0.22)
    b.drum('metal', gold, s * 4, 5.7, 84, 0.017, 0.19, 1.06, 8)
    b.beam('metal', bronze, s * 4, 5.1, 84, 10 * s, 3.42, 84, 0.073)
    lantern(b, s * 4, 3.61, 83.61, flame)
    for (let j = 0; j < 7; j++) {
      b.drum('wood', wood, s * 6, 0.53, 69 + j * 1.61, 0.14, 0.21, 1.48, 8)
      if (j) b.beam('wood', ivory, 6 * s, 1.13, 69 + j * 1.61, 6 * s, 1.13, 69 + (j - 1) * 1.61, 0.093)
    }
  }
  shade(b, 82.64, 3.2, 4, 1.85, madder)
}

function avenue(b) {
  for (const [x, z] of obelisks) {
    const north = z < 0
    const y = north ? 5.8 : 0.1
    b.footprint(x, z, 3.85, 3.85)
    minaret(b, x, y, z, 1.64, north ? 23 : z === 29 ? 15 : 12, north ? lapis : russet)
    const u = x - Math.sign(x) * 2.12
    b.beam('metal', bronze, x, y + 4.23, z, u, y + 3.46, z, 0.18)
    lantern(b, u, y + 2.76, z, north ? ice : flame)
    b.footprint()
  }
  for (let j = 0; j < 3; j++) {
    const z = [66, 29, -30][j]
    const y = z < 0 ? 5.8 : 0.1
    const w = z === 66 ? 5.03 : 5.94
    arch(b, 0, y, z, w, 4.25, z < 0 ? lapis : ash, 1.46)
    sun(b, 0, y + 4.31 + 1.44 * w, z + 0.98, 1.49, z < 0 ? ice : flame)
  }
}

// A bridge spans the lower quarter. The city's inverted spires hang under
// the deck from chains, above the walkable causeway to the two dungeons.
function viaduct(b) {
  const y = 25,
    z = -46
  b.box('stone', lapis, 0, y, z, 86, 2.2, 9)
  for (const k of signs) {
    b.box('metal', copper, 0, y + k * 1.17, z, 87, 0.32, 9.79)
    for (let i = -17; i <= 17; i++) b.box('stone', ink, i * 2.42, y + 1.81, z + k * 4.11, 1.38, 1.21, 1.1)
    for (const x of [6, 21, 35]) {
      minaret(b, k * x, 26, z, 2.2, 15 + x * 0.25, lapis, false)
      for (let i = 0; i < 3; i++) {
        const u = k * (x + i * 4 - 4)
        b.drum('stone', i % 2 ? lapis : ash, u, 21, z, 1.79, 1.22, 6.17)
        b.drum('metal', jade, u, 18, z, 1.38, 1.02, 0.58)
        b.drum('metal', gold, u, 17.45, z, 1.24, 1.39, 0.23)
        b.drum('metal', copper, u, 15.92, z, 1.28, 0.04, 2.92)
        b.sphere('glow', ice, u, 14.57, z, 0.21)
        for (const m of signs) {
          b.beam('metal', gold, u, 17.4, z + 1.1, u + 2 * m, 24, z + 4.1, 0.087)
          b.box('glow', ice, u + m * 0.42, 20.78, z + 1.58, 0.26, 3.14, 0.086, 0, 0, 0.092)
        }
      }
    }
    for (const x of [12, 26, 40]) {
      b.footprint(k * x, z, 4.5, 4.5)
      b.drum('stone', ink, k * x, 15, z, 2.7, 2.07, 20, 8)
      for (let j = 0; j < 4; j++) b.drum('metal', copper, k * x, 6.1 + j * 2.7, z, 2.52, 2.61, 0.21)
      b.footprint()
      b.beam('metal', gold, k * x, 11, z, k * (x - 9), 24, z, 0.79)
    }
    const X = k * 24
    arch(b, X, 5.73, -60, 3.48, 4.77, lapis, 1.23)
    const color = k < 0 ? ice : flame
    b.box('metal', ink, X, 9.51, -60.72, 6.72, 8.15, 0.51)
    for (const v of signs) {
      b.box('metal', bronze, X + v * 1.61, 9.44, -60.38, 3.06, 7.88, 0.18)
      b.box('glow', color, X + v * 0.17, 9.77, -60.23, 0.063, 7.41, 0.21)
    }
    sun(b, X, 10.48, -59.63, 2.1, color)
    b.light(X, 10.48, -59.13, color, 45, 6.42)
  }
}

export function cities(piece) {
  piece(avenue)
  piece(barge)
  piece((b) => {
    for (const [i, row] of stalls.entries()) booth(b, ...row, i)
    shade(b, 61, 3.42, 8, 2.62, madder)
    shade(b, 39, 3.54, 8, 2.18, teal)
    for (const z of [43.2, 58, 36]) {
      for (let i = -8; i < 8; i++) {
        const pt = (j) => [j, 4.32 + j * j * 0.034, z]
        b.beam('metal', bronze, ...pt(i), ...pt(i + 1), 0.048)
        if (i % 2) lantern(b, i, 3.65 + i * i * 0.034, z, i % 3 ? flame : ice, false)
      }
    }
  })
  for (const district of [market, terraces]) {
    for (const side of signs) {
      piece((b) =>
        district.forEach((row, i) => {
          if ((row[0] < 0 ? -1 : 1) === side) house(b, row, i)
        }),
      )
    }
  }
  piece(viaduct)
  piece((b) => {
    for (const s of signs)
      for (let i = 0; i < 10; i++) {
        const x = s * (25 + 3.6 * i)
        minaret(b, x, -4, 30 + (i % 3) * 3, 2.02, 14 + 16 * (0.5 + 0.5 * cos(i * 2.5)), ash, false)
        minaret(b, x, -4, -74, 2.86, 31 + 22 * (0.5 + 0.5 * sin(i * 2.5)), lapis, false)
      }
  })
}
