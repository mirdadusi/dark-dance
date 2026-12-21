import {
  iron,
  basalt,
  gold,
  copper,
  limestone,
  fire,
  sky,
  bell,
  cog,
  arch,
  sides,
  cable,
} from './dhoram-works.js'
import { slag } from './dhoram-slag.js'
import { warning } from '../expedition-warning.js'
import { portalArches, cauldrons, pipeRow } from './dhoram-obstacles.js'
import { dhoramFight } from './dhoram.js'
const { cos, sin, PI } = Math

export const alarmBounds = (zone) =>
  zone === 1
    ? [[10.5, 27]]
    : [
        [-14, 6],
        [0, 6],
        [14, 6],
      ]
function gallery(b, choir) {
  const glow = choir ? sky : fire
  for (const [w, z, d] of [
    [12, 17.5, 19],
    [17, -6, 28],
    [24, -42, 44],
  ]) {
    b.box('cobble', choir ? 0x8c8486 : 0x9e7767, 0, -0.17, z, 2 * w, 0.54, d)
    for (const s of sides) {
      const x = w * s
      b.box('metal', iron, x, -2, z, 1.66, 4.22, d)
      b.box('metal', gold, x * 0.966, 0.128, z, 0.13, 0.048, d)
      b.box('metal', gold, x * 0.971, 0.135, z, 0.37, 0.036, d)
      for (let i = 0; i < d; i += 4) {
        const v = z - d / 2 + i
        b.box('metal', copper, x, 1.1, v, 0.15, 2.1, 0.15)
        b.box('metal', iron, x, 2.13, v + 2, 0.28, 0.16, 4.18)
      }
    }
  }
  for (const v of portalArches) {
    arch(b, 0, 0.1, v, 8.52, 4.11, 1.31)
    for (const s of sides) {
      b.box('glow', glow, s * 8.46, 3.51, v + 0.76, 0.43, 2.52, 0.3)
      b.light(s * 8.22, 3.34, v + 0.86, glow, 22, 3.4)
    }
  }
  for (const s of sides)
    for (let i = 0; i < 11; i++) {
      const v = 23 - i * 8
      const x = s * (v >= 9 ? 14 : v >= -19 ? 19 : 26)
      b.box('stone', basalt, x, 11, v, 3, 36, 8.04)
      b.box('stone', limestone, x - s * 2.15, 10.22, v, 1.63, 34, 2.26)
      b.box('glow', glow, x - s * 3.1, 10.23, v, 0.12, 16, 0.33)
      for (const y of [5.61, 14.73]) b.box('metal', copper, x - s * 2.57, y, v, 3.61, 0.39, 8.1)
      cable(b, [x - s * 2.31, 16, v], [s * 3.94, 22, v - 2], 3.4, 0.15)
    }
  b.box('stone', basalt, 0, 9, -65, 56, 40, 1.53)
  b.box('stone', iron, 0, 26, -18, 58, 1.11, 94)
  for (const i of [0, 1, 2]) {
    const r = [4.4, 10.2, 17.57][i]
    for (let j = 0; j < 52; j++) {
      const p = (a) => [r * cos(a), 0.138, -42 + r * sin(a)]
      b.beam('metal', copper, ...p((j * PI) / 26), ...p(((j + 1) * PI) / 26), i === 2 ? 0.14 : 0.093, 0.057)
    }
  }
  for (const s of sides) {
    const x = 6 * s
    b.drum('metal', copper, x, 0.17, -32, 1.71, 1.82, 0.12, 16)
    b.drum('metal', iron, x, 0.24, -32, 1.54, 1.63, 0.045, 16)
    const tint = s === -1 ? sky : fire
    b.light(x, 1.27, -32, tint, 16, 2.1)
    if (choir) {
      b.pipe('metal', gold, x, 0.16, -32, x, 11, -32, 0.055)
      b.box('glow', tint, x, 1.15, -32, 0.24, 0.9, 0.27)
    } else {
      b.box('metal', copper, x, 0.76, -32, 0.86, 1.13, 0.91)
      cog(b, x, 1.09, -31.49, 1.09, tint)
    }
  }
  b.drum('metal', copper, 0, 0.19, -29, 1.31, 1.53, 0.18, 12)
  b.drum('glow', glow, 0, 0.3, -29, 0.76, 0.98, 0.08, 12)
}
function choirHall(piece) {
  piece((b) => {
    // A fan of speaking pipes rises in opposing ranks, with warm brass
    // flues framing the cold backlight of the tuning aperture.
    for (let i = -21; i <= 21; i++) {
      const h = 10 + 12 * (0.5 + 0.5 * cos(i * 0.49))
      const z = pipeRow(i)
      b.drum('metal', i % 3 ? copper : gold, i, h / 2, z, 0.49, 0.5, h, 10)
      for (const y of [0.44, 2.93, h - 0.7, h - 0.3]) b.drum('metal', gold, i, y, z, 0.54, 0.54, 0.17, 10)
      b.box('glow', sky, i, h * 0.46, z + 0.51, 0.066, h * 0.82, 0.072)
      b.box('metal', iron, i, 1.14, z + 0.49, 0.54, 0.31, 0.16)
      b.drum('metal', iron, i, h + 0.03, z, 0.37, 0.37, 0.073, 10)
    }
    for (const s of sides)
      for (const y of [5.6, 14]) {
        const x = 20 * s
        b.box('stone', limestone, x, y, -42, 7, 0.54, 42)
        for (let j = 0; j < 9; j++) {
          const z = -24 - j * 4.4
          b.beam('metal', gold, x - s * 3.2, y, z, x - s * 3.2, y + 1.72, z, 0.116)
          if (j % 2 === 0) bell(b, x, y - 0.22, z, 1.29, sky)
          if (y > 10) b.pipe('metal', iron, x, y, z, x, 26, z, 0.17)
        }
      }
    arch(b, 0, 0.07, -55, 13.13, 5.51, 2.58)
    b.box('metal', iron, 0, 19, -51, 28, 0.41, 1.24)
    bell(b, 0, 18.9, -51, 5.62, sky)
    b.light(0, 8.57, -51, sky, 77, 8.63)
    for (const s of sides) {
      b.box('metal', copper, s * 6, 16, -32, 0.19, 11, 0.17)
      for (let j = 0; j < 7; j++) {
        const x = s * (4.1 + j * 1.22),
          z = -54 - j * 0.31,
          h = 18 - j * 0.56
        b.pipe('metal', copper, x, h, z, x, 26, z, 0.08)
        b.pipe('glow', sky, x, h - 1.6, z, x, h, z, 0.064)
        bell(b, x, h - 1.6, z, 0.6 + j * 0.05, sky)
      }
    }
  })
  const pair = sides.map((s) => {
    const tone = piece((b) => bell(b, 0, 0, 0, s < 0 ? 2.16 : 1.55, s < 0 ? sky : fire), s * 6, -32)
    tone.position.y = 10.63
    return tone
  })
  return (t, f) => {
    for (let i = 0; i < 2; i++) {
      const active = i ? f.phase === 'high' : ['low', 'echo'].includes(f.phase)
      pair[i].rotation.z = sin(t * (active ? 3.9 : 1.5) + i) * (active ? 0.44 : 0.068)
    }
  }
}
function foundry(piece, lava) {
  piece((b) => {
    for (const s of sides) {
      for (const v of cauldrons) {
        const x = s * 20.55
        b.drum('stone', iron, x, 9.21, v, 2.71, 3.25, 18.36, 10)
        for (const y of [2.65, 7, 9, 14, 18]) b.drum('metal', copper, x, y, v, 3.14, 3.23, 0.54, 10)
        for (const u of sides) b.box('glow', fire, x + u, 7.12, v + 2.86, 0.24, 10.27, 0.23)
      }
      for (const i of [1, 2, 3]) {
        const z = -44 - i * 5.45
        b.beam('metal', gold, 0, 17, z, s * 19.72, 13, z, 0.44)
      }
      b.pipe('metal', iron, s * 4, 11, -53, s * 10, 26, -53, 0.37)
      cog(b, s * 9, 8, -57, 5.1, fire)
      b.light(s * 7, 4.75, -52, fire, 68, 6.41, true)
      lava.sheet(s * 10, 0.143, -42, 1.19, 42, 0.57)
      lava.sheet(s * 10, 7.72, -62, 1.14, 15.2, 4.3, true)
    }
    b.drum('metal', iron, 0, 13, -53, 7.78, 4.81, 10.12, 16)
    for (let j = 0; j < 6; j++) {
      const y = 8 + j * 1.98
      b.drum('metal', j % 2 ? copper : gold, 0, y, -53, 5.3 + j * 0.58, 5.17 + j * 0.58, 0.56, 16)
    }
    b.drum('glow', fire, 0, 7.88, -53, 3.39, 3.31, 0.33, 16)
    b.box('metal', iron, 0, 0.23, -53, 12, 0.28, 5.15)
    for (const x of [-2, 2]) {
      lava.sheet(x, 3.98, -53, 1.69, 7.63, 4.73, true)
      lava.sheet(x, 0.39, -53, 3.61, 4.83, 0.41)
      b.light(x, 1.59, -52, fire, 44, 4.8)
    }
  })
  const wheels = sides.map((s) => {
    const wheel = piece((b) => cog(b, 0, 0, 0, 3.71, fire), s * 6, -51)
    wheel.position.y = 16
    return wheel
  })
  return (t) => wheels.forEach((v, i) => (v.rotation.z = sides[i] * (0.23 * t + 0.6 * sin(0.94 * t))))
}
export function hall(zone, root, piece) {
  piece((b) => gallery(b, zone === 1))
  const lava = slag(root)
  lava.sheet(0, -12, -23, 76, 108, 0.21)
  const animate = zone === 1 ? choirHall(piece) : foundry(piece, lava)
  const clock = lava.compile()
  const danger = warning(root, alarmBounds(zone), 0.32, -42, 44)
  return (world) => {
    const f = dhoramFight(world, zone)
    danger(f.phase === 'warning' ? f.remaining : 0)
    animate(world.time, f)
    clock(world.time)
  }
}
