// The same spiral and hammered-copper sun recur in the cities, lock and cage.
// Everything here is batched into the surrounding block, never an object per tile.
export const gold = 0xe9aa55,
  copper = 0xa45530,
  bronze = 0x603728,
  jade = 0x1e767c
export const ink = 0x26202b,
  lapis = 0x21395e,
  ash = 0x715456,
  ivory = 0xf0cd96
export const flame = 0xff932d,
  ice = 0x42dbff
const { sin, cos, PI } = Math
export const circle = PI * 2,
  signs = [-1, 1]

export function ring(b, x, y, z, r, color, size, flat = false, type = 'metal', n = 32) {
  function pt(i) {
    const a = (i * circle) / n
    return flat ? [x + r * cos(a), y, z + r * sin(a)] : [x + r * cos(a), y + r * sin(a), z]
  }
  for (let i = 0; i < n; i++) b.beam(type, color, ...pt(i), ...pt(i + 1), size, size * 1.26)
}

export function sun(b, x, y, z, r, tint) {
  const at = (a, v, h) => [x + r * v * cos(a), y + r * v * sin(a), z + h]
  ring(b, x, y, z, r, gold, r * 0.079)
  ring(b, x, y, z, r * 0.85, copper, r * 0.03)
  ring(b, x, y, z, r * 0.4, gold, r * 0.09, false, 'metal', 16)
  for (let j = 0; j < 24; j++) {
    const a = (j * circle) / 24
    const l = j % 3 ? 1.18 : 1.57
    b.face('metal', j % 3 ? copper : gold, [at(a - 0.108, 1, 0), at(a, l, 0.056), at(a + 0.108, 1, 0)])
    b.face('metal', gold, [at(a - 0.108, 0.45, 0), at(a + 0.154, 0.86, 0.05), at(a + 0.108, 0.45, 0)])
    if (!(j % 3)) b.sphere('glow', tint, ...at(a, l, 0), r * 0.042)
  }
  b.sphere('glow', tint, x, y, z, r * 0.39, r * 0.39, r * 0.2, true)
}

// A bulbous, ribbed cap made of lathed sections with an open lantern.
export function dome(b, x, y, z, r, color, fine = true) {
  const bands = [
    [0, 0.82],
    [0.2, 0.97],
    [0.43, 1],
    [0.7, 0.88],
    [0.92, 0.65],
    [1.22, 0.23],
    [1.48, 0.05],
  ]
  const at = (i, a) => [x + r * bands[i][1] * sin(a), y + r * bands[i][0], z + r * bands[i][1] * cos(a)]
  for (let i = 1; i < bands.length; i++) {
    const [h, w] = bands[i],
      [v, d] = bands[i - 1]
    b.drum('metal', color, x, y + r * (h + v) * 0.5, z, r * w, r * d, r * (h - v), fine ? 16 : 8)
    if (fine)
      for (let j = 0; j < 8; j++) {
        const a = (j * PI) / 4
        b.beam('metal', gold, ...at(i - 1, a), ...at(i, a), r * 0.033)
      }
  }
  b.drum('metal', gold, x, y + 0.07 * r, z, 0.94 * r, r * 0.91, 0.15 * r)
  b.drum('metal', gold, x, y + 1.6 * r, z, 0.002 * r, 0.063 * r, r * 0.72, 6)
  b.sphere('glow', flame, x, y + 1.52 * r, z, r * 0.074)
}

export function minaret(b, x, y, z, r, h, color, fine = true) {
  const disc = (m, c, v, a, d, k, n = 8) => b.drum(m, c, x, y + h * v, z, a * r, d * r, h * k, n)
  disc('stone', ink, 0.05, 1, 1.3, 0.16)
  disc('plaster', color, 0.43, 0.62, 1, 0.76)
  disc('metal', copper, 0.63, 1.02, 0.71, 0.064)
  disc('metal', gold, 0.665, 1.08, 1.08, 0.018)
  disc('glow', color === lapis ? ice : flame, 0.792, 0.46, 0.48, 0.216)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    b.drum(
      'metal',
      copper,
      x + 0.62 * r * sin(a),
      y + 0.786 * h,
      z + 0.62 * r * cos(a),
      r * 0.085,
      r * 0.12,
      h * 0.264,
      5,
    )
    if (fine) {
      b.beam(
        'metal',
        copper,
        x + r * sin(a),
        y + 0.105 * h,
        z + r * cos(a),
        x + 0.746 * r * sin(a),
        y + 0.66 * h,
        z + 0.746 * r * cos(a),
        0.103 * r,
      )
      b.box(
        'glow',
        flame,
        x + 0.877 * r * sin(a),
        y + 0.41 * h,
        z + 0.877 * r * cos(a),
        0.106 * r,
        h * 0.27,
        0.063 * r,
        a,
      )
    }
  }
  disc('metal', bronze, 0.904, 0.68, 1.05, 0.048)
  disc('metal', gold, 0.871, 1.12, 1, 0.018)
  dome(b, x, y + 0.916 * h, z, r * 0.76, color === lapis ? jade : copper, false)
}

// Splayed horseshoe arch, matching the plaster bands over the market lintels.
export function arch(b, x, y, z, radius, spring, color, depth = 1) {
  const { box, beam, drum } = b
  for (const s of signs) {
    const u = x + s * radius
    box('stone', color, u, y + spring / 2, z, 0.55, spring, depth)
    box('metal', copper, u, y + spring, z, 0.95, 0.3, depth + 0.37)
    drum('metal', gold, u, y + spring - 0.31, z, 0.56, 0.37, 0.31, 8)
    const p = (j, o = 0, v = 0) => {
      const a = (j * PI) / 20
      return [
        x + s * (radius * cos(a) + o),
        y + spring + radius * (1.12 * sin(a) + 0.34 * (1 - cos(a)) ** 3) + o,
        z + v,
      ]
    }
    for (let i = 0; i < 10; i++) {
      beam('stone', i % 2 ? ash : color, ...p(i), ...p(i + 1), 0.6, depth)
      for (const v of signs)
        beam('metal', gold, ...p(i, -0.18, v * depth * 0.503), ...p(i + 1, -0.18, v * depth * 0.503), 0.12)
    }
  }
  b.box('metal', copper, x, y + spring + radius * 1.46, z, 0.8, 0.8, depth + 0.3, 0, PI / 4)
}

export function lantern(b, x, y, z, c, lit = true) {
  b.drum('metal', bronze, x, y + 0.49, z, 0.08, 0.34, 0.3, 8)
  b.drum('glow', c, x, y, z, 0.26, 0.19, 0.69, 8)
  b.drum('metal', copper, x, y - 0.43, z, 0.29, 0.05, 0.21, 8)
  for (const s of signs) b.box('metal', bronze, x + 0.21 * s, y, z, 0.074, 0.74, 0.14)
  if (lit) b.light(x, y, z, c, 15, 2.4)
}
