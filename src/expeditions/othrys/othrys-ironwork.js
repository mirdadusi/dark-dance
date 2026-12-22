export const brass = 0xcb9558,
  iron = 0x392f34,
  bronze = 0x8c4c28,
  limestone = 0xcec1ae,
  slate = 0x423e47,
  tiles = 0x3e6771,
  brick = 0x8f4935,
  scarlet = 0xff4a21,
  ice = 0x7ce7f1,
  gold = 0xffb252
const { cos, sin, PI } = Math
export const tau = PI * 2

// A circular tooth occupies a fixed fraction of its pitch. The bridge
// over Redwatch has the same empty slot as the tracing on Soren's bench.
export function gear(b, x, y, z, r, n, light, missing = false) {
  const point = (a, d) => [x + sin(a) * d * r, y + cos(a) * d * r, z]
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n,
      end = ((i + 1) * tau) / n
    for (const [d, weight, style, tint] of [
      [0.85, 0.098, 'metal', brass],
      [0.735, 0.044, 'glow', light],
      [0.28, 0.074, 'metal', bronze],
    ])
      b.beam(style, tint, ...point(a, d), ...point(end, d), weight * r * 1.12, r * 0.109)
    if (i || !missing) b.beam('metal', iron, ...point(a, 0.87), ...point(a, 1), (2.7 * r) / n, 0.128 * r)
    if (i % 3 === 0) {
      b.beam('metal', brass, ...point(a, 0.29), ...point(a, 0.84), r * 0.066, r * 0.084)
      for (const s of [-1, 1])
        b.beam('metal', bronze, ...point(a, 0.5), ...point(a + 0.104 * s, 0.735), r * 0.032, r * 0.04)
      b.sphere('glow', light, ...point(a, 0.848), r * 0.036, r * 0.036, r * 0.095)
    }
  }
  b.pipe('metal', iron, x, y, z - r * 0.13, x, y, z + r * 0.13, 0.26 * r)
  b.pipe('metal', brass, x, y, z - r * 0.16, x, y, z + r * 0.16, 0.198 * r)
  b.pipe('glow', light, x, y, z - r * 0.17, x, y, z + r * 0.17, 0.109 * r)
}
// Profile of a pointed arch. A lower spring line expands the haunches.
export function arch(b, x, y, z, r, h, w, material, color, depth = 0.68, along = false) {
  const point = (u) => [
    x + (along ? 0 : r * u),
    y + h * (1 - Math.abs(u) ** 1.39) ** 0.67,
    z + (along ? r * u : 0),
  ]
  for (let i = -6; i < 6; i++)
    b.beam(material, color, ...point(i / 6), ...point((i + 1) / 6), along ? depth : w, along ? w : depth)
}
export function lamp(b, x, y, z, size, light = gold, fire = false) {
  b.drum('metal', iron, x, y - 0.38 * size, z, size * 0.27, size * 0.12, size * 0.25, 6)
  b.drum('glow', light, x, y, z, size * 0.18, size * 0.22, size * 0.59, 6)
  b.drum('metal', brass, x, y + 0.39 * size, z, 0.01, size * 0.3, size * 0.29, 6)
  if (fire) b.light(x, y, z, light, 9 * size, 2.1 * size)
}
export function inlay(b, x, y, z, r, n, color, thickness = 0.09, style = 'metal') {
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n,
      d = ((i + 1) * tau) / n
    b.beam(
      style,
      color,
      x + r * sin(a),
      y,
      z + r * cos(a),
      x + r * sin(d),
      y,
      z + r * cos(d),
      thickness,
      0.023,
    )
  }
}
