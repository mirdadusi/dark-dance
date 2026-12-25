import { Group, Sphere } from 'three'
import { finishNow } from '../slices.js'
import { people } from '../actors/people.js'
import { breakables, REPAIR_SECONDS } from '../../core/breakables.js'
import { BUILDINGS } from '../../world/houses.js'
import { lantern } from './village.js'
import { stageResident } from '../actors/actors.js'
import { compactActors, reducedActors, sceneryQuality } from '../frame-budget.js'
import { residentFade } from '../camera.js'
import { wards } from '../../world/plan.js'
import { flyingButtresses, lanternTower } from './skyline.js'

const { PI, sin, cos } = Math
const turns = { south: 0, east: PI / 2, north: PI, west: -PI / 2 }
const stone = 0x91857c,
  pale = 0xd4c0a3,
  dark = 0x453636,
  oak = 0x895135
const brass = 0xd39342,
  iron = 0x403634,
  slate = 0x706684,
  copper = 0x48867b
const sides = [-1, 1]

// Place local elevations on any street frontage. Keeping this transform at
// build time lets a whole ward share the same draw calls for its materials.
export function frontage(b, x, z, angle) {
  const S = sin(angle),
    C = cos(angle)
  const point = (u, y, v) => [x + C * u + S * v, y, z - S * u + C * v]
  return {
    point,
    box(type, tint, u, y, v, w, h, d, roll, pitch) {
      b.box(type, tint, ...point(u, y, v), w, h, d, angle, roll, pitch)
    },
    beam(type, tint, a, end, size) {
      b.beam(type, tint, ...point(...a), ...point(...end), size)
    },
    face(type, tint, points) {
      b.face(
        type,
        tint,
        points.map((p) => point(...p)),
      )
    },
  }
}

function tenement(b, [x, z, w, d, stories, direction], idx, town) {
  const angle = turns[direction]
  const across = direction === 'east' || direction === 'west'
  const u = (across ? d : w) / 2,
    v = (across ? w : d) / 2
  const { box, beam, point, face } = frontage(b, x, z, angle)
  const plaster = (town ? [0xa7bab0, 0xdac6a0, 0xb69b87] : [0xc9906c, 0xcebd97, 0xbf9679])[idx % 3]
  const roof = town ? (idx % 2 ? copper : 0x638096) : idx % 2 ? slate : 0xac6155
  const silk = town ? 0x197e78 : 0xa12731
  const eaves = stories * 2.45 + 0.62,
    ridge = eaves + u * 0.83
  box('stone', stone, 0, 1.37, 0, 2 * u, 3.04, 2 * v)
  box('stone', pale, 0, 0.42, 0, 2 * u + 0.3, 0.24, 2 * v + 0.3)
  if (stories > 1) box('plaster', plaster, 0, (eaves + 2.8) / 2, 0, 2 * u, eaves - 2.8, 2 * v)
  for (const s of sides) {
    for (const t of sides) box('wood', dark, s * u, eaves / 2, t * v, 0.23, eaves, 0.23)
    face('plaster', plaster, [
      [-u, eaves, s * v],
      [u, eaves, s * v],
      [0, ridge, s * v],
    ])
    box('wood', dark, 0, (ridge + eaves) / 2, s * v, 0.18, ridge - eaves, 0.16)
    box(
      'roof',
      roof,
      (s * (u + 0.45)) / 2,
      ridge - (u + 0.45) * 0.415,
      0,
      (u + 0.52) * 1.3,
      0.19,
      2 * v + 1,
      -s * Math.atan(0.83),
    )
    for (const t of sides)
      beam('wood', oak, [s * (u + 0.5), eaves - 0.37, t * (v + 0.5)], [0, ridge + 0.1, t * (v + 0.5)], 0.17)
  }
  box('wood', dark, 0, ridge + 0.07, 0, 0.31, 0.19, v * 2 + 1.23)
  box('stone', stone, u * 0.49, ridge - 0.4, -0.5, 0.69, 2.53, 0.77)
  for (const k of [0.55, 0.84]) box('stone', pale, u * 0.49, ridge + k, -0.5, 0.9, 0.14, 0.98)

  for (let side = 0; side < 4; ++side) {
    const f = frontage(b, x, z, angle + (side * PI) / 2)
    const length = side % 2 ? v : u,
      outer = side % 2 ? u : v
    for (let j = 0; j < stories; j++) {
      const y = 1.75 + j * 2.45
      f.box('wood', dark, 0, y + 1.21, outer, length * 2 + 0.42, 0.26, 0.42)
      if (j) {
        f.box('wood', dark, 0, y, outer, 0.19, 2.4, 0.16)
        for (const s of sides)
          f.beam('wood', dark, [s * length, y, outer], [s * (length - 0.75), y - 1.11, outer], 0.13)
      }
      for (const s of sides) {
        const a = length * 0.55 * s
        const lit = (side + 2 * j + s + idx) % 4 !== 0
        f.box('stone', pale, a, y, outer, 1.19, 1.6, 0.19)
        f.box(lit ? 'glow' : 'dark', lit ? 0xe7782d : 0x1d1921, a, y, outer + 0.1, 0.87, 1.31, 0.05)
        f.box('metal', iron, a, y, outer + 0.13, 0.063, 1.33, 0.06)
        f.box('metal', iron, a, y + 0.19, outer + 0.13, 0.93, 0.07, 0.06)
        f.box('wood', oak, a, y - 0.76, outer + 0.11, 1.39, 0.14, 0.38)
      }
    }
  }
  box('wood', dark, 0, 1.31, v + 0.04, 1.48, 2.45, 0.21)
  box('wood', oak, 0, 1.28, v + 0.16, 1.15, 2.24, 0.09)
  for (const y of [0.61, 1.98]) box('metal', iron, 0, y, v + 0.22, 1.18, 0.11, 0.05)
  b.sphere('metal', brass, ...point(-0.4, 1.23, v + 0.24), 0.073)
  // Projecting shop signs, awnings, and timber brackets at walking height.
  box('wood', dark, u - 0.4, 3.54, v + 0.65, 0.13, 0.15, 1.51)
  for (const t of [0.62, 1.22]) box('metal', iron, u - 0.4, 3.31, v + t, 0.04, 0.4, 0.04)
  box('metal', brass, u - 0.4, 2.86, v + 0.92, 0.11, 0.76, 0.96)
  box('wood', dark, u - 0.4, 2.86, v + 0.92, 0.13, 0.62, 0.82)
  b.sphere('metal', brass, ...point(u - 0.4, 2.86, v + 0.92), 0.1, 0.23, 0.16)
  lantern(b, ...point(-0.9, 2.19, v + 0.34))
  // The gold lozenge is repeated on the inside of every accessible door.
  const [dx, , dz] = point(0, 0, v + 1.2)
  const house = BUILDINGS.find((h) => Math.hypot(h.x - dx, h.z - dz) < 0.1)
  if (house) {
    doorSeal(frontage(b, x, z, angle), house, v + 0.234, 1.61, 0.26)
    const [post, , edge] = point(u - 0.4, 0, v + 0.92)
    for (const sign of sides)
      doorSeal(frontage(b, post, edge, angle + (sign * PI) / 2), house, 0.105, 2.86, 0.24)
    doorSeal(frontage(b, post, edge, angle), house, 0.46, 2.86, 0.22)
  }
  if (idx % 3) {
    for (let j = -3; j <= 3; ++j) {
      const cloth = Math.abs(j) % 2 ? silk : 0xd8bd96
      box('cloth', cloth, j * 0.43, 2.92, v + 0.72, 0.433, 0.059, 1.76, 0, 0.28)
      box('cloth', cloth, j * 0.43, 2.54, v + 1.56, 0.433, 0.28, 0.05)
    }
    for (const s of sides) beam('wood', oak, [s * 1.41, 2.1, v], [s * 1.41, 2.67, v + 1.48], 0.09)
  }
}

export function doorSeal(f, house, depth, y, r) {
  const brass = 0xfac779
  f.box('metal', brass, 0, y, depth, r * 1.72, r * 1.72, 0.061, PI / 4)
  f.box('dark', iron, 0, y, depth + 0.045, r * 1.41, r * 1.41, 0.054, PI / 4)
  f.box('glow', house.color, 0, y, depth + 0.084, r * 0.81, r * 0.81, 0.05, PI / 4)
  for (const s of sides)
    f.box('glow', house.color, 0, y + s * r * 1.25, depth + 0.031, r * 0.31, r * 0.31, 0.029, PI / 4)
}

// Leaded lancet with a recessed border and apex tracery.
export function lancet(f, u, bottom, depth, width, h, tint) {
  const r = width / 2,
    spring = bottom + h - width * 0.86
  const a = [u - r, spring, depth],
    c = [u + r, spring, depth],
    peak = [u, bottom + h, depth]
  f.face('glow', tint, [[u - r, bottom, depth], [u + r, bottom, depth], c, peak, a])
  for (const p of [a, c]) {
    f.beam('stone', pale, [p[0], bottom, depth], p, 0.16)
    f.beam('stone', pale, p, peak, 0.16)
  }
  f.box('stone', pale, u, bottom, depth, width + 0.29, 0.18, 0.34)
  f.box('metal', iron, u, bottom + h / 2, depth + 0.02, 0.071, h, 0.09)
  f.box('metal', iron, u, spring, depth + 0.03, width, 0.09, 0.09)
}

function steeple(b, x, y, z, r, h, roof) {
  b.drum('stone', pale, x, y, z, r, r * 0.8, 0.38, 8)
  b.drum('roof', roof, x, y + 0.2 + h / 2, z, 0.04, r, h, 8)
  b.drum('metal', brass, x, y + h + 0.48, z, 0.02, 0.078, 1.07, 6)
  b.sphere('metal', brass, x, y + h + 0.21, z, 0.18)
  for (let i = 0; i < 8; ++i) {
    const a = (PI * i) / 4
    b.beam('metal', brass, x + r * sin(a), y + 0.18, z + r * cos(a), x, y + h + 0.32, z, 0.052)
  }
}

function cathedral(b, [x, z, w, d]) {
  doorSeal(frontage(b, x, z, 0), BUILDINGS[0], d / 2 - 0.31, 1.66, 0.47)
  const { box, beam, drum } = b
  const u = w / 2 - 0.53,
    v = d / 2 - 0.52
  const stonework = { wall: stone, edge: pale, glass: 0xf3a659, roof: slate }
  flyingButtresses(b, stonework, x, z, u)
  box('stone', stone, x, 4, z, u * 2, 8.35, v * 2)
  for (const s of sides) {
    const f = frontage(b, x, z, s === 1 ? 0 : PI)
    f.face('stone', stone, [
      [-u, 8, v],
      [u, 8, v],
      [0, 13.21, v],
    ])
    f.box('stone', pale, 0, 8, v, w - 0.1, 0.28, 0.58)
    box('roof', slate, x + s * (u + 0.5) * 0.5, 10.35, z, (u + 0.55) * 1.414, 0.27, d, 0, (-s * PI) / 4)
    for (const a of [-1.23, 0, 1.23])
      lancet(f, a, 8.41, v + 0.07, 0.96, 3.62 - Math.abs(a), a ? 0x26508d : 0x9c183b)
    for (const k of sides) {
      f.beam('stone', pale, [k * (u + 0.58), 7.64, v + 0.48], [0, 13.23, v + 0.48], 0.28)
      const X = x + k * (u - 0.19),
        Z = z + s * (v - 0.38)
      const h = s > 0 ? 15.2 : 12.1
      box('stone', 0x998e88, X, h / 2, Z, 1.68, h, 1.66)
      for (const y of [0.64, 4, 8.5, h - 2.8, h - 0.34]) box('stone', pale, X, y, Z, 1.99, 0.23, 1.98)
      for (const a of [s === 1 ? 0 : PI, (k * PI) / 2])
        lancet(frontage(b, X, Z, a), 0, h - 2.48, 0.88, 0.75, 1.7, 0xf39234)
      lanternTower(b, stonework, X, h, Z, 1.15, s > 0 ? 9.21 : 6.57)
      if (s > 0) {
        for (const sign of sides) f.box('stone', pale, X - x + sign * 0.73, 6.1, v + 0.45, 0.23, 12.18, 0.29)
        lancet(f, X - x, 4.71, v + 0.49, 0.95, 6.17, 0xb33548)
      }
      f.box('wood', dark, k * 0.81, 1.71, v + 0.04, 1.61, 3.34, 0.2)
      for (const y of [0.74, 2.14]) f.box('metal', brass, k * 0.86, y, v + 0.16, 1.29, 0.115, 0.09)
      f.box('stone', pale, k * 1.77, 1.86, v + 0.19, 0.31, 3.61, 0.44)
      f.beam('stone', pale, [k * 1.77, 3.5, v + 0.19], [0, 4.78, v + 0.19], 0.37)
      lantern(b, ...f.point(k * 2.31, 2.82, v + 0.42), true)
    }
    f.face('wood', dark, [
      [-1.68, 3.3, v + 0.1],
      [1.68, 3.3, v + 0.1],
      [0, 4.65, v + 0.1],
    ])
    // Alternating lapis, ruby and amber panes around a twelve-rayed rose.
    for (let i = 0; i < 24; i++) {
      const ray = (j, r) => [r * cos((j * PI) / 12), 6.31 + r * sin((j * PI) / 12), v + 0.16]
      const a = ray(i, 1.36),
        c = ray(i + 1, 1.36),
        p = ray(i + 0.5, 0.65)
      f.face('glow', i % 2 ? 0x537fff : 0xee3156, [a, c, p])
      f.face('glow', 0xff9442, [[0, 6.31, v + 0.16], a, p, c])
      f.beam('stone', pale, a, c, 0.165)
      f.beam('metal', iron, a, p, 0.062)
      f.beam('metal', iron, p, c, 0.062)
      if (i % 2 === 0) f.beam('metal', iron, a, [0, 6.31, v + 0.16], 0.073)
    }
    b.sphere('glow', 0xffc460, ...f.point(0, 6.31, v + 0.2), 0.29)
    const side = frontage(b, x, z, (s * PI) / 2)
    for (const a of [-4.95, -1.65, 1.65, 4.95])
      for (const k of sides)
        lancet(side, a + k * 0.57, 1.44, u + 0.08, 0.98, 5.87, k > 0 ? 0x972d4a : 0x405eac)
  }
  beam('metal', brass, x, 13.15, z - v - 0.55, x, 13.15, z + v + 0.55, 0.18)
  drum('stone', pale, x, 11.44, z - 1.63, 2.65, 3.18, 5.6, 8)
  lanternTower(b, { ...stonework, glass: 0x5683ee }, x, 14, z - 1.63, 2.67, 16.32)
}

function gate(b, [x, z, direction], town) {
  const { box, beam, point } = frontage(b, x, z, turns[direction])
  const cloth = town ? 0x11615d : 0x881a29
  box('stone', stone, 0, 6.12, 0, 6.57, 1.43, 1.75)
  box('stone', pale, 0, 6.93, 0, 6.91, 0.19, 2.1)
  for (let i = -3; i <= 3; i++) box('stone', stone, i * 0.68, 7.31, 0, 0.37, 0.68, 1.9)
  for (const s of sides) {
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * PI) / 16
      box('stone', pale, s * 2.35 * cos(a), 3.12 + 2.35 * sin(a), 0, 0.44, 0.47, 1.91, s * a)
    }
    beam('stone', stone, [s * 2.42, 3.98, 0], [s * 1.05, 5.83, 0], 1.22)
    for (const k of sides) {
      box('cloth', cloth, s * 3.25, 4.87, k * 1.4, 1.21, 3.63, 0.081)
      box('metal', brass, s * 3.25, 6.71, k * 1.4, 1.56, 0.091, 0.11)
      box('metal', brass, s * 3.25, 4.89, k * 1.45, 0.51, 0.51, 0.06, PI / 4)
      lantern(b, ...point(s * 2.61, 2.3, k * 1.21), k === 1)
    }
  }
}

function tower(b, x, z, town) {
  b.drum('stone', stone, x, 4.1, z, 1.22, 1.33, 8.35, 12)
  for (const y of [0.48, 2.9, 6.81, 8.21]) b.drum('stone', pale, x, y, z, 1.39, 1.41, 0.22)
  for (let j = 0; j < 6; j++) {
    const f = frontage(b, x, z, (j * PI) / 3)
    f.box('dark', iron, 0, 7.57, 1.21, 0.18, 0.87, 0.09)
    f.box('stone', pale, 0.62, 3.47, 1.11, 0.19, 6.49, 0.21)
  }
  steeple(b, x, 8.41, z, 1.65, 3.67, town ? copper : slate)
}

function observatory(b, x, z) {
  // Octagonal arcades and a ribbed verdigris cupola.
  b.drum('stone', 0x8c918d, x, 4.3, z, 3.88, 4.1, 8.91, 8, PI / 8)
  for (const [y, r] of [
    [0.35, 4.48],
    [3.58, 4.26],
    [8.49, 4.35],
    [8.91, 4.6],
  ])
    b.drum('stone', pale, x, y, z, r, r - 0.18, 0.32, 8, PI / 8)
  for (let i = 0; i < 8; i++) {
    const f = frontage(b, x, z, (i * PI) / 4)
    for (const s of sides) lancet(f, s * 0.68, 4.08, 3.72, 0.97, 3.9, i % 2 ? 0xef8139 : 0x269ea0)
    if (i === 4) {
      doorSeal(f, BUILDINGS[1], 3.98, 1.81, 0.45)
      f.box('wood', dark, 0, 1.71, 3.81, 2.16, 3.36, 0.17)
      for (const s of sides) {
        f.box('metal', brass, s * 0.57, 1.71, 3.92, 0.12, 3, 0.07)
        lantern(b, ...f.point(s * 1.25, 2.17, 4.06), true)
      }
    } else lancet(f, 0, 0.81, 3.86, 1.36, 2.29, 0xffac55)
    b.drum('stone', pale, ...f.point(1.55, 4.24, 3.71), 0.19, 0.31, 8.25, 8)
  }
  const dome = [
    [9.06, 4.41],
    [9.94, 4.36],
    [10.98, 4.03],
    [12.15, 3.21],
    [13.17, 1.86],
    [13.59, 0.9],
  ]
  for (let i = 1; i < dome.length; i++) {
    const [y, r] = dome[i - 1],
      [Y, R] = dome[i]
    b.drum('metal', copper, x, (y + Y) / 2, z, R, r, Y - y, 16)
    for (let j = 0; j < 16; j++) {
      const a = (j * PI) / 8
      b.beam('metal', brass, x + sin(a) * r, y, z + cos(a) * r, x + sin(a) * R, Y, z + cos(a) * R, 0.11)
    }
  }
  b.drum('metal', brass, x, 13.61, z, 1.13, 1.21, 0.33)
  b.drum('glow', 0x57f9eb, x, 14.4, z, 0.66, 0.78, 1.4)
  steeple(b, x, 15.03, z, 1.08, 3.42, copper)
  b.light(x, 14.37, z, 0x68fff4, 0.3, 5.8)
}

function basin(b, x, z, r, orrery) {
  b.drum('stone', stone, x, 0.31, z, r, r + 0.18, 0.42, 16)
  b.drum('metal', 0x417b81, x, 0.53, z, r - 0.08, r - 0.08, 0.12, 16)
  for (let i = 0; i < 20; i++) {
    const a = (PI * i) / 10
    b.box('stone', pale, x + r * sin(a), 0.51, z + r * cos(a), r * 0.31, 0.35, 0.26, a)
  }
  b.drum('stone', pale, x, 0.99, z, 0.26, 0.61, 1.03)
  b.drum('metal', brass, x, 1.48, z, orrery ? 0.63 : 1.06, 0.29, 0.31)
  if (orrery) return
  b.drum('stone', pale, x, 1.94, z, 0.12, 0.28, 0.71)
  b.drum('metal', brass, x, 2.26, z, 0.52, 0.19, 0.23)
  b.sphere('glow', 0xffaf65, x, 2.59, z, 0.17, 0.34, 0.17)
  b.light(x, 2.6, z, 0xff8a50, 9, 1.47)
  // Parabolic jets link each basin.
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    for (const [h, base, fall] of [
      [2.34, 0.48, 0.74],
      [1.61, 1.03, 1.07],
    ]) {
      const flow = (t) => [
        x + (base + t * 0.39) * sin(a),
        h + 0.33 * t - (fall + 0.33) * t * t,
        z + (base + t * 0.39) * cos(a),
      ]
      for (let j = 0; j < 5; j++) b.beam('metal', 0xbadfe7, ...flow(j / 5), ...flow((j + 1) / 5), 0.046)
    }
  }
}

// A moving brass instrument on its own pivot. Its base and collider remain fixed.
function planetarium(b) {
  b.footprint(0, 0, 3.3, 3.3)
  for (const tilt of [0.42, 1.38, 2.07]) {
    const ring = (j) => [
      1.16 * sin((j * PI) / 16),
      1.16 * cos((j * PI) / 16) * cos(tilt),
      1.16 * cos((j * PI) / 16) * sin(tilt),
    ]
    for (let j = 0; j < 32; j++) b.beam('metal', brass, ...ring(j), ...ring(j + 1), 0.059)
    b.sphere('metal', 0xe8c982, ...ring(4), 0.14, 0.14, 0.14, true)
  }
  b.sphere('glow', 0x51dde1, 0, 0, 0, 0.49, 0.49, 0.49, true)
  return b.finish().group
}

function silkShop(b, [x, z, w, d]) {
  const colors = [0x235c6e, 0x802142, 0xbb6d32, 0x4e305e, 0x9f936a, 0x385642]
  b.box('wood', oak, x, 0.52, z, w, 1.02, d)
  b.box('wood', dark, x, 1.49, z - d * 0.45, w, 2.71, 0.16)
  for (const s of sides) {
    b.box('wood', dark, x + s * (w / 2 - 0.12), 1.37, z + 0.93, 0.15, 2.71, 0.15)
    lantern(b, x + s * (w / 2 - 0.12), 2.16, z + 1.12, true)
  }
  for (let j = 0; j < 12; j++) {
    const u = w / 12,
      X = x + (j - 5.5) * u
    const stripe = j % 2 ? 0xad8151 : 0x235c6e
    b.box('cloth', stripe, X, 2.81, z, u + 0.01, 0.081, d + 0.74, 0, 0, 0.21)
    b.box('cloth', stripe, X, 2.34, z + 1.48, u + 0.01, 0.27, 0.118)
    b.box('cloth', colors[j % 6], X, 1.47, z - 0.9, u - 0.04, 2.28, 0.21)
    b.drum('cloth', colors[(j + 3) % 6], X, 1.13, z + 0.19, 0.21, 0.21, 0.53 + (j % 3) * 0.19, 8)
    b.box('cloth', colors[(j + 2) % 6], X, 1.07, z + 0.92, u - 0.02, 0.08, 0.67)
    b.box('cloth', colors[(j + 2) % 6], X, 0.83, z + 1.25, u - 0.02, 0.53, 0.09)
  }
}

// Suspended lights in Rookhaven, lengths of dyed cloth drying in Alderwick.
function streetLine(b, [x, z, X, Z, height], silk) {
  const rope = (t) => [x + t * (X - x), height - 1.86 * t * (1 - t), z + t * (Z - z)]
  for (let i = 0; i < 12; ++i) b.beam('wood', dark, ...rope(i / 12), ...rope((i + 1) / 12), 0.036)
  if (!silk) {
    for (const t of [0.25, 0.5, 0.75]) {
      const [a, y, c] = rope(t)
      b.drum('metal', iron, a, y - 0.18, c, 0.023, 0.023, 0.38, 6)
      lantern(b, a, y - 0.53, c, t === 0.5)
    }
    return
  }
  const dyes = [0x1e716c, 0xa57939, 0x812d43, 0x475476, 0xc3ac78]
  for (let i = 0; i < 5; i++) {
    const fall = 0.59 + (i % 3) * 0.22
    // Pleats bow away from the seam and curl around the lower border.
    const point = (t, h) => {
      const [a, y, c] = rope(0.09 + i * 0.17 + t * 0.145)
      return [a + h * (0.1 + 0.07 * sin(8 * t + i)), y - h * fall, c]
    }
    for (let k = 0; k < 6; k++) {
      const a = k / 6,
        c = (k + 1) / 6
      b.face('cloth', dyes[i], [point(a, 0), point(c, 0), point(c, 0.92), point(a, 0.92)])
      b.face('cloth', brass, [point(a, 0.92), point(c, 0.92), point(c, 1), point(a, 1)])
    }
  }
}

function* buildWard(b, ward, region) {
  for (const [i, spec] of ward.plots.entries()) {
    yield
    b.footprint(...spec)
    if (spec[5] === 'cathedral') cathedral(b, spec)
    else if (spec[5] === 'silks') silkShop(b, spec)
    else tenement(b, spec, i, ward.town)
  }
  b.footprint()
  for (const line of ward.lines || []) streetLine(b, line, ward.town === 1)
  if (ward.gate) gate(b, ward.gate, ward.town)
  let instrument
  for (const [x, z, r, kind] of ward.circles) {
    yield
    b.footprint(x, z, r * 2, r * 2)
    if (kind === 'observatory') observatory(b, x, z)
    else if (kind === 'pier') tower(b, x, z, ward.town)
    else {
      basin(b, x, z, r, kind === 'orrery')
      if (kind === 'orrery') {
        instrument = planetarium(region(x, z))
        instrument.position.y = 2.78
        b.light(x, 2.78, z, 0x51dde1, 13, 3.6)
      }
    }
  }
  for (const [x, z] of ward.lights) {
    b.footprint(x, z, 0.46, 0.46)
    b.drum('stone', stone, x, 0.3, z, 0.21, 0.33, 0.42, 8)
    b.drum('metal', iron, x, 1.42, z, 0.061, 0.13, 2.59, 8)
    b.drum('metal', brass, x, 2.57, z, 0.24, 0.084, 0.17, 8)
    lantern(b, x, 2.84, z, true)
  }
  const data = b.finish()
  if (instrument) {
    data.group.add(instrument)
    data.instrument = instrument
  }
  return data
}

export function cityZones(region) {
  return wards.map((ward) => ({
    x: ward.x,
    z: ward.z,
    skyline: ward.plots.some((plot) => plot[5] === 'cathedral'),
    district: true,
    build(make = region) {
      const job = buildWard(make(0, 0), ward, make)
      return make === region ? finishNow(job) : job
    },
  }))
}

export { walks } from '../../world/streets.js'
import { streetPeople, streetPosition } from '../../world/streets.js'

// Add occupation-specific actions over the shared walk and face rigs. The
// underlying animation writes each joint anew, so motions never accumulate.
function workingPose(actor, kind) {
  const mesh = actor.root.children.find((child) => child.isSkinnedMesh)
  const { tool } = people[kind]
  const joint = (name) => mesh.skeleton.getBoneByName(name).rotation
  const head = joint('head'),
    spine = joint('spine'),
    arm = joint('arm1'),
    elbow = joint('elbow1')
  const hand = joint('hand1'),
    left = joint('arm-1'),
    reach = joint('elbow-1')
  return (time, work, startle, near) => {
    mesh.castShadow = near
    if (startle) {
      // Shield the face when a nearby crate bursts, then inspect the damage.
      left.x -= 0.96 * startle
      reach.x -= 1.01 * startle
      left.z += 0.34 * startle
      head.x += 0.24 * startle
      spine.x -= 0.19 * startle
      return
    }
    if (!work) return
    const sway = sin(time * 1.85)
    const lift = work * (0.5 + 0.5 * sway)
    if (tool === 'sister' || tool === 'astronomer') {
      // Hold the lantern level while scanning the street.
      arm.x -= lift * 0.57
      elbow.x -= lift * 0.21
      hand.x += lift * 0.78
      head.y += work * 0.38 * sin(time * 1.1)
    } else if (tool === 'armorer' || tool === 'bell') {
      const beat = sin(time * (tool === 'armorer' ? 5.66 : 3.45)) * work
      arm.x -= 0.17 * beat
      elbow.x -= 0.32 * beat
      hand.x += 0.07 * beat
      spine.x += 0.071 * (work - beat)
      head.x += 0.14 * work
    } else if (tool === 'chronicler' || tool === 'weaver') {
      elbow.x -= lift * 0.59
      head.x += 0.29 * lift
      head.y += 0.21 * lift
      arm.y -= lift * 0.32
      left.x -= lift * 0.59
      left.y += lift * 0.63
      reach.x -= lift * 0.65
      hand.x += lift * 0.59
    } else {
      // Raise the basket without tipping its contents and offer the goods.
      arm.x -= lift * 0.23
      elbow.x -= lift * 0.08
      hand.x += lift * 0.31
      spine.x += work * 0.053
      left.x -= lift * 0.86
      left.z -= lift * 0.16
      head.x += lift * 0.14
    }
  }
}

export function streetLife(scene, settings) {
  const actors = []
  const bounds = new Sphere(undefined, 2.5)
  const pressure = () => compactActors(settings)
  const stage = (i) => stageResident(streetPeople[i].kind, { reduced: reducedActors(settings), pressure })
  const horizon = () => sceneryQuality(settings) < 0.75 ? 14 ** 2 : 21 ** 2
  // Keep the architecture cache independent of the staggered creation
  // of residents. Hide the whole street in one operation below ground.
  const residents = new Group()
  residents.name = 'City residents'
  scene.add(residents)
  let last = 0, time = 0, pending, idle = false, inTown = false, started = false
  function dress(i, actor) {
    actor.pose = workingPose(actor, streetPeople[i].kind)
    actor.root.visible = false
    actor.root.scale.setScalar(0.97)
    actor.lastNear = last
    actors[i] = actor
  }
  function tailor() {
    if (!pending) return
    const step = pending.work.next()
    if (step.done) {
      dress(pending.i, step.value)
      pending = null
    }
  }
  // Return at most one dormant rig per frame to the byte-limited outfit
  // cache. A quick step indoors should not require tailoring everyone again.
  function retire(t) {
    for (let i = 0; i < actors.length; i++) {
      const actor = actors[i]
      if (!actor || (t >= actor.lastNear && t - actor.lastNear < 8)) continue
      actor.root.removeFromParent()
      actor.dispose()
      actors[i] = null
      break
    }
  }
  function update(x, z, t, world, eye, frustum, cover) {
    started = true
    const dt = Math.max(0, Math.min(0.1, t - last))
    last = t
    // Interpolate between network updates, but snap to a newly joined world.
    const delta = world.time - time
    time = Math.abs(delta) > 0.42 ? world.time : time + dt + delta * Math.min(1, dt * 4)
    // Outdoor streets and the two evening meeting places are the only
    // populated zones. Skip schedule evaluation during dungeon fights.
    const outdoors = z > -49 && z < 83 && x > -99 && x < 139
    if (!outdoors && Math.abs(x - BUILDINGS[2].cx) > 23 && Math.abs(x - BUILDINGS[4].cx) > 23) {
      residents.visible = false
      pending = null
      inTown = false
      retire(t)
      return
    }
    residents.visible = true
    // Pace skin creation on arrival, especially after waystone travel.
    // Only ambient street performers have a shorter staging horizon.
    // Quest givers and other interactive villagers use the actor system.
    const reach = horizon()
    let budget = 1, candidate, nearest = reach < 21 ** 2 ? 20 ** 2 : 36 ** 2
    const impacts = []
    for (const slot in world.broken) {
      const prop = breakables[slot]
      const age = REPAIR_SECONDS - (world.broken[slot] - world.time)
      if (age >= 0 && age < 1.7 && prop && Math.abs(x - prop.x) < 27 && Math.abs(z - prop.z) < 27)
        impacts.push({ ...prop, age })
    }
    for (const i of streetPeople.keys()) {
      const p = streetPosition(i, time)
      const velocity = p.velocity
      const distance2 = (x - p.x) ** 2 + (z - p.z) ** 2
      // Keep schedules, nearby interactions and offscreen rig staging live.
      // A detached bystander skips animation, skeleton upload and matrix walks.
      bounds.center.set(p.x, 1.1, p.z)
      const visible =
        !p.resting && distance2 < reach &&
        (!frustum || distance2 <= 4 ** 2 || frustum.intersectsSphere(bounds)) &&
        (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 + (eye.y - 1) ** 2 > 2.7 ** 2
      if (!visible) {
        if (actors[i]) {
          if (actors[i].root.visible) actors[i].root.removeFromParent()
          actors[i].root.visible = false
          if (!p.resting && distance2 < 40 ** 2) actors[i].lastNear = t
        } else if (!p.resting && distance2 < nearest) {
          candidate = i
          nearest = distance2
        }
        if (i === pending?.i && (p.resting || distance2 > 40 ** 2)) pending = null
        continue
      }
      if (!actors[i]) {
        // Only a resident within speaking distance needs a synchronous
        // rig. Give visible bystanders priority over distant walkers.
        if (distance2 > 4 ** 2) {
          if (distance2 < nearest) {
            candidate = i
            nearest = distance2
          }
          continue
        }
        budget--
        if (preview?.i === i && pending !== preview) dress(i, finishNow(preview.work))
        else if (pending?.i === i) while (pending) tailor()
        else dress(i, finishNow(stage(i)))
      }
      const actor = actors[i]
      actor.lastNear = t
      if (!cover && !actor.root.parent) residents.add(actor.root)
      const turn = p.angle - actor.root.rotation.y
      actor.root.rotation.y = actor.root.visible
        ? actor.root.rotation.y + Math.atan2(sin(turn), cos(turn)) * Math.min(1, dt * 9)
        : p.angle
      actor.root.visible = true
      actor.root.position.set(p.x, 0.1, p.z)
      const distance = Math.hypot(x - p.x, z - p.z)
      const fade = Math.max(p.fade || 0, residentFade(x, z, eye, actor.root.position))
      const gazeAngle = Math.atan2(x - p.x, z - p.z) - actor.root.rotation.y
      const gaze = distance < 4 && cos(gazeAngle) > 0 ? sin(gazeAngle) : 0
      const startle = impacts.find((v) => Math.hypot(p.x - v.x, p.z - v.z) < 5.2)
      const flinch = startle ? Math.max(0, 1 - startle.age / 1.7) ** 2 : 0
      actor.animate(t, dt, { moving: velocity > 0, velocity, fade, gaze, talking: p.talking && !flinch })
      actor.pose(time + i * 2.7, p.work, flinch, distance < 12)
      actor.casts = distance < 12
    }
    retire(t)
    // A visible resident gets a bounded slice even when the browser is
    // too busy for requestIdleCallback. Stage distant walkers opportunistically.
    if (budget > 0) {
      if (!pending && candidate != null)
        pending = preview?.i === candidate
          ? preview
          : { i: candidate, work: stage(candidate) }
      if (pending && nearest < reach) {
        const end = performance.now() + 1.25
        do tailor()
        while (pending && performance.now() < end)
      } else if (pending && inTown && !idle) {
        if (typeof requestIdleCallback === 'function') {
          idle = true
          requestIdleCallback((deadline) => {
            idle = false
            if (deadline.timeRemaining() > 3) tailor()
          })
        } else tailor()
      }
    }
    inTown = true
  }
  // Keep the schedule and pose advancing across a camera cut. Detaching
  // avoids traversing every bone of an invisible child of the street group.
  update.draw = (cover) => {
    if (!residents.visible) return
    for (const actor of actors) {
      if (!actor?.root.visible) continue
      if (cover.draw(actor.root.position, 3.2, actor.casts)) {
        if (!actor.root.parent) residents.add(actor.root)
      } else if (actor.root.parent) actor.root.removeFromParent()
    }
  }
  // Prepare the nearest rig at the current shift. The live update owns
  // visibility and may finish the same job if the player arrives early.
  let preview
  function* prime(x, z, startup = false) {
    let candidate, nearest = horizon()
    for (const i of streetPeople.keys()) {
      const p = streetPosition(i, time)
      const distance = (x - p.x) ** 2 + (z - p.z) ** 2
      if (p.resting || distance >= nearest) continue
      candidate = i
      nearest = distance
    }
    if (candidate == null || actors[candidate]) return
    const job = pending?.i === candidate
      ? pending
      : { i: candidate, work: stage(candidate) }
    preview = job
    try {
      while ((!startup || !started) && !actors[candidate]) {
        const step = job.work.next()
        if (step.done) {
          dress(candidate, step.value)
          if (pending === job) pending = null
          return
        }
        yield
      }
    } finally {
      if (preview === job) preview = null
    }
  }
  update.prepare = (x, z) => prime(x, z, true)
  update.prime = prime
  return update
}
