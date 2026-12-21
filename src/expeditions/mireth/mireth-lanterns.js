export const copper = 0x9d6138,
  timber = 0x573827,
  mint = 0x67ffe0,
  brass = 0xe6b067,
  honey = 0xff9a35,
  reed = 0x357465,
  ink = 0x1a292a,
  stone = 0x788783,
  rose = 0xb43e2d
const { PI, sin, cos } = Math
export function lantern(b, x, y, z, c = honey, k = 1, lit = false) {
  b.drum('glow', c, x, y, z, 0.27 * k, 0.226 * k, 0.72 * k, 7)
  for (const s of [-1, 1])
    b.drum(
      'metal',
      copper,
      x,
      y + 0.426 * s * k,
      z,
      (s > 0 ? 0.11 : 0.32) * k,
      (s < 0 ? 0.12 : 0.35) * k,
      0.19 * k,
      7,
    )
  for (let i = 0; i < 5; i++) {
    const a = i * PI * 0.4
    b.beam(
      'metal',
      brass,
      x + cos(a) * 0.265 * k,
      y + 0.37 * k,
      z + sin(a) * 0.265 * k,
      x + cos(a) * 0.226 * k,
      y - 0.37 * k,
      z + sin(a) * 0.226 * k,
      0.029 * k,
    )
  }
  if (lit) b.light(x, y, z, c, 9 * k, 3.8 * k)
}
export function needle(b, x, y, z, sign) {
  for (const s of [-1, 1]) {
    b.beam('metal', brass, x, y, z - 1.6 * sign, x + s * 0.54, y, z - 0.43 * sign, 0.105)
    b.beam('metal', brass, x + s * 0.54, y, z - 0.43 * sign, x, y, z + 1.23 * sign, 0.105)
    for (let i = 0; i < 3; i++)
      b.beam(
        'glow',
        mint,
        x,
        y,
        z + sign * (0.84 - i * 0.61),
        x + s * (0.41 - i * 0.06),
        y,
        z + sign * (0.25 - i * 0.55),
        0.055,
      )
  }
  b.beam('metal', brass, x, y, z - 1.62 * sign, x, y, z + 1.76 * sign, 0.1)
}
export function ribs(b, x, y, z, w, h, thickness, c, material = 'metal') {
  for (const s of [-1, 1]) {
    let a = x + s * w,
      Y = y
    for (let i = 1; i <= 6; i++) {
      const f = i / 6,
        r = Math.pow(f, 1.88)
      const u = x + s * w * (1 - r),
        v = y + h * f
      b.beam(material, c, a, Y, z, u, v, z, thickness, thickness * 1.58)
      a = u
      Y = v
    }
  }
}
