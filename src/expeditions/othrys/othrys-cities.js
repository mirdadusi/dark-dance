import { chalk, ridge } from './othrys-terrain.js'
import { sides, othrysLots, gates, galleries } from './othrys-obstacles.js'
import { OTHRYS, stations } from './othrys-plan.js'
import {
  brass,
  iron,
  bronze,
  limestone,
  slate,
  tiles,
  brick,
  scarlet,
  ice,
  gold,
  tau,
  gear,
  lamp,
  arch,
} from './othrys-ironwork.js'
const { abs, sin, cos, min, PI } = Math
function dome(b, x, y, z, r, tall) {
  const h = r * (tall ? 1.26 : 0.87)
  for (let i = 0; i < 7; i++) {
    const t = (i + 1) / 7
    b.drum(
      'roof',
      tiles,
      x,
      y + h * (t - 0.5 / 7),
      z,
      r * cos(t * PI * 0.5),
      r * cos((i / 7) * PI * 0.5),
      h / 7,
      16,
    )
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    const p = (t) => [x + sin(a) * r * cos(t * PI * 0.5), y + h * t, z + cos(a) * r * cos(t * PI * 0.5)]
    for (let j = 0; j < 6; j++) b.beam('metal', brass, ...p(j / 6), ...p((j + 1) / 6), 0.113)
  }
  b.drum('metal', brass, x, y + h + 0.8, z, 0.027, 0.173, 2.6, 6)
  b.sphere('glow', gold, x, y + h + 1.12, z, 0.159, 0.211, 0.156)
}
function bay(b, x, y, z, s, light, h) {
  b.box('dark', iron, x, y, z, 0.27, h + 0.23, 1.66)
  b.box('glow', light, x - s * 0.144, y, z, 0.066, h, 1.33)
  b.box('metal', bronze, x - s * 0.203, y, z, 0.11, h + 0.21, 0.106)
  b.box('metal', iron, x - s * 0.201, y + 0.185 * h, z, 0.112, 0.141, 1.34)
  for (const i of sides) {
    b.box('stone', limestone, x - s * 0.14, y + i * (h * 0.5 + 0.15), z, 0.63, 0.24, 1.98)
    b.beam(
      'stone',
      slate,
      x - s * 0.1,
      y + h * 0.5 + 0.13,
      z + i * 1.11,
      x - s * 0.1,
      y + h * 0.5 + 0.78,
      z,
      0.53,
      0.2,
    )
  }
}
function townhouse(b, x, z, w, d, h, variation) {
  const red = z < 0 || abs(z - 250) < 34,
    s = Math.sign(x),
    y = ridge(z)
  const wall = red ? (variation % 3 ? 0xb44d31 : slate) : variation % 3 ? 0xffefcf : 0xdfbb95,
    cap = red ? slate : tiles
  const light = red ? (variation % 3 === 0 ? 0x9a3216 : 0xf7773e) : variation % 3 === 0 ? 0x91d5de : 0xffb169,
    front = x - s * w * 0.5
  b.footprint(x, z, w, d)
  b.box('plaster', wall, x, y + h * 0.5 - 0.4, z, w, h + 0.8, d)
  // Tiered buttresses support the cornice and frame the street front.
  for (const i of sides) {
    const u = x + i * (w * 0.5 - 0.47)
    for (const q of sides) {
      const v = z + q * (d * 0.5 - 0.38)
      b.box('stone', red ? slate : 0xaa9782, u, y + h * 0.5, v, 1.38, h, 1.62)
      b.box('stone', wall, u, y + 1.2, v, 1.88, 2.4, 1.95)
      b.drum('stone', wall, u, y + h + 0.68, v, 0.57, 0.79, 1.86, 8)
      b.drum('roof', cap, u, y + h + 2.55, v, 0.03, 0.84, 2.54, 8)
    }
  }
  // Carved corbels carry a street arcade on the limestone houses. The
  // northern outpost uses a steep counterfort to transfer wheel loads.
  for (const side of sides) {
    const edge = z + side * d * 0.389
    if (red) {
      b.beam('stone', slate, front - s * 0.82, y + 0.38, edge, front, y + h * 0.89, edge, 0.96, 1.26)
      b.box('metal', bronze, front - s * 0.58, y + 2.35, edge, 1.19, 0.25, 1.49)
      b.box('banner', 0xb22416, front - s * 0.72, y + h * 0.65, edge, 0.062, 5.86, 1.83)
      b.box('metal', brass, front - s * 0.776, y + h * 0.65, edge, 0.093, 0.88, 0.88, 0, 0, 0.785)
    } else {
      const px = front - s * 0.53
      b.drum('stone', limestone, px, y + 2.27, edge, 0.27, 0.39, 4.52, 10)
      b.drum('metal', brass, px, y + 0.42, edge, 0.44, 0.47, 0.54, 10)
      b.drum('metal', brass, px, y + 4.43, edge, 0.51, 0.34, 0.51, 10)
      b.beam('stone', limestone, px, y + 4.49, edge, px, y + 5.33, z + side * d * 0.204, 0.75, 0.45)
    }
  }
  const floors = h > 15 ? 3 : 2
  for (let k = 0; k <= floors; k++) {
    const top = (k * h) / floors
    b.box('stone', red ? 0x635059 : 0xad9585, x, y + top, z, w + 0.45, 0.62, d + 0.56)
    b.box('metal', red ? bronze : brass, x, y + top + 0.28, z, w + 0.59, 0.084, d + 0.77)
    if (k === floors) break
    for (let row = -1; row <= 1; row++) {
      const v = z + row * d * 0.295
      if (!k && !row) {
        b.box('wood', 0x553331, front, y + 1.64, z, 0.24, 3.28, 2.72)
        for (const q of sides)
          b.box('metal', bronze, front - s * 0.164, y + 1.72 + q * 1.08, z, 0.133, 0.16, 2.74)
        b.box('roof', cap, front - s * 0.76, y + 3.46, z, 1.97, 0.25, 3.86, 0, s * 0.276)
        for (const q of sides) lamp(b, front - s * 0.48, y + 2.57, z + q * 1.73, 0.91, light)
      } else
        bay(
          b,
          front,
          y + top + (h / floors) * 0.43,
          v,
          s,
          variation % 4 === 0 && row === 1 ? 0x783c28 : light,
          2.1,
        )
    }
    for (const q of sides) {
      const v = z + q * d * 0.5
      for (const f of sides) {
        const u = x + f * w * 0.204
        b.box('dark', iron, u, y + top + 2.32, v, 1.95, 2.82, 0.33)
        b.box('glow', light, u, y + top + 2.32, v + q * 0.17, 1.61, 2.56, 0.126)
        b.box('metal', iron, u, y + top + 2.32, v + q * 0.24, 0.117, 2.63, 0.19)
        b.box('stone', wall, u, y + top + 0.91, v + q * 0.24, 2.26, 0.24, 0.71)
      }
    }
  }
  const r = min(d, w) * 0.471
  b.box('roof', cap, x, y + h + 0.34, z, w + 0.13, 0.53, d + 0.12)
  if (!red && variation % 3 !== 0) {
    b.drum('stone', limestone, x, y + h + 0.93, z, r, r, 1.15, 16)
    dome(b, x, y + h + 1.49, z, r, variation % 2 === 0)
  } else if (red && variation % 3 !== 1) {
    const drum = h > 15 ? 6.2 : 3.74
    b.drum('stone', wall, x, y + h + drum * 0.5, z, r, r, drum, 12)
    b.drum('metal', bronze, x, y + h + drum, z, 1.13 * r, 1.13 * r, 0.49, 12)
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12
      b.box(
        'glow',
        scarlet,
        x + r * 0.974 * sin(a),
        y + h + drum * 0.56,
        z + r * 0.974 * cos(a),
        0.38,
        drum * 0.48,
        0.29,
        a,
      )
    }
    b.drum('roof', cap, x, y + h + drum + r, z, 0.2, r * 1.16, r * 2, 12)
    b.drum('metal', brass, x, y + h + drum + r * 2 + 0.89, z, 0.027, 0.24, 2.73, 8)
  } else
    for (const i of sides) {
      b.box('roof', cap, x + i * w * 0.25, y + h + w * 0.129, z, w * 0.63, 0.43, d + 1.21, 0, -0.496 * i)
      b.face('stone', wall, [
        [x - w * 0.5, y + h, z + i * d * 0.5],
        [x + w * 0.5, y + h, z + i * d * 0.5],
        [x, y + h + w * 0.267, z + i * d * 0.5],
      ])
    }
  b.footprint()
}
function portico(b, z) {
  const red = z < 0 || z < 300,
    y = ridge(z),
    light = red ? scarlet : ice,
    body = red ? brick : limestone
  const crown = z === 643 || z === -362
  const h = crown ? 9.5 : 6.25
  for (const s of sides) {
    const x = s * 7.7
    b.drum('stone', body, x, y + h * 0.5, z, 0.71, 1, h, 10)
    for (const k of [0, 0.45, h - 0.73, h - 0.2]) {
      b.box('stone', body, x, y + k + 0.1, z, 2.16, 0.41, 2.4)
      b.box('metal', brass, x, y + k + 0.344, z, 2.19, 0.108, 2.46)
    }
    lamp(b, x - s * 1.03, y + 3.15, z, 1.4, gold, true)
    b.box('stone', body, x, y + h + 1.52, z, 1.69, 3.13, 1.83)
    b.box('banner', red ? 0x932b1f : 0x255a77, x, y + h - 1.62, z + 1.31, 1.44, 4.96, 0.07)
    b.box('metal', brass, x, y + h - 1.71, z + 1.37, 0.78, 0.78, 0.061, 0, 0.785)
    if (red) b.drum('roof', slate, x, y + h + 5.52, z, 0.021, 1.43, 5.25)
    else dome(b, x, y + h + 3.15, z, 1.31, true)
    for (const direction of sides)
      b.beam(
        'metal',
        brass,
        x,
        y + h + 2,
        z + direction * 0.75,
        x + s * 6,
        y + h + 5,
        z + direction * 2,
        0.217,
      )
  }
  arch(b, 0, y + h, z, 7.7, 6, 1.08, 'stone', body, 1.84)
  arch(b, 0, y + h - 0.38, z, 7.1, 5.91, 0.197, 'metal', brass, 2.12)
  for (const s of sides) arch(b, 0, y + h, z + s * 0.947, 7.7, 6, 0.086, 'glow', light, 0.108)
  if (!crown) gear(b, 0, y + h + 5.37, z + 1.25, 1.77, 12, light)
}
// The western arcade is built from the same z knuckles used for collision.
// Each roof follows the actual rise between the stone posts.
function arcade(b, z, next) {
  const y = chalk(-12, z),
    y2 = chalk(-12, next)
  for (const x of [-15.5, -8.5]) {
    const ground = chalk(x, z)
    b.box('stone', 0x9e8775, x, y + 2.7, z, 0.95, 6.34, 1.25)
    b.box('stone', slate, x, ground + 0.61, z, 1.23, 1.3, 1.49)
    b.box('metal', bronze, x, y + 5.05, z, 1.32, 0.37, 1.54)
    if (x === -8.5 && Math.floor(z / 12) % 2 === 0) lamp(b, x + 0.73, ground + 3.26, z, 1.23, gold)
    if (next > z) {
      b.beam('stone', 0x857167, x, y + 5.52, z, x, y2 + 5.52, next, 0.96, 1.55)
      for (const [a, end, ya, yb] of [
        [z, next, y, y2],
        [next, z, y2, y],
      ])
        b.beam(
          'wood',
          iron,
          x,
          ya + 3.61,
          a,
          x,
          ya + 5.42 + (yb - ya) * 0.21,
          a + (end - a) * 0.21,
          0.42,
          0.49,
        )
    }
  }
  b.beam('wood', iron, -15.86, y + 5.57, z, -8.15, y + 5.57, z, 0.39)
  if (next > z) {
    b.beam('roof', slate, -12, y + 6.01, z, -12, y2 + 6.01, next, 8.4, 0.62)
    b.beam('metal', brass, -7.76, y + 6.05, z, -7.76, y2 + 6.05, next, 0.11, 0.21)
  }
}
function carriage(b, z, express) {
  const y = ridge(z),
    x = express ? 7.53 : -7.9,
    d = 9.1
  for (const i of sides) {
    b.box('metal', bronze, x + i * 1.11, y + 0.08, z, 0.17, 0.13, 20)
    for (const j of sides)
      b.pipe('metal', iron, x + i * 1.1, y + 0.67, z + j * 2.83, x + i * 1.76, y + 0.67, z + j * 2.83, 0.69)
  }
  b.box('wood', 0x873822, x, y + 2.23, z, 3.18, 2.76, d)
  b.box('roof', slate, x, y + 3.66, z, 3.6, 0.47, d + 0.49)
  for (const i of sides) {
    for (const h of [1.32, 3.31]) b.box('metal', brass, x + 1.62 * i, y + h, z, 0.11, 0.11, d)
    for (let j = -2; j <= 2; j++) b.box('glow', gold, x + 1.62 * i, y + 2.48, z + j * 1.62, 0.07, 1.21, 1.23)
    lamp(b, x + 1.18 * i, y + 2.01, z + 4.77, 1.23, gold)
  }
  b.box('wood', iron, x, y + 2.12, z + 4.61, 1.57, 2.41, 0.2)
}
function scale(b, x, y, z) {
  b.drum('stone', limestone, x, y + 0.5, z, 0.58, 0.82, 1, 8)
  b.drum('metal', brass, x, y + 1.95, z, 0.09, 0.16, 2.23)
  b.beam('metal', brass, x - 1.67, y + 2.99, z, x + 1.67, y + 2.99, z, 0.144)
  for (const s of sides) {
    for (const p of sides)
      b.beam('metal', brass, x + 1.35 * s, y + 3, z, x + 1.35 * s + p * 0.46, y + 1.76, z, 0.043)
    b.drum('metal', bronze, x + 1.35 * s, y + 1.67, z, 0.57, 0.35, 0.23)
    b.sphere('glow', ice, x + 1.35 * s, y + 1.94, z, 0.22, 0.21, 0.23)
  }
}
function furnishings(b) {
  for (const i of [1, 2, 8, 9]) {
    const { x, z } = stations[i],
      u = x - OTHRYS,
      v = z - 2.6,
      y = ridge(z)
    if (i === 1) scale(b, u, y, v)
    else {
      b.drum('stone', slate, u, y + 0.52, v, 0.86, 1.08, 1.04, 8)
      b.drum('metal', brass, u, y + 1.06, v, 0.93, 0.91, 0.15, 8)
      if (i === 2)
        for (let k = -1; k <= 1; k++)
          b.sphere('stone', limestone, u + k * 0.54, y + 1.28 + 0.07 * k, v, 0.216, 0.19 + 0.071 * k, 0.21)
      else gear(b, u, y + 2.19, v, 1.31, 18, scarlet, true)
    }
  }
  for (const i of [3, 10]) {
    const { x, z } = stations[i],
      u = x - OTHRYS,
      v = z - 4.5,
      y = ridge(z)
    for (const s of sides) {
      b.drum('stone', slate, u + s * 2.45, y + 4, v, 0.65, 0.76, 8, 8)
      lamp(b, u + s * 1.94, y + 3, v, 1.44, gold, true)
    }
    b.box('metal', bronze, u, y + 8.1, v, 8, 0.56, 1.6)
    b.box('dark', 0x08060c, u, y + 3.56, v - 0.61, 4.8, 7.67, 0.88)
    gear(b, u, y + 8.43, v + 0.74, 2.51, 18, i === 3 ? scarlet : ice)
  }
}
export function cities(root, piece) {
  const groups = []
  for (let i = 0; i < othrysLots.length; i += 4) {
    groups.push(
      piece((b) => {
        for (let k = i; k < Math.min(i + 4, othrysLots.length); k++) townhouse(b, ...othrysLots[k], k)
      }),
    )
  }
  for (const z of gates) groups.push(piece((b) => portico(b, z)))
  for (const span of galleries)
    for (let i = 0; i < span.length; i += 6)
      groups.push(
        piece((b) => {
          for (let j = i; j < Math.min(i + 6, span.length); j++) arcade(b, span[j], span[j + 1] ?? span[j])
        }),
      )
  for (const z of [720, 660, -280]) groups.push(piece((b) => carriage(b, z, z !== 720)))
  piece(furnishings)
  const wheel = piece((b) => gear(b, 0, 0, 0, 13.43, 48, scarlet, true))
  wheel.position.set(0, ridge(-362) + 24.75, -362)
  const clock = piece((b) => gear(b, 0, 0, 0, 6.34, 24, ice))
  clock.position.set(0, ridge(643) + 17.44, 643)
  return {
    groups,
    tick: (w, p) => {
      wheel.rotation.z = p.othrysQuest >= 5 ? 0 : 0.26 * sin(w.time * 0.078) + 0.21
      clock.rotation.z = -w.time * 0.08
    },
  }
}
