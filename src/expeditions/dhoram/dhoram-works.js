// Brass is repeated on interactive mechanisms. The black bevel around
// hot metal keeps the profile legible against either a flame or a cloud.
const { sin, cos, hypot, PI } = Math
export const iron = 0x29222a,
  copper = 0xac643d,
  gold = 0xe6a45e,
  limestone = 0xbb9e77,
  basalt = 0x5d5657,
  fire = 0xff8a30,
  sky = 0x70e2ff,
  slate = 0x495366
export const sides = [-1, 1]
export function bell(b, x, y, z, r, glass = fire) {
  // Profile of a cast bell from a hanging crown to a flared lip.
  const profile = [
    [0, 0.22],
    [0.1, 0.22],
    [0.27, 0.49],
    [0.46, 0.57],
    [1.14, 0.67],
    [1.43, 0.79],
    [1.54, 0.97],
    [1.63, 1],
    [1.66, 0.97],
  ]
  for (let i = 1; i < profile.length; i++) {
    const [a, u] = profile[i - 1],
      [c, v] = profile[i]
    b.drum('metal', i === 7 ? gold : copper, x, y - (r * (a + c)) / 2, z, u * r, v * r, r * (c - a), 16)
  }
  for (const [a, w] of [
    [0.42, 0.575],
    [0.47, 0.6],
    [1.14, 0.7],
    [1.32, 0.78],
    [1.46, 0.86],
  ])
    b.drum('metal', gold, x, y - r * a, z, w * r, w * r, 0.044 * r, 16)
  b.drum('glow', glass, x, y - r * 1.67, z, 0.81 * r, 0.78 * r, 0.012 * r, 16)
  b.drum('metal', iron, x, y - r * 1.84, z, 0.095 * r, 0.095 * r, 0.37 * r)
  b.sphere('metal', gold, x, y - r * 2, z, r * 0.17, r * 0.23, r * 0.17, true)
}
export function cog(b, x, y, z, r, glow) {
  const point = (a, s) => [x + cos(a) * s * r, y + sin(a) * s * r, z]
  for (let j = 0; j < 20; j++) {
    const a = (j * PI) / 10
    b.beam('metal', copper, ...point(a, 0.87), ...point(a + PI / 10, 0.87), r * 0.12, r * 0.14)
    b.box('metal', gold, ...point(a, 0.955), r * 0.189, r * 0.145, r * 0.17, 0, a)
    if (j % 4 === 0) b.beam('metal', copper, x, y, z, ...point(a, 0.86), r * 0.11)
  }
  b.pipe('metal', iron, x, y, z - r * 0.18, x, y, z + r * 0.18, r * 0.255)
  b.pipe('glow', glow, x, y, z - r * 0.19, x, y, z + r * 0.19, r * 0.12)
}
// A parabola approximates a hanging cable. Sag is the vertical drop
// from the straight line joining the two anchors at t = 0.5.
export function cable(b, a, c, sag, width, type = 'metal', tint = iron) {
  const span = hypot(...a.map((v, i) => c[i] - v))
  const n = Math.min(20, Math.max(3, Math.ceil(span * 0.38)))
  let pt = a
  for (let j = 1; j <= n; j++) {
    const t = j / n
    const q = a.map((v, k) => v + (c[k] - v) * t - (k === 1 ? sag * 4 * t * (1 - t) : 0))
    b.beam(type, tint, ...pt, ...q, width)
    pt = q
  }
}
export function arch(b, x, y, z, r, h, d, tint = limestone) {
  const count = 15,
    thick = r * 0.132
  const p = (n, u) => [x + cos((n * PI) / count) * u, y + h + sin((n * PI) / count) * u, z]
  for (let j = 0; j < count; j++) {
    const key = j === 7
    b.beam('stone', key ? gold : tint, ...p(j, r), ...p(j + 1, r), thick * (key ? 1.77 : 1.04), d)
    b.beam('stone', basalt, ...p(j, r + thick), ...p(j + 1, r + thick), thick * 0.69, d * 0.94)
  }
  for (const s of sides) {
    b.box('stone', basalt, x + s * r, y + h / 2, z, thick * 1.6, h, d)
    b.box('stone', tint, x + s * r, y + h, z, thick * 2.15, thick, d + 0.25)
    b.box('stone', tint, x + s * r, y + thick * 0.82, z, thick * 2.21, thick * 1.64, d + 0.34)
  }
}
// An open freight cabin with two loading faces leaves the boarding
// target and the return route free. The wheel is the cabin's suspension.
export function freightCage(b, x, y, z, atVeyra = false) {
  const r = 1.89
  for (const s of sides)
    for (const d of sides) {
      const u = x + s * r,
        v = z + d * r
      b.box('metal', iron, u, y + 1.79, v, 0.159, 3.8, 0.159)
      b.box('metal', gold, u, y + 0.21, v, 0.23, 0.47, 0.23)
      b.box('glow', fire, u, y + 3.1, v, 0.19, 0.4, 0.19)
      b.beam('metal', copper, u, y + 3.71, v, x, y + 5.23, z, 0.13)
    }
  for (const h of [0.59, 1.04])
    for (const s of sides) b.box('metal', copper, x + s * r, y + h, z, 0.12, 0.08, r * 2)
  b.box('wood', 0x654331, x, y + 0.015, z, r * 2 + 0.24, 0.08, r * 2 + 0.24)
  b.box('metal', iron, x, y + 3.7, z, r * 2 + 0.42, 0.18, r * 2 + 0.42)
  b.box('metal', gold, x, y + 3.84, z, r * 2 + 0.19, 0.12, r * 2 + 0.19)
  b.pipe('metal', iron, x, y + 4.75, z, x, y + 5.75, z, 0.12)
  cog(b, x, y + 5.83, z, 0.66, sky)
  for (const s of sides) {
    const v = z + s * 1.05
    cable(b, [x, y + 6.34, v], [x + (atVeyra ? 94 : -94), y + 46, v + (atVeyra ? 29 : 3)], 6, 0.12)
    cable(b, [x, y + 6.34, v], [x + (atVeyra ? -23 : 19), y + 19, v + (atVeyra ? -28 : 7)], 3, 0.12)
  }
  b.box('metal', copper, x, y + 6.24, z, 0.19, 0.18, 2.4)
}
