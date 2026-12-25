import * as T from 'three'
import { barrel, lantern } from './village.js'
import { doorSeal, frontage, lancet } from './city.js'
import { storyMask } from '../../world/stories.js'
import { windowLight, nightDome } from '../daylight.js'
import { palaceSteps, cathedralTheme } from './palace.js'
import { palaceHeight } from '../../world/palace-plan.js'
import { finishNow } from '../slices.js'

const { sin, cos, PI } = Math
const TAU = 2 * PI
const sides = [-1, 1]
const bronze = 0xac7340,
  gold = 0xf2bc69,
  iron = 0x493e3b,
  dark = 0x271e27,
  stone = 0x817780,
  pale = 0xd2c3ad,
  ash = 0x585360,
  oak = 0xa76135,
  walnut = 0x56352c,
  scarlet = 0x852541,
  jade = 0x268e86,
  azure = 0x599cef,
  ice = 0x89faff,
  flame = 0xff972d

function band(b, type, color, x, y, z, r, w, h, n = 36) {
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n
    b.box(type, color, x + sin(a) * r, y, z + cos(a) * r, (r + w / 2) * 2 * Math.tan(PI / n), h, w, a)
  }
}

function candle(b, x, y, z, h = 0.37) {
  b.drum('metal', bronze, x, y + 0.035, z, 0.126, 0.112, 0.07, 8)
  b.drum('plaster', 0xffe6af, x, y + h / 2, z, 0.06, 0.073, h, 8)
  b.sphere('glow', 0xffb135, x, y + h + 0.088, z, 0.046, 0.138, 0.046)
}

function door(b, hall, z) {
  const f = frontage(b, 0, z, PI)
  f.box('stone', stone, 0, 1.95, 0, 4.52, 4.23, 0.27)
  for (const s of sides) {
    f.box('wood', walnut, 0.87 * s, 1.88, 0.18, 1.71, 3.55, 0.18)
    for (const k of [0.63, 2.88]) f.box('metal', bronze, 0.93 * s, k, 0.33, 1.52, 0.13, 0.09)
    for (let i = 0; i < 5; ++i) f.box('wood', dark, s * (0.13 + i * 0.38), 1.88, 0.281, 0.03, 3.52, 0.02)
    f.box('stone', pale, s * 1.93, 2, 0.19, 0.34, 4.14, 0.32)
    lantern(b, ...f.point(s * 2.35, 2.12, 0.41), true)
  }
  f.box('stone', pale, 0, 4.02, 0.16, 4.41, 0.4, 0.46)
  doorSeal(f, hall, 0.38, 1.92, 0.56)
}

function runner(b, x, z, w, d, color) {
  b.box('cloth', color, x, 0.13, z, w, 0.049, d)
  for (const s of sides) {
    for (const inset of [0.095, 0.224])
      b.box('cloth', gold, x + s * (w / 2 - inset), 0.158, z, 0.048, 0.012, d)
    for (let j = 0; j < Math.floor(d / 0.69); j++) {
      const v = z - d / 2 + 0.37 + j * 0.69
      b.box('cloth', gold, x + s * (w / 2 - 0.16), 0.166, v, 0.17, 0.013, 0.17, PI / 4)
    }
  }
}

// A Gothic arch is two arcs meeting at the apex. Sweep it between
// column pairs and diagonally across each vaulted bay.
function arch(b, [ax, az], [bx, bz], spring, rise, width, tint = pale) {
  for (const flip of [false, true]) {
    const point = (u) => {
      const t = flip ? 1 - u : u
      return [ax + (bx - ax) * t, spring + rise * Math.sqrt((1 - (1 - u) ** 2) / 0.75), az + (bz - az) * t]
    }
    for (let i = 0; i < 10; i++) {
      const a = point(i ** 2 / 200),
        c = point((i + 1) ** 2 / 200)
      b.beam('stone', tint, ...a, ...c, width)
      if (width > 0.26 && i % 3 === 0) b.sphere('stone', stone, ...a, width * 0.69, width * 0.7, width * 0.69)
    }
  }
}

function pillar(b, x, z, r, h, metal = false) {
  const kind = metal ? 'metal' : 'stone'
  const color = metal ? bronze : pale
  b.drum('stone', stone, x, h / 2, z, r * 0.65, r * 0.82, h, 12)
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8
    b.drum(
      kind,
      i % 2 ? ash : color,
      x + sin(a) * r * 0.69,
      h * 0.5,
      z + cos(a) * r * 0.69,
      r * 0.114,
      r * 0.18,
      h - 0.14,
      6,
    )
  }
  for (const [y, scale, height] of [
    [0.28, 1.04, 0.36],
    [0.56, 0.94, 0.18],
    [0.96, 0.89, 0.16],
    [h - 0.74, 0.86, 0.14],
    [h - 0.33, 0.97, 0.31],
    [h, 1.06, 0.22],
  ])
    b.drum(kind, color, x, y, z, r * scale, r * scale, height, 12)
  b.drum('metal', gold, x, 0.81, z, r * 0.96, r * 0.96, 0.062, 12)
  for (const y of [2.78, h - 0.54]) b.drum('metal', bronze, x, y, z, r * 0.92, r * 0.92, 0.082, 12)
}

// Alternating pointed petals with thin blackened lead between the panes.
function rose(f, y, r, depth = 0) {
  const ray = (j, radius, d = 0) => [
    radius * r * sin((j * TAU) / 24),
    y + radius * r * cos((j * TAU) / 24),
    depth + d,
  ]
  for (let i = 0; i < 24; i++) {
    const hue = i % 2 ? 0x346cc7 : 0xb02259
    const a = ray(i + 0.02, 0.926),
      c = ray(i + 0.98, 0.926),
      tip = ray(i + 0.5, 0.335)
    f.face('glow', hue, [a, c, tip])
    f.face('glow', 0xffc666, [ray(i + 0.09, 0.95), ray(i + 0.91, 0.95), ray(i + 0.5, 0.799, 0.018)])
    f.face('glow', i % 2 ? 0x72e0df : 0x9f4dc7, [ray(i, 0.87), ray(i + 0.47, 0.34), ray(i - 0.47, 0.34)])
    f.face('glow', i % 2 ? gold : 0xff9f35, [ray(i, 0.31), ray(i + 1, 0.31), ray(0, 0)])
    for (const [d, kind, color, w] of [
      [0.315, 'metal', bronze, 0.047],
      [0.936, 'metal', gold, 0.032],
      [1, 'stone', pale, 0.082],
      [1.09, 'stone', stone, 0.061],
    ])
      f.beam(kind, color, ray(i, d, 0.07), ray(i + 1, d, 0.07), r * w)
    const edge = ray(i, 0.94, 0.03)
    for (const k of sides) f.beam('metal', iron, edge, ray(i + k * 0.5, 0.34, 0.03), r * 0.013)
    if (i % 2) f.beam('stone', pale, ray(i, 0.925, 0.058), ray(i, 0.344, 0.058), r * 0.032)
    f.beam('metal', iron, ray(0, 0, 0.03), ray(i, 0.33, 0.03), r * 0.016)
  }
}

function chandelier(b, z, h, r) {
  band(b, 'metal', bronze, 0, h, z, r, 0.12, 0.19, 18)
  b.drum('metal', iron, 0, h + 3, z, 0.046, 0.064, 6, 6)
  b.drum('metal', gold, 0, h - 0.19, z, 0.3, 0.091, 0.8)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6,
      x = sin(a) * r,
      v = z + cos(a) * r
    candle(b, x, h + 0.13, v)
    if (i % 3 === 0) {
      b.beam('metal', iron, x, h, v, 0, h + 1.81, z, 0.054)
      b.beam('metal', bronze, x, h, v, 0, h - 0.16, z, 0.093)
    }
  }
  b.light(0, h + 0.5, z, flame, 27, 3.6)
}

function votive(b, x, z, alt) {
  if (alt) {
    b.box('stone', pale, x, 0.81, z, 3.6, 1.42, 1.6)
    b.box('tile', pale, x, 1.48, z, 4.2, 0.26, 1.79)
    b.box('cloth', scarlet, x, 0.89, z + 0.93, 1.37, 1.44, 0.05)
    b.box('cloth', gold, x, 0.91, z + 0.97, 0.62, 0.62, 0.03, 0, PI / 4)
  } else {
    for (const [y, top, bot, h] of [
      [0.23, 1.18, 1.24, 0.23],
      [0.5, 0.75, 1.13, 0.37],
      [0.97, 0.59, 0.78, 0.62],
      [1.43, 1.19, 0.54, 0.42],
    ])
      b.drum('stone', pale, x, y, z, top, bot, h, 10)
  }
  b.drum('metal', bronze, x, 1.69, z, 1.04, 0.83, 0.14)
  b.drum('metal', dark, x, 1.88, z, 0.7, 0.35, 0.4)
  b.drum('metal', gold, x, 2.09, z, 0.69, 0.74, 0.19)
  b.drum('dark', dark, x, 2.19, z, 0.61, 0.6, 0.05)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    b.drum('metal', gold, x + sin(a) * 0.67, 2.34, z + cos(a) * 0.67, 0.02, 0.1, 0.44, 5)
  }
  if (alt)
    for (const side of sides)
      for (let j = 0; j < 4; j++)
        candle(b, x + side * (1.15 + j * 0.25), 1.62, z + 0.27 * sin(j), 0.25 + j * 0.082)
}

function* cathedral(b, hall) {
  const { box, beam, drum } = b
  box('tile', 0x9095a0, 0, 0, 0.25, 24.01, 0.2, 38.5)
  for (const s of sides) {
    box('tile', 0x9095a0, s * 15.5, 0, -4, 7, 0.2, 11)
    const end = frontage(b, s * 19.33, -4, (-s * PI) / 2)
    rose(frontage(b, s * 18.81, -4, (-s * PI) / 2), 9.84, 1.99)
    yield
    for (const x of sides) {
      end.box('stone', pale, x * 4.45, 5.6, 0.18, 0.64, 11.4, 0.74)
      if (x > 0) for (const z of [-9.64, 1.64]) box('stone', stone, s * 15.97, 6, z, 7.88, 12, 0.54)
    }
    for (const [z, d] of [
      [10.5, 18.55],
      [-14.5, 9.96],
    ]) {
      box('stone', stone, s * 12.69, 7, z, 0.68, 14, d)
      const face = frontage(b, s * 12.32, z, (-s * PI) / 2)
      const count = d > 10 ? 3 : 2
      for (let j = 0; j < count; j++) {
        const u = ((j - (count - 1) / 2) * d) / count
        for (const sign of sides)
          lancet(face, u + sign * 0.91, 1.93, 0.035, 1.46, 7.65, sign === s ? 0x4f90eb : 0xbc3568)
        face.box('stone', pale, u, 10.22, 0.13, d / count, 0.32, 0.71)
        rose(frontage(b, s * 12.27, z + s * u, (-s * PI) / 2), 11.97, 1.31)
        yield
      }
    }
    const apse = frontage(b, 0, s * 19.47, s < 0 ? 0 : PI)
    if (s > 0) apse.box('stone', ash, 0, 7.91, -0.44, 25.9, 16.2, 0.85)
    else {
      apse.box('stone', ash, 0, 7.91, -0.44, 9.06, 16.2, 0.85)
      for (const side of sides) apse.box('stone', ash, side * 11.2, 7.91, -0.44, 3.41, 16.2, 0.85)
    }
    rose(apse, 9.1, 4.71, 0.12)
    yield
    for (const side of sides) {
      for (let i = s < 0 ? 2 : 0; i < 3; i++)
        lancet(apse, side * (7 + i * 1.97), 1.8, 0.06, 1.44, 9 - i * 0.93, i === 1 ? 0xad284a : azure)
      for (let i = 0; i < 5; i++) {
        const a = side * (i * 0.82 + 0.41)
        if (s < 0) {
          apse.box('metal', bronze, a, 1.89, 0.23, 0.7, 3.1, 0.3)
          apse.box('glow', i % 2 ? 0xa53558 : 0xf38f2c, a, 2.08, 0.41, 0.42, 2.17, 0.09)
        }
      }
    }
    for (const z of [-16, -10, 2, 9, 16]) {
      yield
      if (s > 0) arch(b, [-6.7, z], [6.7, z], 7.6, 7.6, 0.48)
      if (s > 0) for (const u of [-0.88, 0.88]) arch(b, [-6.7, z + u], [6.7, z + u], 7.56, 7.61, 0.12, ash)
      lantern(b, s * 5.96, 2.41, z, true)
      beam('metal', bronze, s * 6.7, 2.8, z, s * 5.96, 2.8, z, 0.097)
      for (const y of [4, 6.7]) box('cloth', gold, s * 6.7, y, z + 0.98, 1.18, 0.068, 0.07)
      box('cloth', scarlet, s * 6.7, 5.38, z + 0.94, 1.21, 3.18, 0.071)
      box('metal', gold, s * 6.7, 5.38, z + 1, 0.59, 0.59, 0.065, 0, PI / 4)
    }
    for (const [a, c] of [
      [-16, -10],
      [-10, 2],
      [2, 9],
      [9, 16],
    ]) {
      arch(b, [s * 6.7, a], [s * 6.7, c], 7.7, 5.22, 0.51)
      arch(b, [s * 6.7, a], [-s * 6.7, c], 7.72, 7.58, 0.26, ash)
    }
    for (const z of [-7, -1]) {
      arch(b, [s * 11.3, z], [s * 18.98, z], 7.7, 3.48, 0.29)
      lantern(b, s * 10.64, 2.25, z, true)
    }
    arch(b, [s * 11.3, -7], [s * 11.3, -1], 7.61, 3.4, 0.43)
    // Sloping outer vault, clerestory and gold inlay on the crossing.
    box('stone', ash, s * 9.56, 13.7, 0, 6.2, 0.58, 39.6, 0, -s * 0.28)
    box('stone', ash, s * 3.35, 14.57, 0, 7.58, 0.58, 39.6, 0, -s * 0.396)
    box('tile', stone, s * 15.92, 12, -4, 7.84, 0.32, 10.9)
    box('metal', bronze, s * 7.9, 0.12, 0, 0.11, 0.015, 38)
    box('metal', gold, s * 9.08, 0.12, 0, 0.049, 0.015, 38)
    for (const z of [-15, -10, 2, 9, 16]) box('metal', bronze, s * 9.81, 0.12, z, 5.07, 0.015, 0.11)
    yield
  }
  door(b, hall, 19.36)
  runner(b, 0, 3.45, 3.63, 31.43, scarlet)
  for (const [x, z, r, kind] of hall.circles) {
    if (kind === 'pillar') pillar(b, x, z, r, 7.9)
    else votive(b, x, z, false)
  }
  for (const [x, z, w, d, kind] of hall.rects) {
    if (kind === 'altar') {
      votive(b, x, z, true)
      continue
    }
    box('wood', oak, x, 0.69, z, w, 0.131, d)
    box('wood', walnut, x, 1.04, z + 0.33, w, 0.86, 0.124)
    box('wood', oak, x, 1.46, z + 0.33, w + 0.06, 0.096, 0.18)
    for (const s of sides) {
      box('wood', walnut, x + s * (w * 0.5 - 0.13), 0.71, z, 0.18, 1.24, 0.82)
      drum('wood', oak, x + s * (w * 0.5 - 0.13), 1.42, z + 0.25, 0.03, 0.096, 0.47, 6)
    }
  }
  for (const z of [-13, -4, 5, 12]) chandelier(b, z, 7.16, 1.76)
  yield
  for (const r of [3.38, 3.74, 4.85]) band(b, 'metal', gold, 0, 0.18, -4, r, 0.097, 0.022, 64)
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16
    box('metal', bronze, 4.24 * sin(a), 0.18, -4 + 4.24 * cos(a), 0.61, 0.019, 0.61, a + PI / 4)
  }
  yield* palaceSteps(b, cathedralTheme, true)
}

// Armillary circles of varying inclination. Their frames turn independently
// around the sun, with the planets mounted on the orbital axle.
function mechanism(region) {
  const globe = new T.Group()
  const rings = []
  const sun = region(0, 0)
  sun.sphere('glow', 0xffaf39, 0, 0, 0, 0.91, 0.91, 0.91, true)
  for (let i = 0; i < 32; i++) {
    const a = (TAU * i) / 32
    sun.beam('glow', gold, cos(a) * 0.81, sin(a) * 0.81, 0, cos(a) * 1.13, sin(a) * 1.13, 0, 0.035)
  }
  globe.add(sun.finish().group)
  for (let i = 0; i < 5; i++) {
    const radius = 1.38 + i * 0.51,
      b = region(0, 0),
      pivot = new T.Group()
    band(b, 'metal', gold, 0, 0, 0, radius, 0.06, 0.12, 48)
    const r = i === 4 ? 0.38 : i === 3 ? 0.25 : 0.19
    b.sphere('glow', [0xf44946, 0x5987ef, 0x57f9eb, 0xd78de1, 0xfcaa53][i], radius, 0, 0, r, r, r, true)
    if (i === 4) {
      band(b, 'metal', gold, radius, 0, 0, 0.58, 0.12, 0.038, 24)
      for (let j = 0; j < 48; j++) {
        const a = (TAU * j) / 48
        b.box('metal', gold, radius * sin(a), 0.11, radius * cos(a), 0.053, j % 4 ? 0.19 : 0.39, 0.094, a)
      }
    }
    const group = b.finish().group
    pivot.add(group)
    pivot.rotation.set(0.34 + i * 0.29, i * 1.09, 0.46 * sin(i))
    globe.add(pivot)
    rings.push(group)
  }
  globe.position.y = 4.37
  return {
    globe,
    turn(t) {
      globe.rotation.y = 0.094 * t
      for (const [i, ring] of rings.entries()) ring.rotation.y = t * (0.48 - i * 0.058) + i * 1.7
    },
  }
}

function plinth(b, x, z, r) {
  for (const [y, top, bot, h] of [
    [0.23, 1, 0.97, 0.25],
    [0.5, 0.57, 0.97, 0.32],
    [0.92, 0.68, 0.57, 0.57],
    [1.39, 0.94, 0.54, 0.39],
  ])
    b.drum('tile', 0x5d7394, x, y, z, top * r, bot * r, h, 12)
  for (const [y, d] of [
    [0.41, 0.91],
    [1.18, 0.69],
    [1.64, 0.98],
  ])
    b.drum('metal', gold, x, y, z, d * r, d * r, 0.14, 12)
}

// Tripod and angled, stepped brass telescope trained on the skylight.
function lunette(b, x, z) {
  for (let i = 0; i < 3; i++) {
    const a = (TAU * i) / 3
    b.beam('wood', walnut, x, 2.4, z, x + sin(a) * 1.2, 0.19, z + cos(a) * 1.2, 0.218)
    b.drum('metal', gold, x + sin(a) * 1.2, 0.26, z + cos(a) * 1.2, 0.16, 0.19, 0.28, 6)
  }
  b.drum('metal', bronze, x, 2.3, z, 0.32, 0.49, 0.42)
  for (const s of sides) {
    b.beam('metal', gold, x, 2.32, z, x + s * 0.54, 3.04, z, 0.138)
    b.sphere('metal', gold, x + 0.54 * s, 3.04, z, 0.19)
    b.box('metal', gold, x + 0.48 * s, 2.76, z, 0.107, 0.78, 0.141)
  }
  const theta = 0.67
  const p = (t) => [x, 3.04 + t * sin(theta), z - t * cos(theta)]
  for (const [t, n, r, col] of [
    [-1.6, 0.41, 0.13, iron],
    [-1.11, 0.82, 0.22, bronze],
    [0.45, 2.42, 0.37, iron],
    [2.43, 1.52, 0.47, bronze],
    [3.3, 0.28, 0.59, gold],
  ]) {
    b.pipe('metal', col, ...p(t - n / 2), ...p(t + n / 2), r)
    for (const sign of sides)
      b.pipe('metal', gold, ...p(t + n * 0.46 * sign - 0.061), ...p(t + n * 0.46 * sign + 0.061), r + 0.052)
  }
  b.pipe('glow', azure, ...p(3.42), ...p(3.49), 0.46)
}

function observatory(b, hall) {
  const { drum, beam, box } = b
  drum('tile', 0x5e7184, 0, -0.18, 0, 16.3, 16.3, 0.56, 48)
  for (const r of [2.4, 2.68, 4.2, 6.6, 6.9, 9.3, 11.65, 12.09, 14.01]) {
    band(b, 'metal', gold, 0, 0.122, 0, r, 0.088, 0.028, 72)
  }
  for (let j = 0; j < 96; j++) {
    const a = (j * TAU) / 96
    box('metal', gold, 11.23 * sin(a), 0.125, 11.23 * cos(a), 0.119, 0.038, j % 4 ? 0.43 : 0.88, a)
    if (j % 8 === 0) {
      box('metal', gold, sin(a) * 7, 0.12, cos(a) * 7, 0.092, 0.03, 8.35, a)
      box('metal', bronze, sin(a) * 7.83, 0.14, cos(a) * 7.83, 0.87, 0.065, 0.87, a + PI / 4)
      box('glow', ice, sin(a) * 7.83, 0.19, cos(a) * 7.83, 0.43, 0.015, 0.43, a + PI / 4)
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    const f = frontage(b, -sin(a) * 15.9, -cos(a) * 15.9, a)
    f.box('stone', 0x435066, 0, 4.41, 0, 8.57, 9.4, 0.74)
    for (const y of [0.41, 3.44, 8.66]) f.box('metal', bronze, 0, y, 0.32, 8.53, 0.39, 0.45)
    if (i !== 6) {
      for (let k = 0; k < 8; k++) f.box('wood', walnut, (k - 3.5) * 0.81, 1.96, 0.41, 0.71, 2.43, 0.15)
      for (let j = 0; j < 3; j++)
        lancet(f, (j - 1) * 1.95, 3.71, 0.41, 1.54, j === 1 ? 4.69 : 3.74, j === 1 ? 0x4997ca : 0x3c687e)
      for (const s of sides) lantern(b, ...f.point(s * 3, 2.6, 0.93), s === 1)
    }
    for (const r of [13.52, 15.42]) {
      const ray = (j) => [
        sin(a + PI / 12) * r * cos(j),
        8.56 + r * sin(j) * 0.83,
        cos(a + PI / 12) * r * cos(j),
      ]
      for (let j = 0; j < 13; j++) {
        beam('metal', r < 15 ? bronze : gold, ...ray(j * 0.11), ...ray((j + 1) * 0.11), r < 15 ? 0.21 : 0.09)
      }
    }
    const point = (k) => [13.56 * sin(k), 13.56 * cos(k)]
    arch(b, point(a - PI / 12), point(a + PI / 12), 5.24, 3.24, 0.31, 0xb9975a)
  }
  for (const y of [8.44, 8.89, 12.9, 15.6, 18.19]) {
    const radius = 13.49 * Math.sqrt(1 - ((y - 8.5) / 11.3) ** 2)
    band(b, 'metal', bronze, 0, y, 0, radius, 0.19, 0.21, 48)
  }
  for (const [x, z, r, kind] of hall.circles) {
    if (kind === 'pillar') {
      pillar(b, x, z, r, 5.48, true)
      continue
    }
    if (kind === 'telescope') {
      lunette(b, x, z)
    } else {
      plinth(b, x, z, r)
      if (kind === 'prism') {
        for (const s of sides)
          drum('glow', 0x54b8dd, x, 2.88 + s * 0.49, z, s > 0 ? 0.015 : 0.58, s > 0 ? 0.58 : 0.015, 0.98, 6)
        for (let i = 0; i < 3; i++)
          band(b, 'metal', bronze, x, 2.98 + (i - 1) * 0.73, z, 0.89, 0.059, 0.071, 20)
      } else {
        drum('metal', bronze, 0, 2.31, 0, 0.18, 0.55, 1.27)
        b.light(0, 4.33, 0, 0xffcb70, 68, 6.42)
      }
    }
  }
  const [x, z, w, d] = hall.rects[0]
  plinth(b, x, z, 1.01)
  box('wood', walnut, x, 1.78, z, w, 0.16, d)
  box('metal', gold, x, 1.871, z, w - 0.1, 0.032, d - 0.09)
  box('dark', 0x132339, x, 1.899, z, w - 0.27, 0.026, d - 0.23)
  for (let i = 0; i < 44; i++)
    b.sphere('glow', i % 3 ? ice : gold, x + 0.93 * sin(i * 8.74), 1.935, z + cos(i * 13) * 0.61, 0.024)
  for (let r = 0.29; r < 0.74; r += 0.18) band(b, 'metal', gold, x, 1.93, z, r, 0.015, 0.019, 20)
  door(b, hall, 15.41)
}

const dyes = [0xa13255, 0x0d7670, 0x385c8b, 0xb87d33, 0x95a591, 0x6a2e43]
function shelf(b, x, z, index) {
  const { box, drum } = b
  const side = Math.sign(x)
  box('wood', walnut, x + side * 0.52, 2.38, z, 0.15, 4.76, 8)
  for (const a of [-4, 0, 4]) box('wood', oak, x, 2.3, z + a, 1.19, 4.63, 0.19)
  for (let i = 0; i < 5; i++) {
    const y = 0.18 + i * 1.1
    box('wood', oak, x, y, z, 1.19, 0.12, 8)
    if (i === 4) break
    for (let j = 0; j < 20; j++) {
      const v = z + (j - 9.5) * 0.381
      const color = dyes[(i * 3 + j * 5) % dyes.length]
      const h = 0.68 + 0.22 * sin(i + j * 8.4)
      if (index === 3) {
        box('cloth', color, x, y + 0.08 + h / 2, v, 0.71, h, 0.34)
        for (const t of [0.125, h - 0.034])
          box('metal', bronze, x - side * 0.36, y + 0.08 + t, v, 0.05, 0.058, 0.33)
      } else if (index === 4) {
        if (j % 2) continue
        for (let k = 0; k < 4; k++)
          box('cloth', dyes[(j + i + k) % 6], x, y + 0.18 + k * 0.172, v, 0.88, 0.16, 0.68)
      } else if (index === 5) {
        if (j % 3) continue
        if ((j + i) % 2) {
          for (let k = 0; k < 2 + ((j + i) % 3); k++)
            box('metal', k % 2 ? bronze : gold, x, y + 0.17 + k * 0.179, v, 0.65, 0.16, 0.51, 0.24 * k)
        } else {
          drum('metal', bronze, x, y + 0.18, v, 0.32, 0.32, 0.19, 8)
          drum('metal', iron, x, y + 0.28 + h * 0.36, v, 0.18, 0.26, h * 0.71, 8)
          drum('metal', gold, x, y + 0.28 + h * 0.71, v, 0.18, 0.19, 0.031, 8)
        }
      } else {
        if ((i + j * 7) % 5 === 0) continue
        drum('metal', color, x, y + 0.08 + h * 0.33, v, 0.114, 0.151, h * 0.67, 8)
        drum('metal', color, x, y + 0.07 + h * 0.74, v, 0.042, 0.101, h * 0.26, 8)
        drum('wood', oak, x, y + 0.073 + h * 0.88, v, 0.047, 0.046, 0.09, 6)
      }
    }
  }
}

function counter(b, [x, z, w, d, kind], index) {
  const { box, beam, drum } = b
  const top = 1.2
  box('wood', oak, x, top - 0.12, z, w, 0.24, d)
  for (const side of sides)
    for (const other of sides)
      box('wood', walnut, x + side * (w / 2 - 0.17), 0.54, z + other * (d / 2 - 0.17), 0.22, 1.09, 0.22)
  if (kind === 'bar') {
    box('wood', walnut, x, 0.61, z + 0.41, w, 1.04, 0.27)
    for (let j = 0; j < 4; j++) {
      const t = x + (j - 1.5) * 0.76
      drum('metal', bronze, t, 1.36, z, 0.131, 0.17, 0.35)
      drum('plaster', pale, t, 1.55, z, 0.134, 0.135, 0.06)
    }
  } else if (kind === 'books') {
    box('wood', walnut, x, 2.55, z - 0.6, w, 2.89, 0.19)
    for (let j = 0; j < 4; j++) {
      const y = 1.2 + j * 0.81
      box('wood', walnut, x, y, z - 0.19, w, 0.14, 0.95)
      if (j === 3) break
      for (let k = 0; k < 14; k++) {
        const a = x + (k - 6.5) * 0.29
        box('cloth', dyes[(j + k) % 6], a, y + 0.39, z - 0.12, 0.271, 0.61, 0.54)
        box('metal', bronze, a, y + 0.51, z + 0.16, 0.23, 0.043, 0.039)
      }
    }
  } else if (kind === 'loom') {
    for (const s of sides) {
      box('wood', oak, x + 1.8 * s, 2.31, z, 0.24, 2.62, 0.31)
      box('wood', walnut, x, 2.38 + 1.03 * s, z, 4.1, 0.21, 0.23)
    }
    for (let k = 0; k < 46; k++) {
      const u = x + (k - 22.5) * 0.065
      beam('cloth', pale, u, 1.32, z + 0.14, u, 3.39, z + 0.14, 0.023)
      const h = 0.93 + 0.3 * sin(k * 0.48)
      box('cloth', dyes[k % 5], u, 1.3 + h / 2, z + 0.19, 0.068, h, 0.061)
    }
  } else if (kind === 'forge') {
    box('metal', iron, x, 1.49, z, 1.39, 0.72, 0.81)
    box('metal', ash, x, 1.91, z, 2.45, 0.24, 0.98)
    beam('wood', oak, x - 0.45, 2.08, z, x + 0.69, 2.08, z, 0.113)
    box('metal', bronze, x - 0.58, 2.19, z, 0.39, 0.39, 0.89)
    for (const s of sides) b.sphere('glow', flame, x + s * 1.6, 1.31, z, 0.31, 0.16, 0.31)
  } else {
    candle(b, x - 1, top, z, 0.49)
    if (index === 5) {
      helm(b, x, z)
      helm(b, x + 0.91, z)
      return
    }
    for (let i = 0; i < 4; i++) {
      const t = x + i * 0.35 - 0.3
      if (index === 2) drum('metal', bronze, t, 1.35, z, 0.12, 0.17, 0.32)
      else if (index === 3) box('plaster', pale, x, 1.26 + i * 0.097, z, 1.08, 0.09, 0.61, 0.33 * i)
      else {
        drum('cloth', dyes[i], t, 1.48, z, 0.119, 0.131, 0.54)
        for (const y of [1.223, 1.75]) drum('wood', oak, t, y, z, 0.147, 0.147, 0.052)
      }
    }
  }
}

// A hammered shield over crossed swords, and fluted helms on the shop benches.
function armory(b) {
  const x = 0,
    y = 4.02,
    z = -7.19
  for (const s of sides) {
    const p = (u, v = 0) => [x + s * (u - v) * 0.707, y + (u + v) * 0.707, z]
    b.beam('metal', iron, ...p(-1.85), ...p(-1.28), 0.138)
    b.sphere('metal', gold, ...p(-1.85), 0.125)
    b.beam('metal', gold, ...p(-1.28, -0.44), ...p(-1.28, 0.44), 0.101)
    b.beam('metal', pale, ...p(-1.2), ...p(1.59), 0.212)
    b.face('metal', pale, [p(1.53, -0.154), p(1.53, 0.154), p(1.99)])
  }
  b.pipe('metal', bronze, x, y, z + 0.13, x, y, z + 0.25, 0.957)
  b.pipe('metal', 0x455b70, x, y, z + 0.241, x, y, z + 0.31, 0.84)
  b.sphere('metal', gold, x, y, z + 0.32, 0.37, 0.37, 0.26, true)
  for (let i = 0; i < 16; ++i) {
    const a = (TAU * i) / 16
    b.sphere('metal', gold, 0.893 * cos(a), y + 0.893 * sin(a), z + 0.29, 0.053)
  }
}

function helm(b, x, z) {
  const y = 1.2
  b.drum('metal', iron, x, y + 0.31, z, 0.35, 0.43, 0.62)
  b.sphere('metal', bronze, x, y + 0.55, z, 0.39, 0.45, 0.39, true)
  b.drum('metal', gold, x, y + 0.57, z, 0.42, 0.42, 0.097)
  b.drum('metal', gold, x, y + 0.067, z, 0.44, 0.44, 0.06)
  b.box('metal', bronze, x, y + 0.37, z + 0.424, 0.103, 0.51, 0.08)
  b.box('metal', dark, x, y + 0.39, z + 0.38, 0.542, 0.122, 0.043)
  for (const s of sides) b.box('metal', gold, x + s * 0.301, y + 0.31, z + 0.28, 0.069, 0.51, 0.08)
  for (let i = 0; i < 9; i++) {
    const a = (i * PI) / 12
    b.sphere('cloth', scarlet, x, y + 0.62 + 0.52 * cos(a), 0.493 * sin(a) + z, 0.098, 0.21, 0.128)
  }
}

function taproom(b) {
  const z = -7.07
  b.beam('wood', oak, -2, 4.95, z, 2, 4.95, z, 0.142)
  for (const s of sides) {
    for (let i = 0; i < 3; i++) candle(b, s * (1.07 + i * 0.37), 2.64, z - 0.31, 0.21 + i * 0.13)
    b.beam('metal', iron, s * 1.72, 4.92, z, s * 1.72, 4.53, z, 0.039)
    lantern(b, s * 1.72, 4.1, z, true)
  }
  b.box('wood', walnut, 0, 3.8, z - 0.31, 2.4, 1.96, 0.14)
  for (const s of sides) {
    b.box('metal', bronze, s * 1.18, 3.8, z - 0.18, 0.12, 2.02, 0.16)
    b.box('metal', bronze, 0, 3.8 + s * 0.93, z - 0.18, 2.41, 0.121, 0.16)
  }
  for (const h of [3.06, 4.55]) b.drum('metal', gold, 0, h, z, 0.56, 0.67, 0.15, 8)
  b.drum('glow', flame, 0, 3.81, z, 0.49, 0.5, 1.36, 8)
  for (const x of [-0.35, 0, 0.35]) b.box('metal', bronze, x, 3.81, z + 0.47, 0.051, 1.41, 0.16)
  b.light(0, 3.76, z + 0.55, flame, 37, 2.73)
}

function shop(b, hall, index) {
  const { box, beam } = b
  box('wood', oak, 0, 0, 0, 15, 0.2, 17.2)
  box('wood', walnut, 0, 7.41, 0, 15, 0.27, 17.2)
  for (const s of sides) {
    box('plaster', 0xa18970, s * 7.61, 3.59, 0, 0.52, 7.42, 17.8)
    box('stone', 0xa29185, 0, 3.59, s * 8.65, 15.46, 7.42, 0.52)
    const f = frontage(b, 0, 8.35 * s, s === 1 ? PI : 0)
    for (const side of sides) {
      f.box('wood', walnut, side * 3.04, 3.58, 0.12, 0.28, 7.29, 0.34)
      lancet(f, side * 4.9, 1.28, 0.071, 2.21, 4.88, index === 4 ? ice : flame)
      lantern(b, ...f.point(side * 3.17, 2.39, 0.73), true)
    }
    f.box('wood', walnut, 0, 5.92, 0.17, 14.95, 0.32, 0.34)
    if (s < 0) {
      if (index === 2 || index === 5) {
        f.box('stone', pale, 0, 2.72, 0.24, 4.97, 5.54, 0.56)
        f.box('dark', dark, 0, 1.17, 0.57, 3.87, 2.46, 0.17)
        f.box('stone', pale, 0, 2.43, 0.57, 4.89, 0.42, 0.62)
        f.box('glow', flame, 0, 0.46, 0.74, 2.67, 0.66, 0.29)
        b.light(0, 1.03, -7.42, 0xff863b, 51, 3.81, true)
        for (const a of sides) b.light(a * 0.74, 0.91, -7.31, flame, 14, 1.62, true)
      } else {
        for (let j = -1; j < 2; j++) {
          f.box('cloth', dyes[j + 2], j * 1.51, 3.44, 0.14, 1.4, 4.37, 0.11)
          f.box('metal', gold, j * 1.51, 3.49, 0.22, 0.73, 0.73, 0.09, PI / 4)
        }
      }
    }
    for (const z of [-6.7, -2.8, 2.8, 6.7]) {
      box('wood', walnut, s * 4, 2.94, z, 0.41, 5.7, 0.45)
      beam('wood', oak, s * 4, 4.25, z, s * 2, 5.67, z, 0.24)
      if (s > 0) box('wood', walnut, 0, 5.74, z, 14.72, 0.37, 0.45)
    }
  }
  if (index === 5) armory(b)
  if (index === 2) taproom(b)
  door(b, hall, 8.36)
  runner(b, 0, 1.98, 3.32, 12.41, index === 4 ? jade : index === 5 ? 0x483459 : scarlet)
  for (const [x, z, r, kind] of hall.circles) {
    if (kind === 'barrel') barrel(b, x, z, 1.28)
    if (kind !== 'pillar') continue
    pillar(b, x, z, r, 5.7)
    lantern(b, x - Math.sign(x) * 0.53, 2.42, z, true)
  }
  for (const obj of hall.rects) {
    if (obj[4] === 'shelf') shelf(b, obj[0], obj[1], index)
    else if (obj[4] !== 'hearth') counter(b, obj, index)
  }
  chandelier(b, 0.31, 4.55, 1.19)
}

// Lights belong to the viewer's quest progress. The server owns the masks,
// while players inside the same room see one another at the same positions.
function visions(region, root, index) {
  const b = region(0, 0)
  if (index === 0) {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 3.54
      b.face('glow', 0xffda73, [
        [x - 1.11, 1.15, -18.48],
        [x + 1.1, 1.15, -18.48],
        [x + 0.75, 0.87, -18.48],
        [x - 0.74, 0.87, -18.48],
      ])
      b.beam('glow', gold, x - 0.25, 0.93, -18.48, x - 0.25, 3.54, -18.48, 0.052)
      b.face('glow', gold, [
        [x - 0.17, 1.34, -18.48],
        [x + 1.05, 1.34, -18.48],
        [x - 0.17, 3.42, -18.48],
      ])
      b.face('glow', 0xfe8043, [
        [x - 0.37, 1.48, -18.48],
        [x - 1.12, 1.48, -18.48],
        [x - 0.37, 2.88, -18.48],
      ])
    }
  } else {
    for (let i = -5; i <= 5; i++) {
      for (let j = 0; j < 4 - (Math.abs(i) % 3); j++)
        b.box('glow', gold, i * 0.63, 4 + j * 0.81, -15.19, 0.24, 0.46, 0.17)
    }
  }
  const vision = b.finish().group
  root.add(vision)
  return vision
}

export function furnish(region, hall, index, glyph) {
  return finishNow(furnishSteps(region, hall, index, glyph))
}

export function* furnishSteps(region, hall, index, glyph) {
  const b = region(hall.cx, 0, index === 0 ? palaceHeight : true)
  if (index === 0) yield* cathedral(b, hall)
  else if (index === 1) observatory(b, hall)
  else shop(b, hall, index)
  yield
  const data = b.finish()
  const root = data.group
  const shafts = windowLight(root, index)
  if (index > 1) {
    data.update = (t, hero, camera) => shafts(t, camera)
    return data
  }
  let movement, dome, thread
  if (index === 1) {
    movement = mechanism(region)
    root.add(movement.globe)
    dome = nightDome(root)
    const b = region(0, 0)
    b.beam('glow', ice, 10, 2.89, 0, 0, 3.12, -10, 0.039)
    thread = b.finish().group
    root.add(thread)
  }
  const vision = visions(region, root, index)
  const spots =
    index === 0
      ? [
          [-16, -4, 2.66],
          [16, -4, 2.66],
          [0, -14, 2.66],
        ]
      : [
          [-10, 0, 2.15],
          [10, 0, 2.9],
          [0, -10, 3.1],
        ]
  const runes = spots.map(([x, z, y]) => {
    const tint = index === 0 ? gold : ice
    const light = region(hall.cx, 0)
    light.light(x, y, z, tint, 42, 3.18, index === 0)
    const { group, lamps } = light.finish()
    group.position.x = 0
    const ring = glyph(tint, 4.7, 0.58)
    ring.position.set(x, 0.21, z)
    group.add(ring)
    root.add(group)
    data.lamps.push(...lamps)
    return { group, ring, lamps }
  })
  data.update = (t, hero, camera, world) => {
    const mask = hero ? storyMask(hero, index) : 0
    movement?.turn(world.time ?? t)
    dome?.(t, camera)
    shafts(t, camera)
    if (thread) thread.visible = Boolean(mask & 2)
    vision.visible = mask === 7
    for (const [i, { group, ring, lamps }] of runes.entries()) {
      group.visible = Boolean(mask & (1 << i))
      ring.rotation.y = t * 0.27
      for (const lamp of lamps) lamp.off = !group.visible
    }
  }
  return data
}
