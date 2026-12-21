const { sin, cos, PI } = Math
const oak = 0x8e5732,
  iron = 0x33262b,
  brass = 0xcb9650,
  tarnish = 0x438781

// Build around a local axle so every rotating part can share the same
// transform. Depth along the shaft is in local z. World y is the bearing.
export function waterwheel(piece, x, y, z, radius, yaw = 0) {
  const rotor = piece(
    (b) => {
      const point = (a, r, d) => [radius * sin(a) * r, radius * cos(a) * r, radius * d]
      const divisions = 24
      for (const s of [-1, 1]) {
        const d = 0.155 * s
        for (let i = 0; i < divisions; i++) {
          const a = (i * PI) / 12,
            next = a + PI / 12
          if (i % 3 === 0) {
            b.beam('wood', oak, ...point(a, 0.065, d), ...point(a, 0.93, d), 0.063 * radius, 0.051 * radius)
            b.beam('metal', iron, ...point(a, 0.4, d), ...point(a + s * 0.73, 0.89, d), 0.028 * radius)
            b.pipe('metal', brass, ...point(a, 0.88, d), ...point(a, 0.88, d * 1.3), radius * 0.023)
          }
          b.beam('wood', oak, ...point(a, 0.89, d), ...point(next, 0.89, d), 0.091 * radius, 0.044 * radius)
          b.beam(
            'metal',
            tarnish,
            ...point(a, 0.95, d),
            ...point(next, 0.95, d),
            0.026 * radius,
            0.056 * radius,
          )
          if (s === 1)
            b.box(
              'wood',
              i % 3 ? 0x835933 : 0x5d3925,
              ...point(a, 0.94, 0),
              radius * 0.034,
              radius * 0.191,
              radius * 0.37,
              0,
              -a + 0.18,
            )
        }
      }
      b.pipe('metal', iron, 0, 0, -radius * 0.38, 0, 0, radius * 0.24, 0.164 * radius)
      b.pipe('metal', brass, 0, 0, radius * 0.23, 0, 0, radius * 0.26, 0.147 * radius)
      b.pipe('metal', tarnish, 0, 0, radius * 0.26, 0, 0, radius * 0.281, 0.082 * radius)
    },
    x,
    z,
  )
  rotor.position.y = y
  rotor.rotation.order = 'YXZ'
  rotor.rotation.y = yaw
  rotor.name = 'Sluice wheel'
  return rotor
}

export function winch(b, x, y, z, tint) {
  b.drum('stone', 0x867969, x, y + 0.21, z, 0.69, 0.79, 0.42)
  b.drum('metal', tarnish, x, y + 0.52, z, 0.29, 0.45, 0.26)
  for (let i = 0; i < 5; i++) b.drum('wood', oak, x, y + 0.61 + i * 0.078, z, 0.38, 0.38, 0.068)
  for (let i = 0; i < 4; i++) b.box('wood', oak, x, y + 1.05, z, 2.1, 0.083, 0.086, (i * PI) / 4)
  b.drum('metal', brass, x, y + 1.15, z, 0.48, 0.54, 0.11)
  b.drum('glow', tint, x, y + 1.23, z, 0.24, 0.28, 0.09)
}
