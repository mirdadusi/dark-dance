import * as T from 'three'
import { stream } from '../../render/world/grove.js'
import { selkaLots, surveyPoles } from './selka-obstacles.js'
import { SELKA } from './selka-plan.js'
import { bankHeight } from './selka-terrain.js'
import { frontage } from '../../render/world/city.js'
import { barrel } from '../../render/world/village.js'
import { lanternTower } from '../../render/world/skyline.js'
import { rope } from '../eirn/eirn-vessels.js'
import { waterwheel, winch } from './selka-gears.js'

const { sin, cos, abs, atan2, hypot, PI } = Math
const sides = [-1, 1]
const basalt = 0x5d6866,
  sandstone = 0xc4b49a,
  slate = 0x5d696f,
  emerald = 0x3e756a,
  plaster = 0xb9a382
const timber = 0x50342a,
  oak = 0x915136,
  gold = 0xb88945,
  copper = 0x558a73,
  iron = 0x2a2520
const fire = 0xff952f,
  reed = 0x92ffe4
const summit = { wall: 0x9a967e, edge: 0xe9ce9d, roof: 0x417469, glass: 0xff9d46 }

export function pierArch(b, x, y, z, r, h, depth = 1.1, tint = sandstone) {
  // Voussoirs follow the radial lines of the arch, with a deeper key stone.
  for (let i = 0; i < 15; i++) {
    const a = (PI * i) / 15,
      end = (PI * (i + 1)) / 15
    const pt = (t, s) => [x + cos(t) * (r + s), y + h + sin(t) * (r + s), z]
    b.beam('stone', i === 7 ? gold : tint, ...pt(a, 0), ...pt(end, 0), i === 7 ? 1.18 : 0.82, depth)
    b.beam('stone', basalt, ...pt(a, 0.59), ...pt(end, 0.59), 0.35, depth * 0.89)
  }
  for (const s of sides) {
    const u = x + s * r
    b.box('stone', basalt, u, y + h * 0.5, z, 1.31, h, depth)
    for (const a of [0.024, 0.081, 0.9, 0.972])
      b.box('stone', tint, u, y + h * a, z, 1.72, 0.34, depth + 0.26)
  }
}

function viaduct(b, z, h, r, discharges) {
  for (let i = -2; i <= 2; i++) {
    const x = i * r * 2
    pierArch(b, x, -0.4, z, r, h - r, 3.8)
    for (const s of sides) {
      b.box('stone', basalt, x + s * r * 0.82, h - r * 0.24, z, r * 0.35, r * 0.6, 3.45)
      b.box('stone', basalt, x + s * r * 0.58, h - r * 0.089, z, r * 0.26, r * 0.26, 3.45)
      b.box('stone', slate, x, h + 0.91, z + s * 1.61, 2 * r, 1.23, 0.33)
      b.box('stone', sandstone, x, h + 1.6, z + s * 1.61, 2 * r, 0.21, 0.53)
      for (let j = 0; j < 4; j++)
        b.box('metal', iron, x + (j / 4 - 0.5) * r * 2, h + 1.02, z + s * 1.61, 0.12, 1.23, 0.62)
    }
    b.box('stone', basalt, x, h, z, 2 * r + 0.05, 1.42, 3.88)
    b.box('stone', sandstone, x, h - 0.66, z, 2 * r + 0.07, 0.23, 4.2)
    b.box('metal', gold, x, h - 0.91, z, 2 * r, 0.11, 4.11)
    b.box('glow', reed, x, h + 0.79, z, r * 2, 0.09, 2.95)
    if (i && abs(i) === 1) {
      const u = x * 1.5
      b.drum('stone', slate, u, h * 0.5 - 0.4, z, 1.69, 2.48, h + 1, 8)
      lanternTower(b, summit, u, h + 0.15, z, 2.01, 13.4)
      for (const s of sides) b.box('glow', fire, u, h * 0.68, z + s * 1.97, 0.41, 2.76, 0.11)
    }
  }
  for (const [x, w] of discharges) {
    b.box('stone', basalt, x, h + 0.1, z + 2.01, w, 0.54, 3.7)
    b.box('glow', 0x66aeaa, x, h + 0.53, z + 2.11, w, 0.11, 3.42)
    for (const s of sides) b.box('stone', copper, x + (s * w) / 2, h + 0.68, z + 2.14, 0.42, 1.24, 3.74)
  }
}

function facade(b, plot, i, random) {
  const [x, z, width, depth, h] = plot,
    y = bankHeight(x, z)
  const upper = z < 0,
    root = z === -157,
    keep = z === -169,
    mill = z === 31
  const special = keep || root || mill
  const facing = special ? 0 : (-Math.sign(x) * PI) / 2
  const u = (special ? width : depth) * 0.5,
    v = (special ? depth : width) * 0.5
  const eaves = y + h,
    slope = upper ? 1.31 : 0.68 + 0.39 * random(),
    rise = u * slope
  const ridge = eaves + rise
  const f = frontage(b, x, z, facing)
  const roof = upper ? emerald : random() > 0.5 ? 0x695367 : slate
  b.footprint(x, z, width, depth)
  b.box('stone', basalt, x, y - 0.47, z, width + 0.42, 2.8, depth + 0.42)
  b.box(upper ? 'stone' : 'plaster', upper ? 0x989880 : plaster, x, y + h / 2, z, width, h, depth)
  b.box('stone', sandstone, x, y + 0.82, z, width + 0.51, 0.45, depth + 0.51)
  b.box('wood', timber, x, eaves - 0.08, z, width + 0.94, 0.62, depth + 0.96)
  for (const s of sides) {
    for (const a of sides) {
      const px = x + s * width * 0.5,
        pz = z + a * depth * 0.5
      b.box(upper ? 'stone' : 'wood', upper ? 0xb4a38d : timber, px, y + h * 0.5, pz, 0.52, h, 0.52)
      if ((special || (upper && i % 3 === 0)) && a > 0)
        lanternTower(b, summit, px, eaves - 3, pz, special ? 2.16 : 1.55, special ? 20 : 13.9)
    }
    f.face(upper ? 'stone' : 'plaster', upper ? sandstone : plaster, [
      [-u, eaves, s * v],
      [u, eaves, s * v],
      [0, ridge, s * v],
    ])
    f.box(
      'roof',
      roof,
      s * u * 0.5,
      eaves + rise * 0.5,
      0,
      hypot(u, rise) + 1.62,
      0.38,
      v * 2 + 1.62,
      -s * atan2(rise, u),
    )
    for (const a of sides) {
      f.beam(
        'wood',
        timber,
        [s * (u + 0.55), eaves - 0.55 * slope, a * (v + 0.86)],
        [-s * 0.39, ridge + 0.39 * slope, a * (v + 0.86)],
        0.31,
      )
      f.beam(
        'metal',
        gold,
        [s * (u + 0.55), eaves - 0.55 * slope + 0.14, a * (v + 0.89)],
        [-s * 0.39, ridge + 0.39 * slope + 0.14, a * (v + 0.89)],
        0.12,
      )
    }
    f.box('wood', timber, 0, eaves + rise * 0.48, s * v, 0.3, rise, 0.42)
    for (let j = 0; j < 3; j++) {
      const yy = eaves + 0.28 * rise
      f.box('dark', iron, (j - 1) * 0.92, yy, s * (v + 0.13), 0.71, 1.86, 0.19)
      f.box('glow', fire, (j - 1) * 0.92, yy, s * (v + 0.24), 0.54, 1.47, 0.05)
      f.box('wood', timber, (j - 1) * 0.92, yy + 0.23, s * (v + 0.28), 0.66, 0.08, 0.08)
    }
  }
  f.box('metal', gold, 0, ridge + 0.17, 0, 0.26, 0.23, v * 2 + 1.8)
  if (!upper) {
    b.box('stone', 0x88503a, x + 1.1, ridge - 1.6, z - 0.62, 0.96, 6.48, 0.93)
    b.box('stone', sandstone, x + 1.1, ridge + 1.56, z - 0.62, 1.2, 0.31, 1.21)
  }
  const levels = h < 8 ? 2 : 3
  for (let side = 0; side < 4; side++) {
    const plane = frontage(b, x, z, facing + (side * PI) / 2)
    const size = side % 2 ? v : u,
      offset = side % 2 ? u : v
    for (let k = 0; k < levels; k++) {
      const base = y + (h * k) / levels
      const cy = base + (h / levels) * 0.56
      plane.box(upper ? 'stone' : 'wood', upper ? sandstone : timber, 0, base, offset, 2 * size, 0.24, 0.31)
      for (const s of sides) {
        const pos = s * size * 0.61
        const lit = (i + side + k) % 5 !== 0
        plane.box('wood', timber, pos, cy, offset + 0.08, 1.39, 2.28, 0.21)
        plane.box(
          lit ? 'glow' : 'dark',
          lit ? (root ? reed : fire) : iron,
          pos,
          cy,
          offset + 0.21,
          1,
          1.89,
          0.084,
        )
        plane.box('wood', timber, pos, cy, offset + 0.29, 0.076, 1.92, 0.1)
        plane.box('wood', timber, pos, cy + 0.18, offset + 0.29, 1.11, 0.095, 0.1)
        plane.box('stone', sandstone, pos, cy - 1.09, offset + 0.28, 1.58, 0.2, 0.57)
        if (!upper)
          plane.beam(
            'wood',
            timber,
            [s * size * 0.18, base, offset + 0.08],
            [s * size * 0.46, base + h / levels, offset + 0.08],
            0.21,
          )
        else
          plane.box(
            'stone',
            sandstone,
            s * size * 0.27,
            base + (h / levels) * 0.5,
            offset + 0.07,
            0.26,
            h / levels,
            0.34,
          )
      }
    }
  }
  const r = special ? 2.66 : 1
  f.box('dark', iron, 0, y + 1.32 * r, v + 0.15, 2 * r, 2.64 * r, 0.33)
  for (const s of sides) {
    f.box('wood', oak, s * r * 0.46, y + 1.19 * r, v + 0.36, 0.87 * r, 2.38 * r, 0.18)
    for (const level of [0.41, 1.83]) {
      f.box('metal', iron, s * r * 0.46, y + r * level, v + 0.48, r * 0.86, r * 0.11, 0.14)
      b.sphere('metal', gold, ...f.point(s * r * 0.14, y + level * r, v + 0.58), 0.089 * r)
    }
  }
  if (special) {
    pierArch(b, x, y, z + v + 0.62, 2.86, 5.6)
    b.box('glow', root ? reed : fire, x, y + 6.32, z + v + 0.68, 1.41, 1.41, 0.2, 0, 0.785)
    for (const s of sides) b.light(x + 3.4 * s, y + 2.83, z + v + 1.4, root ? reed : fire, 18, 3.18, true)
  } else {
    if (i % 3 !== 0) {
      for (let j = -4; j <= 4; j++) {
        const c = j % 2 ? 0xd4b283 : upper ? 0x265759 : 0x7f322d
        f.box('cloth', c, j * 0.52, y + 3.34, v + 1.05, 0.525, 0.1, 2.35, 0, 0.28)
        f.box('cloth', c, j * 0.52, y + 2.88, v + 2.14, 0.52, 0.33, 0.06)
      }
      for (const s of sides)
        f.beam('wood', timber, [s * 2.19, y + 1.82, v], [s * 2.19, y + 3.03, v + 2.1], 0.13)
    }
    const [lampX, lampY, lampZ] = f.point(1.47, y + 2.31, v + 0.53)
    b.box('glow', fire, lampX, lampY, lampZ, 0.24, 0.51, 0.23)
    b.light(lampX, lampY, lampZ, fire, 7, 1.72)
  }
  if (keep) lanternTower(b, summit, x, eaves + 6, z, 5.8, 31, true)
}

function deck(b) {
  for (let i = 0; i < 183; i++) {
    const z = 80 - i * 0.68
    b.box('wood', i % 3 ? 0x996c49 : 0x855937, 0, 1.461, z, 4.46 + 0.085 * sin(i), 0.193, 0.666)
  }
  for (const s of sides) {
    for (let j = 0; j < 22; j++) {
      const z = 80 - j * 5.8
      b.drum('wood', timber, s * 2.41, 0.95, z, 0.155, 0.19, 2.94, 8)
      b.drum('metal', gold, s * 2.41, 2.26, z, 0.19, 0.19, 0.13, 8)
      if (j % 4 === 0) {
        b.drum('glow', fire, s * 2.41, 2.66, z, 0.145, 0.145, 0.39, 8)
        b.drum('metal', copper, s * 2.41, 2.89, z, 0.036, 0.25, 0.19, 8)
        b.light(s * 2.41, 2.7, z, fire, 9, 2.14)
      }
      if (j % 3 === 1 && j !== 21) rope(b, [s * 2.41, 2.16, z], [s * 2.41, 2.16, z - 5.8], 0.31, 0.064)
    }
    for (const [x, z] of surveyPoles) {
      if (Math.sign(x) !== s) continue
      b.drum('wood', timber, x, 0.91, z, 0.098, 0.155, 2.2, 7)
      for (let i = 0; i < 7; i++)
        b.drum(
          i === 3 ? 'glow' : 'metal',
          i === 3 ? fire : sandstone,
          x,
          0.24 + i * 0.22,
          z,
          0.151,
          0.152,
          0.073,
          7,
        )
    }
  }
}
function lift(b, z) {
  const base = bankHeight(0, z)
  b.drum('metal', gold, 0, base, z, 2.28, 2.32, 0.11, 12)
  b.drum('wood', oak, 0, base + 0.04, z, 2.1, 2.11, 0.088, 12)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    b.box('metal', copper, 0, base + 0.11, z, 0.13, 0.033, 4.37, a)
    b.sphere('glow', reed, sin(a) * 1.8, base + 0.16, z + cos(a) * 1.8, 0.072)
  }
}

export function riverCities(piece) {
  const random = stream(3746)
  const wards = []
  for (const [a, end] of [
    [95, 185],
    [-52, 95],
    [-140, -52],
    [-181, -140],
  ]) {
    const group = piece((b) => {
      selkaLots.forEach((plot, i) => {
        if (plot[1] >= a && plot[1] < end) facade(b, plot, i, random)
      })
      b.footprint()
      if (a === 95) {
        viaduct(b, 155.5, 13, 7.8, [[31, 6]])
        for (const s of sides) {
          for (let j = 0; j < 5; j++)
            barrel(b, s * (3.46 + 0.41 * sin(3 * j)), 161 + j * 1.6, 0.89 + 0.18 * sin(j * 2.33), 1.49)
          b.box('wood', timber, s * 3, 1.39, 163, 0.24, 0.32, 16)
        }
        for (let j = 0; j < 22; j++) b.box('wood', oak, 0, 1.41, 159 + j * 0.53, 6.12, 0.235, 0.51)
        lift(b, 126)
        winch(b, -15, bankHeight(-15, 112), 111.04, fire)
        b.drum('stone', basalt, 5, 2.52, 137.1, 0.42, 0.71, 1.32, 8)
        b.box('metal', gold, 5, 3.18, 137.1, 1.47, 0.13, 1.22, 0, 0, 0.32)
        b.box('cloth', 0xe8c798, 5, 3.26, 137.11, 1.3, 0.118, 1.01, 0, 0, 0.32)
      } else if (a === -52) {
        deck(b)
        viaduct(b, -54.78, 12.87, 8.4, [
          [-19, 7.1],
          [21, 13.2],
        ])
        for (const s of sides) {
          b.box('stone', basalt, -5.43, 5, 26 + s * 1.94, 1.86, 10, 1.36)
          b.box('stone', sandstone, -10.51, 10, 26 + s * 1.94, 13.5, 0.4, 1.64)
        }
        b.box('stone', basalt, -10.51, 9.94, 26, 13, 0.83, 4.47)
        b.box('glow', 0x52a69e, -10.51, 10.43, 26, 13, 0.1, 3.27)
      } else if (a === -140) {
        lift(b, -124)
        winch(b, 5, bankHeight(5, -111), -112, reed)
        b.drum('stone', basalt, -8, 10.37, -137, 0.91, 1.12, 1.52, 10)
        b.drum('metal', gold, -8, 11.21, -137, 1.32, 1.36, 0.21)
        for (let i = 0; i < 8; i++) b.box('glow', reed, -8, 11.33, -137, 0.067, 0.042, 2.56, (i * PI) / 8)
      }
    })
    const box = new T.Box3()
    for (const mesh of group.children) {
      if (!mesh.isMesh) continue
      mesh.geometry.computeBoundingBox()
      box.union(mesh.geometry.boundingBox)
    }
    box.translate(new T.Vector3(SELKA, 0, 0)).expandByScalar(2)
    wards.push({ box, group })
  }
  const wheel = waterwheel(piece, -14.53, 5, 31.43, 4.72, PI / 2)
  const frustum = new T.Frustum(),
    clip = new T.Matrix4()
  return (time, camera) => {
    wheel.rotation.z = -time * 0.31
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const { box, group } of wards) group.visible = frustum.intersectsBox(box)
  }
}
