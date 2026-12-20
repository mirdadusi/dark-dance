// Attached armor, small tools and decomposing fabrics. Coordinates share
// the same bind pose and each piece is batched with the underlying actor.
const { sin, cos, PI } = Math
const TAU = 2 * PI
const leather = [0x4a2d21, 0.034, -1],
  welt = [0x925930, 0.033, -1],
  dark = [0x28252c, 0.47]
const silver = [0xb8c6c7, 0.51],
  bone = [0xc0ad8e, 0.04, -4],
  gold = [0xd5a561, 0.52]
const points = (n, point) => Array.from({ length: n + 1 }, (_, i) => point(i / n))

// Arms and legs get separate flared plates so they can bend freely.
function tassets(g, s, trim, plate, knight) {
  g.bone = 'knee' + s
  for (let i = 0; i < 4; i++) {
    const y = 0.193 + i * 0.054
    const radius = 0.106 + 0.008 * i
    const flap = (u, v) => {
      const a = (u - 0.5) * 2.46
      const r = radius + 0.013 * sin(PI * v)
      return [s * 0.15 + r * sin(a), y + v * 0.071 - 0.061 * cos(a), 0.011 + r * cos(a), 0.58 + 0.57 * v]
    }
    g.grid(i % 2 ? plate : dark, 9, 3, flap)
    g.grid(trim, 9, 1, (u, v) => flap(u, 0.053 + 0.124 * v))
  }
  g.bone = 'foot' + s
  for (let i = 0; i < 3; i++) {
    const z = 0.106 + 0.053 * i
    g.grid(knight ? plate : leather, 10, 3, (u, v) => {
      const a = (u - 0.5) * PI
      return [
        s * 0.15 + 0.103 * sin(a),
        0.042 + (0.137 - 0.009 * i) * cos(a) * (1 - 0.13 * v),
        z + 0.07 * v + 0.019 * cos(a),
        0.97 - 0.32 * v,
      ]
    })
  }
  g.oval(knight ? plate : leather, s * 0.15, 0.078, 0.216, 0.103, 0.08, 0.092, 13, 7)
  g.bone = 'elbow' + s
  for (const back of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const d = (j - 1) * 0.067
      g.cord(
        j === 1 ? trim : dark,
        points(6, (t) => {
          const w = 0.074 + 0.03 * t
          return [
            s * (0.336 + d * (1 - 0.5 * t)),
            1.046 + t * 0.25,
            0.07 - 0.052 * t + back * w * (1 - 0.25 * Math.abs(j - 1)),
            0.005 + sin(t * PI) * 0.008,
            0.62 + t * 0.58,
          ]
        }),
        0.009,
        5,
      )
    }
  }
  g.bone = 'hand' + s
  for (let i = 0; i < 4; i++) {
    // The enamel studs move with the fingers only on the free hand.
    const z = 0.137 - 0.028 * i
    g.oval(trim, s * 0.385, 0.935, z, 0.021, 0.022, 0.014, 7, 3)
    if (s < 0 && !knight) {
      g.bone = 'digits' + s
      g.oval(plate, s * 0.354, 0.896 + i * 0.004, z + 0.008 * (1.5 - i), 0.018, 0.012, 0.018, 6, 3)
      g.bone = 'hand' + s
    }
  }
}

function mantle(g, s, plate, trim, gem) {
  // Overlapping leaf-shaped lames sitting on top of the rolled shoulder.
  g.bone = 'arm' + s
  for (let i = 0; i < 4; i++) {
    const edge = (u, v, d = 0) => {
      const w = (2 * u - 1) * sin(PI * v) ** 0.78
      const a = 0.1 + i * 0.047
      return [
        s * (0.332 + v * (0.135 + 0.017 * i) + 0.047 * sin(PI * v) + 0.015 * w),
        1.619 + 0.051 * i + v * (0.194 - 0.021 * i) - 0.042 * w + 0.024 * sin(v * PI),
        0.183 - a * 0.52 - 0.021 * i - 0.29 * v + 0.047 * w + d,
        0.52 + 0.63 * (1 - Math.abs(w)) + 0.4 * v,
      ]
    }
    g.grid(i % 2 ? plate : dark, 5, 8, (u, v) => edge(u, v))
    for (const offset of [0, 0.9]) g.grid(trim, 1, 8, (u, v) => edge(offset + 0.1 * u, v, 0.002))
    g.grid(i === 2 ? gem : trim, 1, 8, (u, v) => edge(0.446 + 0.108 * u, v, 0.005))
    g.grid(trim, 1, 8, (u, v) => edge(0.411 + 0.178 * u, v, -0.006))
  }
  g.bone = 'spine'
  // Heraldic wings at the gorget.
  for (let j = 0; j < 4; j++) {
    const path = points(8, (t) => [
      s * (0.021 + 0.192 * t),
      1.58 - 0.03 * j + t * (0.066 + 0.026 * j) - 0.049 * sin(t * PI),
      0.245 - 0.108 * t * t - 0.009 * j,
      0.003 + 0.011 * sin(PI * t),
      0.77 + 0.34 * t,
    ])
    g.cord(j % 2 ? trim : plate, path, 0.012, 5)
  }
  g.cord(
    trim,
    points(16, (t) => [s * (0.074 + 0.15 * t), 1.192 - 0.028 * sin(PI * t), 0.177 - 0.119 * t * t, 0.0038]),
    0.004,
    4,
  )
  for (let j = 0; j < 5; j++) {
    const t = (j + 0.45) / 5
    g.oval(trim, s * (0.074 + 0.15 * t), 1.231 - 0.017 * t, 0.177 - 0.119 * t * t, 0.01, 0.01, 0.009, 5, 3)
  }
}

function flasks(g) {
  g.bone = 'hips'
  for (let j = 0; j < 2; j++) {
    const x = -0.195 - 0.076 * j,
      z = 0.159 - 0.049 * j,
      y = 1.036 - 0.04 * j
    // Stoppered phials in two leather loops on the hip.
    const glass = j ? [0x3e84ad, 0.15, 0.4] : [0xad2646, 0.15, 0.41]
    g.shell(
      glass,
      x,
      z,
      [
        [y - 0.057, 0.006],
        [y - 0.047, 0.036],
        [y, 0.042],
        [y + 0.044, 0.034],
        [y + 0.065, 0.018],
        [y + 0.099, 0.021],
      ],
      10,
    )
    g.shell(
      welt,
      x,
      z,
      [
        [y + 0.09, 0.017],
        [y + 0.116, 0.022],
      ],
      7,
    )
    for (const d of [0, 0.08]) {
      const r = d === 0 ? 0.045 : 0.025
      g.shell(
        d === 0 ? leather : gold,
        x,
        z,
        [
          [y + d - 0.011, r],
          [y + d + 0.01, r],
        ],
        10,
      )
    }
    g.cord(leather, [
      [x, y, 0.046, 0.023],
      [x, 1.186, 0.042, 0.024],
      [x, 1.219, z - 0.038, 0.02],
      [x, y + 0.038, z - 0.001, 0.015],
    ])
    g.oval(gold, x, y, z + 0.046, 0.009, 0.009, 0.007, 6, 4)
    g.cord(
      silver,
      [
        [x + 0.022, y + 0.016, z + 0.033, 0.002],
        [x + 0.018, y + 0.041, z + 0.024, 0.004],
        [x + 0.01, y + 0.055, z + 0.02, 0.001],
      ],
      0.002,
      4,
    )
  }
}

// A heavy contralateral strap and its buckles hold the quiver in place.
function baldric(g) {
  g.bone = 'spine'
  function strap(t, w, d = 0) {
    const x = -0.188 + 0.414 * t + 0.056 * w
    return [
      x,
      1.158 + 0.559 * t - 0.032 * w,
      0.13 + 0.115 * sin(PI * t) - 0.023 * t - 0.014 * (2 * w - 1) ** 2 + d,
      0.72 + 0.19 * sin(w * PI),
    ]
  }
  g.grid(leather, 5, 16, (u, v) => strap(v, u))
  for (const w of [0.02, 0.9]) g.grid(welt, 1, 24, (u, v) => strap(v, w + 0.07 * u, 0.003))
  for (const t of [0.44, 0.56])
    g.cord(
      gold,
      points(8, (w) => strap(t, w, 0.011).slice(0, 3)),
      0.008,
    )
  for (let i = 0; i < 7; i++) {
    const [x, y, z] = strap(0.023 + 0.11 * i, 0.52, 0.008)
    g.oval(gold, x, y, z, 0.009, 0.009, 0.01, 6, 3)
  }
  g.bone = 'hand-1'
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const y = 0.976 + side * (0.142 + i * 0.027)
      g.cord(
        i % 4 === 0 ? gold : leather,
        [
          [-0.346, y, 0.114 - 0.246 * (i * 0.027), 0.042],
          [-0.346, y + side * 0.017, 0.11 - 0.246 * (i * 0.027), 0.041],
        ],
        0.036,
        7,
      )
    }
    g.cord(bone, [
      [-0.35, 0.976 + side * 0.4, 0.031, 0.013],
      [-0.43, 0.976 + side * 0.604, -0.09, 0.035],
      [-0.384, 0.976 + side * 0.724, -0.128, 0.014],
      [-0.346, 0.976 + side * 0.749, -0.18, 0.003],
    ])
  }
}

function hawkShield(g, trim, gem) {
  g.bone = 'hand-1'
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      g.grid(j % 2 ? dark : trim, 4, 8, (u, v) => {
        const x = 0.032 + 0.16 * v + 0.012 * j
        return [
          -0.346 + s * x,
          1.21 - 0.071 * j + 0.129 * v + 0.067 * u * sin(PI * v),
          0.297 - 0.487 * x + 0.018 * sin(u * PI),
          0.64 + 0.46 * u,
        ]
      })
    }
    // Deep scar from a chipped corner of the shield.
    for (let j = 0; j < 3; j++)
      g.cord(
        dark,
        [
          [-0.346 + s * 0.248, 1.27 + 0.024 * j, 0.175, 0.001],
          [-0.346 + s * 0.209, 1.224 + 0.018 * j, 0.192, 0.005],
          [-0.346 + s * 0.1, 1.15 + 0.017 * j, 0.246, 0.001],
        ],
        0.005,
        3,
      )
  }
  g.cord(
    trim,
    points(24, (t) => [-0.346 + 0.096 * sin(TAU * t), 0.998 + 0.117 * cos(TAU * t), 0.318]),
    0.009,
  )
  g.bone = 'hand1'
  for (const s of [-1, 1]) {
    g.grid(silver, 2, 12, (u, v) => {
      const w = 0.101 - 0.028 * Math.min(v * 10, 1) - 0.034 * v
      return [
        0.346 + s * w * (0.64 + 0.36 * u),
        1.239 + v * 1.011,
        0.124 - 0.016 * u - 0.012 * v,
        0.4 + 1.12 * u,
      ]
    })
    for (let i = 0; i < 6; i++) {
      const t = 1.38 + i * 0.122
      g.cord(
        gem,
        [
          [0.346, t - 0.039, 0.141 - 0.002 * i, 0.009],
          [0.346 + 0.028 * s, t, 0.136 - 0.002 * i, 0.004],
          [0.346 + 0.035 * s, t + 0.056, 0.125 - 0.002 * i, 0.001],
        ],
        0.005,
        4,
      )
    }
  }
}

function shroud(g, s, gem) {
  g.bone = 'head'
  const tarnish = [0x745a45, 0.44]
  // Fettered antler with small iron loops and a suspended shard.
  g.cord(
    tarnish,
    points(12, (t) => [s * (0.269 + 0.039 * sin(TAU * t)), 2.193 + 0.036 * cos(TAU * t), -0.007, 0.008]),
    0.006,
    5,
  )
  for (let i = 0; i < 7; i++) {
    const y = 2.16 - i * 0.034,
      a = i * 0.067
    g.cord(
      i % 2 ? dark : tarnish,
      points(9, (t) => [
        s * (0.272 + 0.013 * sin(TAU * t) + 0.019 * a),
        y + 0.025 * cos(TAU * t),
        0.003 + 0.011 * (i % 2) * sin(TAU * t),
        0.0042,
      ]),
      0.0042,
      4,
    )
  }
  g.oval(gem, s * 0.283, 1.9, 0.011, 0.019, 0.053, 0.024, 5, 3)
  g.bone = 'hips'
  // Broken cotte slips past the girdle. The strips blow with the mantle.
  for (let j = 0; j < 5; j++) {
    g.grid(j % 2 ? [0x281324] : [0x493448], 4, 12, (u, v) => {
      const w = 2 * u - 1
      const x = 0.094 + 0.05 * j + 0.111 * v + 0.038 * w * (1 - v)
      return [
        s * x,
        1.15 - v * (0.85 - 0.24 * sin(j * 2.7)) - 0.066 * v * w,
        0.19 + 0.053 * sin(PI * v * 2 + j) - 0.03 * j - 0.149 * v * v,
        0.59 + 0.38 * cos(w * 2 + 0.23 * j),
        ['hips', 'tail' + s, v * v * 0.76],
      ]
    })
    const x = s * (0.098 + 0.05 * j)
    g.oval(tarnish, x, 1.149, 0.226 - 0.029 * j, 0.015, 0.024, 0.021, 7, 4)
  }
}

export function fittings(g, kind, trim, plate, gem) {
  const knight = kind === 'knight'
  for (const s of [-1, 1]) {
    if (kind === 'mage' || knight) {
      tassets(g, s, trim, plate, knight)
      if (!knight) mantle(g, s, plate, trim, gem)
    }
    if (kind === 'wraith') shroud(g, s, gem)
  }
  if (knight) hawkShield(g, trim, gem)
  if (kind === 'archer') baldric(g)
  if (kind === 'mage') flasks(g)
}
