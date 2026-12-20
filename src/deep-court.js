// The glass court grows six-sided crystals. The cinder court has fluted
// copper horns and bat membranes. All surfaces bind to the same skeleton.
const { sin, cos, PI, max } = Math
const tau = 2 * PI
const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i))
const iron = [0x302937, 0.43],
  bronze = [0xa76236, 0.5],
  bone = [0xe6d4bb, 0.06, -4],
  gloom = [0x120e18],
  magma = [0xfe6021, 0.14, 1.55]
export const courts = [
  {
    cloth: [0x15344a],
    trim: [0xa2d7cd, 0.48],
    plate: [0x26546c, 0.44],
    gem: [0x49f9fc, 0.09, 1.83],
    core: [0xaaffff, 0.11, 1.52],
  },
  {
    cloth: [0x571931],
    trim: [0xd98b48, 0.47],
    plate: [0x36273f, 0.47],
    gem: [0xe370ff, 0.09, 1.76],
    core: magma,
  },
]

// Indexed facets have sharp edges and a lighter cap. The slight tilt
// of the top bevel varies between crystals to break up parallel bands.
function prism(g, m, x, y, z, dx, dy, dz, r) {
  for (let f = 0; f < 6; f++) {
    g.grid(m, 1, 3, (u, v, j, i) => {
      const a = (PI * (f + u)) / 3
      const t = [0, 0.18, 0.77 + 0.045 * cos(a + dx), 1][i]
      const w = r * [0.63, 1, 0.85, 0][i]
      const shade = [0.14, 0.36, 1.15, 2.1][i] * (0.7 + 0.3 * sin(6.88 * f + dy * 15))
      return [
        x + t * dx + w * sin(a),
        y + t * dy - (w * sin(a) * dx) / max(0.23, dy),
        z + t * dz + w * cos(a),
        shade,
      ]
    })
  }
}

function horn(g, base, radius, point, metal) {
  // A keratin sheath has a rib at each growth ring.
  g.cord(
    base,
    line(46, (t) => [
      ...point(t),
      radius * (1 - t) ** 0.74 * (1 + 0.07 * cos(t * 90)) + 0.0004,
      0.86 + 0.22 * cos(t * 92) + 0.2 * t,
    ]),
    radius,
    9,
  )
  for (let i = 0; i < 4; i++) {
    const h = i * 0.143 + 0.078
    const cuff = (t) => [...point(t), radius * (1 - t) ** 0.74 * 1.117]
    g.cord(metal, [cuff(h), cuff(h + 0.025)], 0.01, 10)
  }
}

function mantle(g, tide, { gem, trim, plate, core }) {
  // Broad fins rise from Istriel's shoulder blades. Veyrath's ragged
  // wings hinge at the same joints but fold lower over his back.
  for (const s of [-1, 1]) {
    g.bone = 'fin' + s
    const end = (t) => {
      const x = tide ? 0.52 + 0.68 * sin(t * 1.68) : 0.85 + 0.53 * sin(t * 2.08)
      const h = tide ? 2.59 - 1.42 * t : 2.38 - 1.69 * t
      return [s * x, h, -0.62 - 0.16 * cos(t * 4)]
    }
    const rib = (u, v) => {
      const [a, b, c] = end(u)
      const bend = v * (1 - v)
      return [
        s * 0.186 * (1 - v) + v * a + s * bend * 0.23,
        1.563 * (1 - v) + b * v + bend * (tide ? 0.27 : 0.65),
        -0.106 * (1 - v) + c * v - 0.11 * bend,
      ]
    }
    const n = tide ? 7 : 5
    for (let j = 0; j <= n; j++) {
      const points = line(10, (v) => [...rib(j / n, v), 0.006 + (1 - v) * (j === 0 ? 0.077 : 0.039)])
      g.cord(j === 0 ? plate : tide ? trim : iron, points, 0.03, 7)
      g.cord(
        j === 0 ? core : gem,
        points.map(([x, y, z, r]) => [x, y, z + r, 0.004 + 0.09 * r]),
        0.005,
        4,
      )
      if (j === n) continue
      const web = (u, v) => {
        const notch = sin(u * PI) * (0.18 + 0.05 * sin(j * 8)) + 0.015 * sin(34 * u)
        const t = v - notch * v ** 4
        const [x, y, z] = rib((u + j) / n, t)
        return [
          x,
          y,
          z - 0.11 * sin(PI * u) * sin(2.26 * v),
          (0.54 + 0.24 * sin(u * PI) + 0.17 * cos(32 * u + v)) * v + 0.14,
        ]
      }
      g.grid(tide ? [0x39acbb, 0.32, 0.24] : [0x812d52, 0.13, -1], 12, 8, web)
      g.grid(core, 12, 1, (u, v) => web(u, 0.971 + 0.029 * v))
    }
  }
}

function crown(g, tide, { trim, gem, core, plate }) {
  g.bone = 'head'
  g.oval(plate, 0, 2.019, -0.027, 0.211, 0.226, 0.208, 20, 12)
  g.oval(gloom, 0, 1.977, 0.057, 0.188, 0.181, 0.185, 18, 11)
  for (const s of [-1, 1]) {
    // Slanted sockets, a lower lid plate and a recessed pupil.
    g.oval(gem, s * 0.082, 1.976, 0.224, 0.061, 0.018, 0.014, 14, 6, s * 0.28)
    g.oval(core, s * 0.079, 1.974, 0.24, 0.006, 0.014, 0.003, 8, 4)
    g.cord(
      trim,
      [
        [0, 1.978, 0.257, 0.012],
        [s * 0.093, 2.024, 0.228, 0.029],
        [s * 0.187, 2.089, 0.154, 0.038],
        [s * 0.252, 2.22, -0.015, 0.002],
      ],
      0.028,
      7,
    )
    for (let j = 0; j < 3; j++) {
      g.cord(
        j === 2 ? trim : plate,
        [
          [s * 0.064, 1.935 - 0.029 * j, 0.229, 0.013],
          [s * 0.168, 1.969 - 0.041 * j, 0.15, 0.037],
          [s * 0.214, 2.016 - 0.051 * j, 0.02, 0.031],
          [s * 0.269, 2.058 - 0.063 * j, -0.116, 0.001],
        ],
        0.025,
        7,
      )
    }
    if (tide) {
      // The crown and the long veil frame an articulated porcelain mask.
      for (let j = 0; j < 4; j++)
        prism(
          g,
          j % 2 ? gem : trim,
          0.042 * s * (j + 1),
          2.027 + j * 0.007,
          0.174 - 0.064 * j,
          s * (0.092 + 0.101 * j),
          0.572 - 0.087 * j,
          -0.169 - 0.039 * j,
          0.073,
        )
      for (let j = 0; j < 6; j++) {
        const point = (t) => [
          s * (0.19 + j * 0.012 + 0.117 * t + 0.025 * sin(4 * t + j)),
          2.067 - t * (0.711 + 0.03 * j),
          0.03 - 0.038 * j - 0.09 * t - 0.15 * t * t,
        ]
        g.cord(
          j % 2 ? trim : bone,
          line(12, (t) => [...point(t), 0.037 * (1 - t) + 0.003]),
        )
        g.oval(gem, ...point(0.87), 0.017, 0.041, 0.018, 6, 3)
      }
      g.cord(trim, [
        [s * 0.139, 1.963, 0.19, 0.015],
        [s * 0.075, 1.872, 0.224, 0.029],
        [s * 0.023, 1.815, 0.228, 0.003],
      ])
    } else {
      // Curl first backwards then forward around the ear and up again.
      horn(
        g,
        iron,
        0.112,
        (t) => [
          s * (0.139 + 0.408 * sin(2.03 * t)),
          2.074 + 0.312 * sin(4.49 * t) + 0.21 * t,
          -0.04 - 0.206 * sin(4.58 * t) + 0.12 * t,
        ],
        bronze,
      )
      horn(
        g,
        bronze,
        0.058,
        (t) => [s * (0.105 + 0.25 * t), 2.155 + 0.467 * t, -0.097 - 0.199 * sin(t * PI)],
        iron,
      )
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (0.02 + i * 0.029),
        z = 0.236 - i * i * 0.0048
      g.cord(
        bone,
        [
          [x, 1.909, z, 0.014],
          [x, 1.874 - (i === 2 ? 0.045 : 0), z + 0.009, 0.001],
        ],
        0.012,
        6,
      )
    }
  }
  g.cord(trim, [
    [0, 1.906, 0.271, 0.014],
    [0, 2.026, 0.239, 0.045],
    [0, 2.167, 0.151, 0.072],
    [0, 2.281, -0.042, 0.002],
  ])
  prism(g, core, 0, 2.066, 0.242, 0, tide ? 0.267 : 0.148, -0.12, 0.049)
  g.bone = 'jaw'
  g.oval(plate, 0, 1.823, 0.132, 0.115, 0.066, 0.108, 14, 6)
  for (let j = -4; j <= 4; j++) {
    const x = j * 0.026,
      z = 0.242 - 0.0026 * j * j
    g.cord(
      tide ? trim : bone,
      [
        [x, 1.847, z, 0.013],
        [x, 1.875 + (Math.abs(j) === 4 ? 0.092 : 0), z + 0.012, 0.001],
      ],
      0.011,
      5,
    )
  }
  for (let s of [-1, 1])
    g.cord(trim, [
      [s * 0.131, 1.914, 0.103, 0.015],
      [s * 0.103, 1.82, 0.194, 0.026],
      [0, 1.751, 0.234, 0.006],
    ])
  g.oval(core, 0, 1.819, 0.232, 0.023, 0.052, 0.018, 6, 3)
}

function relic(g, tide, { gem, core, trim, plate }) {
  g.bone = 'hand1'
  const x = 0.346,
    z = 0.1
  g.cord(plate, [
    [x, -0.074, z, 0.023],
    [x, 0.22, z, 0.053],
    [x, 1.91, z, 0.035],
    [x, 2.12, z, 0.051],
  ])
  for (let i = 0; i < 7; i++) g.oval(trim, x, 0.356 + i * 0.262, z, 0.063, 0.029, 0.063, 10, 3)
  for (let s of [-1, 1]) {
    if (tide) {
      g.cord(trim, [
        [x, 1.75, z, 0.055],
        [x + s * 0.231, 1.925, z, 0.052],
        [x + s * 0.277, 2.104, z, 0.043],
        [x + s * 0.245, 2.443, z, 0.001],
      ])
      prism(g, core, x + s * 0.22, 1.903, z, s * 0.055, 0.391, 0, 0.039)
    } else {
      // Three curved bevels around a hooked volcanic cleaver.
      for (const face of [-1, 1]) {
        const edge = (u, v, d = 0) => [
          x + (0.042 + 0.415 * u - 0.089 * sin(v * PI)) * s,
          2.043 + (0.24 + 0.73 * u) * (v - 0.54),
          z + face * (0.115 * (1 - u) + d),
          0.63 + 0.73 * u,
        ]
        g.grid(iron, 8, 14, (u, v) => edge(u, v))
        g.grid(core, 1, 14, (u, v) => edge(0.929 + 0.071 * u, v, 0.002))
        for (const y of [0.23, 0.36, 0.83]) g.grid(trim, 1, 14, (u, v) => edge(y + 0.018 * u, v, 0.004))
        for (let j = 0; j < 4; j++)
          g.oval(bronze, ...edge(0.536, 0.22 + j * 0.18, 0.002).slice(0, 3), 0.016, 0.016, 0.013, 6, 3)
      }
    }
  }
  prism(g, gem, x, 1.894, z, 0, tide ? 0.786 : 0.634, 0, tide ? 0.106 : 0.153)
  g.bone = 'hand-1'
  for (let i = -1; i <= 2; i++)
    g.cord(trim, [
      [-x + i * 0.047, 0.959, z, 0.021],
      [-x + i * 0.057, 0.9, z + 0.157, 0.029],
      [-x + i * 0.064, 0.721, z + 0.273, 0.001],
    ])
}

export function deepCourt(g, kind, cave) {
  const p = courts[cave],
    { gem, plate, trim, core } = p
  const tide = cave === 0,
    boss = kind === 'warden'
  if (boss) {
    mantle(g, tide, p)
    crown(g, tide, p)
    relic(g, tide, p)
  }
  for (const s of [-1, 1]) {
    g.bone = 'arm' + s
    for (let j = 0; j < (boss ? 5 : 3); j++) {
      const a = 0.31 * j + 0.29
      const x = s * (0.32 + 0.073 * sin(a)),
        z = 0.115 - 0.059 * j
      if (tide)
        prism(
          g,
          j % 2 ? plate : gem,
          x,
          1.61,
          z,
          s * 0.227 * sin(a),
          (0.28 + 0.122 * cos(8 * j)) * (boss ? 1.26 : 0.87),
          -0.125,
          0.078,
        )
      else
        horn(
          g,
          iron,
          0.063,
          (t) => [
            x + s * 0.266 * sin(t * 1.33),
            1.644 + 0.239 * t - 0.1 * t * t + 0.123 * cos(j * 0.8) * t,
            z - 0.089 * t,
          ],
          bronze,
        )
    }
    g.bone = 'spine'
    for (let i = 0; i < 4; i++) {
      const y = 1.28 + 0.087 * i
      g.cord(plate, [
        [0, y, 0.226, 0.01],
        [s * 0.178, y + 0.066, 0.173, 0.033],
        [s * 0.237, y + 0.112, 0.063, 0.017],
      ])
      g.cord(i % 2 ? gem : core, [
        [0, y, 0.237, 0.005],
        [s * 0.178, y + 0.065, 0.208, 0.009],
        [s * 0.237, y + 0.115, 0.084, 0.002],
      ])
    }
    if (boss) {
      // Narrow castings guard the shins, repeating the shape of the crown.
      g.bone = 'knee' + s
      const x = 0.151 * s
      g.oval(plate, x, 0.444, 0.131, 0.122, 0.168, 0.072, 14, 7)
      for (let j = 0; j < 3; j++) {
        const d = (j - 1) * 0.056
        g.cord(j === 1 ? gem : trim, [
          [x, 0.199, 0.116, 0.001],
          [x + d * 0.5, 0.34, 0.199, 0.012],
          [x + d, 0.497, 0.2, 0.019],
          [x + d * 1.61, 0.632, 0.149, 0.001],
        ])
      }
      g.bone = 'foot' + s
      for (let j = -1; j <= 1; j++) {
        const d = 0.057 * j
        g.cord(trim, [
          [x + d, 0.118, 0.217, 0.024],
          [x + d, 0.116, 0.26, 0.031],
          [x + d * 1.41, 0.054, 0.336, 0.001],
        ])
      }
    }
    if (!boss) {
      g.bone = 'head'
      if (tide) prism(g, gem, 0.123 * s, 2.026, 0.072, 0.118 * s, 0.318, -0.221, 0.056)
      else
        horn(
          g,
          bronze,
          0.067,
          (t) => [s * (0.162 + 0.127 * sin(3 * t)), 2.013 + 0.179 * t, 0.042 - 0.199 * t],
          iron,
        )
    }
  }
}
