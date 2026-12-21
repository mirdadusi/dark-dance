// A family of brass instruments built from the same bevels and twelve marks.
// All circles are drawn in a specified plane so sloping rings can share the
// static material batches with arches and astronomical clocks.
import { sides } from './lethra-obstacles.js'
const { cos, sin, PI } = Math
export const stone = 0xe6e1d3,
  ivory = 0xfff9e3,
  night = 0x171c30,
  slate = 0x565e72,
  gold = 0xeebb70,
  bronze = 0x986039,
  jade = 0x337481,
  amber = 0xffb55e,
  ice = 0x73ddff
const tau = 2 * PI
export function hoop(b, x, y, z, r, tilt = PI / 2, color = gold, thick = 0.11, n = 32, lit = false) {
  const point = (a) => [x + r * cos(a), y + r * sin(a) * sin(tilt), z + r * sin(a) * cos(tilt)]
  for (let i = 0; i < n; i++)
    b.beam(
      lit ? 'glow' : 'metal',
      color,
      ...point((i * tau) / n),
      ...point(((i + 1) * tau) / n),
      thick,
      thick,
    )
}
export function armillary(b, x, y, z, r) {
  b.sphere('glow', amber, x, y, z, 0.13 * r, 0.13 * r, 0.13 * r, true)
  for (let i = 0; i < 4; i++) {
    const a = 0.43 + i * 0.71,
      radius = r * (0.58 + i * 0.14),
      j = i * 1.63
    hoop(b, x, y, z, radius, a, i === 2 ? jade : gold, r * 0.027, 32)
    b.sphere(
      'metal',
      i % 2 ? jade : gold,
      x + cos(j) * radius,
      y + sin(j) * radius * sin(a),
      z + sin(j) * radius * cos(a),
      0.067 * r,
      0.067 * r,
      0.067 * r,
      true,
    )
  }
  b.beam('metal', gold, x, y - r * 1.24, z, x, y + r * 1.24, z, 0.038 * r)
}
export function dial(b, x, y, z, r, tint = amber, engraved = 12) {
  hoop(b, x, y, z, r, PI / 2, bronze, r * 0.14)
  hoop(b, x, y, z, r * 0.97, PI / 2, gold, r * 0.045)
  hoop(b, x, y, z, r * 0.72, PI / 2, gold, r * 0.034)
  hoop(b, x, y, z, r * 0.59, PI / 2, tint, r * 0.013, 32, true)
  for (let i = 0; i < engraved; i++) {
    const a = (i * tau) / engraved,
      c = cos(a),
      s = sin(a)
    const p = (l) => [x + c * l * r, y + s * l * r, z]
    b.beam('glow', tint, ...p(i % 3 ? 0.8 : 0.66), ...p(0.91), r * 0.035)
    if (!(i % 3)) b.beam('metal', gold, ...p(0.095), ...p(0.5), r * 0.048)
  }
  b.sphere('metal', gold, x, y, z, r * 0.116, r * 0.116, r * 0.116)
  b.beam('metal', ivory, x, y, z + 0.09, x - r * 0.51, y + r * 0.51, z + 0.09, r * 0.076)
}
export function compass(b, x, y, z, r, tint = amber) {
  for (const [k, a] of [
    [1, 0.064],
    [0.87, 0.031],
    [0.44, 0.038],
  ])
    hoop(b, x, y, z, k * r, 0, gold, a, 48)
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12
    const p = (d) => [x + d * r * sin(a), y, z - d * r * cos(a)]
    b.beam('metal', gold, ...p(i % 3 ? 0.89 : 0.61), ...p(1), 0.072, 0.032)
    if (i % 3) continue
    b.beam('glow', tint, ...p(0.19), ...p(0.52), 0.06, 0.027)
    b.box('metal', gold, ...p(0.75), 0.18 * r * 0.25, 0.06, 0.18 * r * 0.25, -a + PI / 4)
  }
}
export function column(b, x, y, z, r, h, wall = ivory) {
  b.drum('tile', wall, x, y + h * 0.49, z, r * 0.64, r * 0.81, h, 10)
  for (const [dy, w, c] of [
    [0.04, 1.08, slate],
    [0.12, 0.91, gold],
    [0.91, 0.78, gold],
    [0.975, 1.08, ivory],
  ])
    b.drum(
      c === gold ? 'metal' : 'tile',
      c,
      x,
      y + h * dy,
      z,
      r * w,
      r * w,
      h * (c === gold ? 0.022 : 0.08),
      10,
    )
}
export function arch(b, x, y, z, r, h, thickness = 0.64) {
  for (const side of sides) column(b, x + side * r, y, z, thickness, h)
  const at = (a, rad) => [x + rad * cos(a), y + h + rad * sin(a), z]
  for (let i = 0; i < 18; i++) {
    const a = (i * PI) / 18,
      d = a + PI / 18
    for (const [r0, w, c] of [
      [r, 1.48, ivory],
      [r + thickness * 0.76, 0.23, gold],
      [r - thickness * 0.85, 0.17, jade],
    ])
      b.beam(c === ivory ? 'tile' : 'metal', c, ...at(a, r0), ...at(d, r0), w * thickness, w * thickness)
  }
  b.sphere('metal', gold, x, y + h + r, z, 0.95 * thickness, 1.47 * thickness, thickness)
}
// An ice skiff rides on runners. Its open centre is the boarding platform.
export function skiffModel(b, x, y, z) {
  b.footprint(x, z, 7, 10)
  for (const side of sides) {
    const p = (u, v, d) => [x + side * u, y + v, z + d]
    b.beam('metal', bronze, ...p(1.95, 0.06, -4.5), ...p(1.95, 0.06, 3.8), 0.19, 0.25)
    b.beam('metal', gold, ...p(1.95, 0.06, 3.8), ...p(1.6, 0.5, 4.7), 0.23)
    for (let i = 0; i <= 7; i++) {
      const at = (t) => p(2.5 - t * t, 0.9 + t * t * 0.53, t * 4.4)
      const t = (i - 4) / 4
      b.beam('wood', night, ...at(t), ...at(t + 0.25), 0.63, 0.69)
      b.beam(
        'metal',
        gold,
        ...at(t).map((v, i) => v + (i === 1 ? 0.37 : 0)),
        ...at(t + 0.25).map((v, i) => v + (i === 1 ? 0.37 : 0)),
        0.077,
      )
    }
    b.pipe('wood', night, ...p(2, 0.2, -0.4), ...p(2, 7, -0.4), 0.117)
    b.face('banner', jade, [p(2, 6.93, -0.45), p(5.45, 3.1, -0.45), p(2, 2.4, -0.45)])
    b.beam('metal', gold, ...p(2, 2.4, -0.45), ...p(5.45, 3.1, -0.45), 0.09)
    b.light(...p(2, 2, -0.4), ice, 7, 2)
  }
  b.footprint()
}
