import { frontage } from '../../render/world/city.js'
import { lanternTower } from '../../render/world/skyline.js'
import { barrel } from '../../render/world/village.js'
import { dhoramLots, cityArches, lamps, lifts } from './dhoram-obstacles.js'
import { grade } from './dhoram-terrain.js'
import {
  freightCage,
  bell,
  cog,
  arch,
  cable,
  sides,
  iron,
  copper,
  basalt,
  gold,
  limestone,
  fire,
  sky,
  slate,
} from './dhoram-works.js'
const { sin, cos, PI } = Math
const teal = 0x346767,
  clay = 0x994833
const tops = { wall: 0x91857c, edge: limestone, roof: teal, glass: fire }

// Folded guild cloth. Three narrow planes bend the normal at each
// seam so the sun traces a vertical highlight.
function pennant(b, x, y, z, tint) {
  b.box('metal', gold, x, y, z, 1.77, 0.16, 0.17)
  for (let j = -2; j < 2; j++) {
    const a = j * 0.33,
      c = a + 0.33,
      v = j % 2 === 0 ? 0.092 : -0.092
    b.face('banner', tint, [
      [x + a, y, z + v],
      [x + c, y, z - v],
      [x + c, y - 5.3 + Math.abs(c), z - v],
      [x + a, y - 5.3 + Math.abs(a), z + v],
    ])
  }
  for (const s of sides) {
    b.box('metal', gold, x + s * 0.61, y - 2.36, z + 0.115, 0.062, 4.7, 0.044)
    for (const d of sides)
      b.beam('metal', gold, x, y - 2.4 + d * 0.91, z + 0.14, x + s * 0.45, y - 2.4, z + 0.14, 0.077)
  }
}

function palace(b, x, y, z, w, d, h, glass, roof) {
  // Dressed basalt, twin buttresses, carved bronze sunburst on the lintel.
  b.box('stone', basalt, x, y + h * 0.5, z, w, h, d)
  const front = z + d / 2
  for (const s of sides) {
    const u = x + s * (w / 2 - 0.65)
    b.drum('stone', limestone, u, y + h * 0.51, front, 1.3, 1.87, h * 1.04, 8)
    b.drum('metal', copper, u, y + h, front, 1.64, 1.76, 1.36, 8)
    lanternTower(b, { ...tops, roof }, u, y + h, front, 1.63, h * 0.68, false)
    for (let i = 0; i < 5; i++) {
      const v = y + 1.6 + i * h * 0.19
      b.box('stone', basalt, u, v, front + 1.62, 1.07, h * 0.18, 0.26)
      b.box('glow', glass, u, v, front + 1.76, 0.4, h * 0.13, 0.09)
    }
  }
  b.box('metal', iron, x, y + 4.42, front + 0.03, 7.3, 8.84, 0.52)
  arch(b, x, y, front + 0.52, 3.8, 5.25, 0.84)
  for (const s of sides)
    for (let i = 0; i < 8; i++) {
      const u = x + s * (i * 0.41 + 0.19)
      b.box('wood', 0x663727, u, y + 3.89, front + 0.38, 0.395, 7.78, 0.18)
      b.box('glow', glass, u, y + 5.04, front + 0.49, 0.054, 3.1, 0.04)
    }
  for (const h of [1.32, 3.17, 6.85]) b.box('metal', copper, x, y + h, front + 0.5, 6.75, 0.34, 0.23)
  cog(b, x, y + h * 0.723, front + 0.51, 3.44, glass)
  for (const s of sides) {
    pennant(b, x + s * 5.36, y + 10.14, front + 0.33, roof)
    for (const v of [3.82, 10.44, h - 1.25, h]) {
      const u = x + s * (w / 4 + 2.01)
      b.box('stone', limestone, u, y + v, front, w / 2 - 3.98, 0.52, 0.87)
      b.box('metal', copper, u, y + v + 0.31, front + 0.05, w / 2 - 3.98, 0.13, 0.86)
    }
    for (let i = 0; i < 5; i++) {
      const u = x + s * (0.7 + i * 1.19)
      b.box('stone', limestone, u, y + h + 0.66, front, 0.71, 1.29, 0.87)
      b.box('metal', gold, u, y + h + 1.39, front, 0.84, 0.21, 0.98)
    }
  }
  for (let i = 0; i < 40; i++) {
    const a = (PI * i) / 20,
      j = i % 5 === 0
    b.box(
      'metal',
      j ? gold : copper,
      x + 4.18 * cos(a),
      y + h * 0.723 + 4.18 * sin(a),
      front + 0.24,
      j ? 0.65 : 0.33,
      0.16,
      0.31,
      0,
      a,
    )
  }
  for (const i of [-1, 0, 1]) {
    const u = x + i * w * 0.33
    b.drum('stone', basalt, u, y + h * 0.97, z, 3.66, 4, 4.52, 10)
    lanternTower(b, { ...tops, roof }, u, y + h + 1.57, z, i === 0 ? 4.7 : 2.73, i === 0 ? 24 : 14, i === 0)
  }
  for (const s of sides) b.light(x + 4.19 * s, y + 3.7, front + 1.47, glass, 27, 3.74, true)
}

function block(b, lot, i) {
  const [x, z, w, d, h] = lot,
    y = grade(z)
  const garn = z < 0
  b.footprint(x, z, w, d)
  if (z === 92 || z === -289) {
    palace(b, x, y, z, w, d, h, garn ? fire : sky, garn ? clay : teal)
    b.footprint()
    return
  }
  const ridge = [slate, garn ? clay : teal, 0x563a39][i % 3]
  const stone = [0x978588, 0x9b8272, 0xa6988a][i % 3]
  b.box('stone', stone, x, y + h / 2 - 0.4, z, w, h + 0.8, d)
  for (const t of [0.21, 0.34, 0.9, 1]) {
    const trim = t === 1 || t === 0.21
    b.box('stone', trim ? limestone : basalt, x, y + h * t, z, w + 0.33, trim ? 0.41 : 0.21, d + 0.33)
  }
  for (const turn of [0, x < 0 ? PI / 2 : -PI / 2, PI]) {
    const r = (turn === 0 || turn === PI ? w : d) / 2
    const l = (turn === 0 || turn === PI ? d : w) / 2
    const f = frontage(b, x, z, turn)
    const door = turn === 0
    if (door) {
      f.box('wood', 0x442d28, 0, y + 1.55, l + 0.24, 1.84, 3.1, 0.25)
      f.box('metal', copper, 0, y + 2.18, l + 0.39, 1.91, 0.132, 0.11)
      f.box('roof', ridge, 0, y + 3.47, l + 0.68, 3.41, 0.2, 1.84, 0, 0.26)
      for (const s of sides) f.box('stone', limestone, s * 1.07, y + 1.66, l + 0.27, 0.31, 3.34, 0.33)
      f.box('glow', fire, 0, y + 2.97, l + 0.41, 1.72, 0.23, 0.09)
    }
    const rows = Math.floor(h / 3.3)
    for (let k = 0; k < rows; k++)
      for (let j = -1; j <= 1; j++) {
        if (door && k === 0 && j === 0) continue
        const u = j * r * 0.58,
          v = y + (k * (h - 1.6)) / rows + 2.03
        f.box('metal', iron, u, v, l + 0.19, 1.42, 2.1, 0.23)
        const lit = (k * 7 + Math.abs(j) * 3 + i) % 11 !== 0
        f.box(
          lit ? 'glow' : 'metal',
          lit ? (i % 3 === 0 && j === 0 ? 0xffd779 : fire) : iron,
          u,
          v,
          l + 0.322,
          0.91,
          1.54,
          0.085,
        )
        f.box('metal', copper, u, v, l + 0.4, 0.09, 1.86, 0.13)
        f.box('stone', limestone, u, v - 1.1, l + 0.29, 1.97, 0.19, 0.52)
        f.box('metal', copper, u, v + 0.26, l + 0.42, 1.33, 0.092, 0.13)
        if (turn !== PI && (k + i) % 2 === 0) {
          f.box('roof', ridge, u, v + 1.13, l + 0.32, 2.1, 0.19, 0.82, 0, 0.38)
          for (const s of sides) f.box('wood', 0x70422e, u + s * 0.82, v, l + 0.33, 0.34, 1.83, 0.14)
        }
        if (garn && k === 1 && turn !== PI) {
          f.box('metal', iron, u, v - 1.11, l + 0.88, 2.33, 0.16, 1.74)
          f.box('metal', gold, u, v - 0.52, l + 1.67, 2.31, 0.1, 0.09)
          for (let n = -2; n <= 2; n++)
            f.box('metal', copper, u + n * 0.55, v - 0.83, l + 1.67, 0.08, 0.56, 0.11)
        }
      }
    for (const s of sides) f.box('stone', basalt, s * (r - 0.29), y + h / 2, l + 0.22, 0.54, h, 0.63)
  }
  for (const s of sides)
    b.box('roof', ridge, x + s * w * 0.25, y + h + w * 0.157, z, w * 0.67, 0.38, d + 1.25, 0, -s * 0.55)
  for (const s of sides)
    b.face('stone', stone, [
      [x - w / 2, y + h - 0.2, z + (s * d) / 2],
      [x + w / 2, y + h - 0.2, z + (s * d) / 2],
      [x, y + h + w * 0.32, z + (s * d) / 2],
    ])
  b.box('metal', copper, x, y + h + w * 0.32, z, 0.29, 0.26, d + 1.37)
  if (i % 3 === 0 || h >= 14) {
    lanternTower(b, { ...tops, roof: ridge }, x, y + h + w * 0.16, z, w * 0.26, h * 1.28, garn)
  } else {
    b.drum('stone', basalt, x + w * 0.29, y + h + 1, z - d * 0.27, 0.73, 0.92, 6.54, 8)
    b.drum('metal', copper, x + w * 0.29, y + h + 4.18, z - d * 0.27, 0.94, 1.02, 0.52, 8)
  }
  b.footprint()
}

function machinery(b) {
  freightCage(b, 0, grade(302), 302)
  for (const z of lifts) {
    const y = grade(z)
    b.drum('metal', iron, 0, y + 0.016, z, 2.36, 2.36, 0.063, 20)
    b.drum('metal', copper, 0, y + 0.058, z, 2.17, 2.17, 0.029, 20)
    for (const s of sides) {
      b.box('metal', iron, 3.81 * s, y + 4.85, z, 0.43, 9.7, 0.73)
      b.beam('metal', copper, 3.81 * s, y + 7.13, z, 0, y + 8.77, z, 0.23)
      b.box('glow', sky, 3.81 * s, y + 4.85, z + 0.39, 0.113, 7.31, 0.1)
      // Counterweighted haul ropes run above the bells and rain hoods.
      b.beam('metal', copper, s * 3.81, y + 9.39, z, s * 1.14, y + 23.93, z, 0.32)
      b.beam('metal', iron, s * 1.14, y + 23.93, z, s * 0.82, y + 9.39, z, 0.17)
      b.box('metal', gold, s * 1.14, y + 23.93, z, 0.92, 1.56, 1.56)
      b.box('glow', sky, s * 1.14, y + 24.81, z, 0.37, 0.45, 0.37)
    }
    for (let i = 0; i < 5; i++) {
      const v = y + 11 + i * 2.85
      b.box('metal', iron, 0, v, z, 7.17 - i * 1.03, 0.22, 0.46)
    }
    b.box('metal', iron, 0, y + 9.39, z, 8.74, 0.5, 0.75)
    cog(b, 0, y + 9.03, z + 0.72, 1.62, sky)
  }
  for (const s of sides)
    cable(b, [s * 1.14, grade(264) + 24, 264], [s * 1.14, grade(-188) + 24, -188], 4.3, 0.12)
  b.drum('stone', limestone, 5, grade(276) + 0.57, 276, 0.48, 0.76, 1.26)
  b.drum('glow', sky, 5, grade(276) + 1.62, 276, 0.05, 0.54, 0.79, 5)
  b.light(5, grade(276) + 1.72, 276, sky, 15, 2.54)
  for (const z of [276, 243]) {
    const x = z === 276 ? 5 : -12,
      y = grade(z)
    arch(b, x, y, z - 1, 2.72, 3.69, 0.67)
    bell(b, x, y + 5.37, z - 0.92, 0.82, sky)
  }
  cable(b, [5, 6.3, 275], [-12, 6.3, 242], 0.92, 0.1, 'glow', sky)
  cog(b, -12, grade(243) + 1.01, 241, 0.89, sky)
  for (const x of [11, -9]) {
    const z = x > 0 ? -172 : -203,
      y = grade(z)
    if (x > 0) {
      b.drum('stone', limestone, x, y + 0.31, z, 1.76, 1.96, 0.6, 16)
      b.drum('glow', 0x3889a9, x, y + 0.62, z, 1.58, 1.69, 0.05, 16)
      for (let i = 0; i < 8; i++)
        b.drum(
          'metal',
          copper,
          x + 1.68 * cos(i * PI * 0.25),
          y + 0.86,
          z + 1.68 * sin(i * PI * 0.25),
          0.082,
          0.14,
          0.5,
        )
    } else {
      for (const s of sides) {
        b.pipe('metal', gold, x + 0.41 * s, y + 0.75, z, x + 0.41 * s, y + 2.56, z, 0.128)
        b.box('glow', fire, x + 0.41 * s, y + 2.46, z, 0.3, 0.38, 0.3)
      }
      b.drum('stone', basalt, x, y + 0.37, z, 0.71, 0.87, 0.8)
    }
  }
  for (const z of lamps)
    for (const s of sides) {
      const x = 6.9 * s,
        y = grade(z)
      b.box('metal', iron, x, y + 1.73, z, 0.19, 3.51, 0.19)
      b.box('glow', fire, x, y + 3.64, z, 0.46, 0.91, 0.46)
      b.box('metal', gold, x, y + 4.1, z, 0.61, 0.12, 0.61)
      b.light(x, y + 3.6, z, fire, 13, 2.62)
      barrel(b, x + 0.6 * s, z + 1.12, 1, y)
    }
}
export function cities(piece) {
  for (const list of [
    dhoramLots.filter((v) => v[1] > 200),
    dhoramLots.filter((v) => v[1] > 0 && v[1] < 200),
    dhoramLots.filter((v) => v[1] < 0),
  ]) {
    piece((b) => list.forEach((lot, i) => block(b, lot, i)))
  }
  piece(machinery)
  for (const z of cityArches) {
    const y = grade(z)
    piece((b) => {
      arch(b, 0, y, z, 8.11, 4.42, 1.42)
      for (const s of sides) {
        b.box('stone', basalt, s * 8.13, y + 8.11, z, 2.1, 16.22, 2.11)
        lanternTower(b, tops, s * 8.13, y + 15.2, z, 1.49, 8.15)
        for (const d of sides) {
          pennant(b, s * 8.13, y + 9.77, z + 1.23 * d, z > 0 ? teal : clay)
          for (const [h, scale] of [
            [0.7, 1.8],
            [3.96, 1.55],
            [10.13, 1.43],
            [14.72, 1.77],
          ]) {
            b.box('metal', gold, s * 8.13, y + h, z + d * 1.19, scale * 1.49, 0.18, 0.26)
            for (const k of sides)
              b.box('metal', copper, s * 8.13 + k * 0.84, y + h + 0.39, z + d * 1.21, 0.23, 0.69, 0.32)
          }
        }
        cable(b, [s * 8.13, y + 15.2, z], [s * 36, y + 18.55, z + 12], 7.01, 0.14)
      }
      b.box('metal', iron, 0, y + 16.06, z, 17.1, 0.39, 1.3)
      for (const j of [-2, 0, 2]) bell(b, j * 2.19, y + 15.87, z, 1.52)
    })
  }
}
