const { sin, cos, PI } = Math
export const sides = [-1, 1]
export const brass = 0xb78344,
  timber = 0x472e29,
  ink = 0x212134,
  slate = 0x465573
export const rime = 0xefefd9,
  silver = 0x9cadbd,
  amber = 0xff952f,
  polar = 0x51e9ef

// Star of eight bearings. Long rays identify the cardinal points from
// either camera, from the ship's sails to the Black Meridian floor.
export function compass(b, x, y, z, r, color, flat = false, type = 'metal') {
  function p(i, rad) {
    const u = r * rad * cos((i * PI) / 4),
      v = r * rad * sin((i * PI) / 4)
    return flat ? [x + u, y, z + v] : [x + u, y + v, z]
  }
  for (let i = 0; i < 8; i++) {
    const a = p(i, i % 2 ? 0.62 : 1),
      v = p(i, 0)
    b.face(type, color, [v, p(i - 0.5, 0.24), a])
    b.face('metal', silver, [v, a, p(i + 0.5, 0.24)])
  }
}

export function lightbox(b, x, y, z, color = amber, cast = true) {
  b.drum('glow', color, x, y, z, 0.139, 0.11, 0.44, 6)
  b.drum('metal', brass, x, y + 0.31, z, 0.042, 0.25, 0.18, 6)
  b.drum('metal', brass, x, y - 0.3, z, 0.21, 0.066, 0.15, 6)
  for (const s of sides) b.box('metal', ink, x + s * 0.13, y, z, 0.031, 0.51, 0.061)
  if (cast) b.light(x, y, z, color, 12, 2.4)
}

// Rib traces a two-centre pointed arch. A slightly off-centre keystone
// lets the interior galleries lean progressively towards the organ.
export function lancet(b, x, y, z, r, spring, c = brass, size = 0.16, depth = 0.34, lean = 0) {
  for (const sign of sides) {
    let last = [x + sign * r, y, z]
    for (let i = 0; i <= 7; i++) {
      const a = ((i / 7) * PI) / 3
      const next = [x + sign * r * (2 * cos(a) - 1) + lean * sin(a), y + spring + 1.79 * r * sin(a), z]
      b.beam('stone', c, ...last, ...next, size, depth)
      last = next
    }
  }
}

export function doorway(b, x, y, z, r, color) {
  b.box('dark', ink, x, y + 1.04 * r, z, 2 * r, 2.08 * r, 0.3)
  b.face('dark', ink, [
    [x - r, y + 2.07 * r, z + 0.14],
    [x + r, y + 2.07 * r, z + 0.14],
    [x, y + 3.46 * r, z + 0.14],
  ])
  lancet(b, x, y, z, r, 1.97 * r, silver, 0.24, 0.31)
  b.box('wood', timber, x, y + 0.99 * r, z + 0.17, 1.78 * r, 1.98 * r, 0.11)
  for (const s of sides) {
    b.box('metal', brass, x + s * 0.04, y + r, z + 0.26, 0.045, 2 * r, 0.07)
    b.sphere('metal', silver, x + s * 0.19 * r, y + 0.95 * r, z + 0.31, 0.09 * r)
    for (const dy of [0.4, 1.56]) {
      b.box('metal', brass, x + s * 0.53 * r, y + dy * r, z + 0.26, 0.72 * r, 0.094 * r, 0.08)
      b.box('metal', silver, x + s * 0.16 * r, y + dy * r, z + 0.28, 0.19 * r, 0.19 * r, 0.083, 0, 0.785)
    }
  }
  compass(b, x, y + 2.45 * r, z + 0.19, 0.51 * r, color, false, 'glow')
}
