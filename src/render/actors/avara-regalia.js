// The chains and bells belong to the existing Gaoler and Bell of Tides
// equipment. Fit them in bind space on the shared Abyss suits. No extra
// materials, scene objects, collision proxies or draw calls.
const { sin, cos, PI } = Math
const tau = 2 * PI
const iron = [0x272326, 0.52]
const pearl = [0x85e2d5, 0.09, -9]
const enamel = [0x264444, 0.34]
const trace = (n, path) => Array.from({ length: n + 1 }, (_, i) => path(i / n))

// An elongated link turns through ninety degrees relative to its
// neighbour. Use the same centre line for the connector and the drape.
function link(g, material, x, y, z, roll, angle, scale = 1) {
  const pitch = cos(angle),
    depth = sin(angle)
  g.cord(
    material,
    trace(14, (t) => {
      const a = 0.034 * scale * cos(t * tau),
        r = 0.018 * scale * sin(t * tau)
      return [
        x + a * cos(roll) - r * pitch * sin(roll),
        y + a * sin(roll) + r * pitch * cos(roll),
        z + r * depth,
        0.0062 * scale,
      ]
    }),
    0.006,
    5,
  )
}

function bell(g, x, y, z, { plate, trim }, scale) {
  const body = (u, v, d = 0) => {
    const a = u * tau
    const radius = scale * (0.014 + 0.023 * v + 0.013 * v ** 6 + 0.003 * cos(a * 8) * sin(v * PI) + d)
    return [
      x + radius * sin(a),
      y - 0.085 * scale * v,
      z + radius * cos(a),
      0.65 + 0.22 * v + 0.115 * cos(a * 8),
    ]
  }
  g.grid(plate, 24, 8, (u, v) => body(u, v), true)
  for (const band of [0.08, 0.62, 0.87])
    g.grid(trim, 24, 2, (u, v) => body(u, band + 0.122 * v, 0.003 * sin(PI * v)), true)
  g.oval(iron, x, y - 0.08 * scale, z, 0.043 * scale, 0.007, 0.043 * scale, 12, 4)
  g.oval(pearl, x, y - 0.091 * scale, z, 0.013 * scale, 0.017 * scale, 0.013 * scale, 8, 4)
}

// Layered nasal and cheek guards meet the orbit. Keep the grating
// independent of the lower jaw so the gaoler can roar behind it.
function visor(g, s, { trim, plate }) {
  const guard = (u, v, d = 0) => {
    const x = 0.014 + 0.167 * u
    const crest = 0.032 * sin(PI * u)
    return [
      s * x,
      2.008 + 0.047 * u + crest + (0.198 - 0.097 * u) * v,
      0.26 - 0.102 * u * u - 0.12 * v * v + 0.018 * crest + 0.009 * sin(7 * PI * u) * sin(v * PI) + d,
      0.51 + 0.33 * v + 0.13 * cos(7 * PI * u),
    ]
  }
  g.grid(plate, 24, 10, (u, v) => guard(u, v))
  for (const h of [0.038, 0.74, 0.94])
    g.grid(h === 0.74 ? iron : trim, 24, 1, (u, v) => guard(u, h + 0.056 * v, 0.006))
  for (let i = 0; i < 5; i++) {
    const u = 0.105 + 0.188 * i
    g.cord(
      iron,
      trace(7, (v) => [...guard(u, 0.125 + 0.74 * v, 0.003).slice(0, 3), 0.002 + 0.0035 * sin(v * PI)]),
      0.004,
      4,
    )
    g.oval(trim, ...guard(u, 0.177, 0.006).slice(0, 3), 0.006, 0.008, 0.006, 5, 4)
  }
  const muzzle = (u, v, d = 0) => {
    return [
      s * 0.154 * u,
      1.951 + 0.021 * u - 0.149 * v,
      0.293 - 0.131 * u * u + 0.014 * sin(v * PI) + d,
      0.68 + 0.21 * v,
    ]
  }
  for (const h of [0, 0.805]) {
    g.grid(iron, 18, 4, (u, v) => muzzle(u, h + 0.143 * v, 0.006 * sin(v * PI)))
    g.grid(trim, 18, 1, (u, v) => muzzle(u, h + 0.108 + 0.036 * v, 0.006))
  }
  for (let i = 0; i < 5; i++) {
    const u = 0.087 + 0.197 * i
    g.cord(
      i === 4 ? trim : plate,
      trace(8, (v) => [...muzzle(u + 0.074 * u * sin(v * PI), v).slice(0, 3), 0.0065 + 0.003 * cos(v * tau)]),
      0.007,
      6,
    )
    for (const v of [0.056, 0.863])
      g.oval(trim, ...muzzle(u, v, 0.009).slice(0, 3), 0.0061, 0.0061, 0.005, 5, 3)
  }
}

// An iridescent fan grows out of the ear behind the cheek. The ribs
// continue past the scalloped membrane and taper to translucent tips.
function gill(g, s, { plate, trim }) {
  const fan = (u, v, d = 0) => {
    const fold = cos(10 * PI * u)
    const t = v * (1 - 0.13 * (1 - fold) * v ** 3)
    const a = 0.44 + 1.93 * u
    return [
      s * (0.133 + 0.072 * t + 0.132 * t * sin(a)),
      1.94 + 0.054 * cos(a) + 0.183 * t * cos(a) - 0.055 * t * t,
      0.119 + 0.037 * sin(PI * t) - 0.124 * t - 0.015 * u + 0.009 * fold * t + d,
      0.41 + 0.207 * fold + 0.28 * t,
    ]
  }
  g.grid(plate, 30, 10, (u, v) => fan(u, v))
  for (let i = 0; i < 6; i++) {
    g.cord(
      trim,
      trace(10, (v) => [...fan(i / 5, v * 1.04, 0.003).slice(0, 3), 0.001 + 0.011 * (1 - v)]),
      0.005,
      5,
    )
  }
  for (const band of [0.65, 0.96])
    g.grid(band > 0.9 ? pearl : enamel, 40, 1, (u, v) => fan(u, band + 0.037 * v, 0.004))
  for (let i = 0; i < 8; i++) {
    const t = i / 7,
      x = 0.018 + 0.143 * t
    const y = 2.015 + 0.047 * t + 0.016 * sin(PI * t),
      z = 0.255 - 0.074 * t * t
    g.cord(
      i % 2 ? plate : trim,
      [
        [s * x, y, z, 0.012],
        [s * x * 1.12, y + 0.049, z - 0.018, 0.018],
        [s * x * 1.38, y + 0.174 - 0.095 * t, z - 0.091, 0.0007],
      ],
      0.016,
      6,
    )
    if (i % 2 === 1) g.oval(pearl, s * x, y + 0.009, z + 0.009, 0.006, 0.011, 0.006, 6, 3)
  }
}

export function fittings(g, s, gaol, horn, palette) {
  const { trim, plate } = palette
  g.bone = 'head'
  if (gaol) visor(g, s, palette)
  else gill(g, s, palette)
  for (const j of [0.28, 0.47, 0.69]) {
    const [x, y, z] = horn(j)
    const h = (gaol ? 0.188 : 0.242) * (0.91 + 0.16 * sin(j * 27))
    const spike = (t) => [
      x + s * (0.051 * t * t - 0.046 * sin(PI * t)),
      y + h * t,
      z - 0.075 * t + 0.044 * t * t,
      0.001 + 0.046 * (1 - t) ** 0.84,
      0.73 + 0.157 * cos(24 * t),
    ]
    g.cord(gaol ? plate : trim, trace(11, spike), 0.026, 7)
    if (gaol)
      g.cord(
        trim,
        trace(3, (u) => {
          const [x, y, z, r] = spike(0.35 + 0.094 * u)
          return [x, y, z, r + 0.003]
        }),
        0.026,
        7,
      )
  }
  if (gaol) {
    const [ix, iy, iz, r] = horn(0.345)
    for (let i = 0; i < 3; i++)
      link(
        g,
        i % 2 ? iron : trim,
        ix + s * 0.014 * i,
        iy - r - 0.012 - 0.049 * i,
        iz + 0.009 * i,
        1.79 * s,
        i % 2 ? 1.26 : 0.11,
      )
  }
  g.bone = 'pendant' + s
  const [x, y, z] = horn(0.774)
  link(g, trim, x, y - 0.04, z, 1.57, 0.16)
  if (gaol) {
    link(g, iron, x, y - 0.093, z, 1.57, 1.2)
    link(g, trim, x, y - 0.146, z, 1.57, 0.21)
  } else bell(g, x, y - 0.068, z, palette, 0.84)
  g.bone = 'spine'
  for (let i = 0; i < 6; i++) {
    const t = i / 5,
      x = 0.101 + 0.175 * t
    const y = 1.573 + 0.118 * t * t,
      z = 0.278 - 0.128 * t * t
    if (gaol) link(g, i % 2 ? plate : trim, x * s, y, z, s * Math.atan(1.43 * t), i % 2 ? 1.29 : 0, 1.09)
    else {
      g.oval(trim, s * x, y, z, 0.028, 0.026, 0.026, 8, 4)
      g.oval(pearl, s * x, y, z + 0.016, 0.013, 0.017, 0.014, 7, 4)
    }
  }
  if (!gaol) bell(g, s * 0.181, 1.581, 0.268, palette, 1.06)
  g.bone = 'head'
}
