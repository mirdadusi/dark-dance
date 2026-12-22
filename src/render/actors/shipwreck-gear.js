// Costumes tied to Eirn's shore. All corrosion and mineral deposits are
// baked onto the shared body or weapon once, never updated per player.
const { PI, sin, cos, max, min } = Math
const tau = 2 * PI
const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i))
const teal = [0x3f776f, 0.48],
  pewter = [0x97bac1, 0.45],
  bronze = [0xc68a54, 0.51]
const horn = [0xbba888, 0.03, -4]
const salt = [0x7eddff, 0.17, -9]
const rope = [0x846947, 0.035, -1]

// A double strand of verdigris, pearl settings and four blue prisms.
// Every staff has the same shaft and collar under the unique finial.
export function saltBlessing(g) {
  g.bone = 'hand1'
  const x = 0.346,
    z = 0.1
  for (const a of [0, PI]) {
    g.cord(
      teal,
      line(17, (t) => [
        x + 0.052 * cos(a + t * tau * 2),
        1.582 + t * 0.192,
        z + 0.052 * sin(a + t * tau * 2),
      ]),
      0.012,
      5,
    )
  }
  g.shell(
    pewter,
    x,
    z,
    [
      [1.709, 0.051],
      [1.742, 0.098],
      [1.759, 0.089],
      [1.81, 0.1],
    ],
    12,
  )
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4,
      c = cos(a),
      s = sin(a)
    g.oval(salt, x + c * 0.097, 1.752, z + s * 0.097, 0.022, 0.021, 0.022, 6, 3)
    if (i % 2) continue
    for (const [mat, w] of [
      [pewter, 1],
      [salt, 0.76],
    ]) {
      const r = 0.057 * (1 - w)
      g.cord(
        mat,
        [
          [x + c * (0.073 + r), 1.733, z + s * (0.073 + r), 0.014 * w],
          [x + c * (0.131 + 2 * r), 1.812, z + s * (0.131 + 2 * r), 0.037 * w],
          [x + c * (0.172 + r), 1.93, z + s * (0.172 + r), 0.001],
        ],
        0.01,
        5,
      )
    }
  }
}

function anchor(g) {
  g.bone = 'hand-1'
  const x = -0.346
  g.cord(
    bronze,
    [
      [x, 0.777, 0.35],
      [x, 1.145, 0.348],
    ],
    0.024,
  )
  g.cord(
    bronze,
    [
      [x - 0.12, 1.092, 0.35],
      [x + 0.12, 1.092, 0.35],
    ],
    0.018,
  )
  g.cord(
    pewter,
    line(18, (t) => [x + 0.045 * cos(t * tau), 1.184 + 0.045 * sin(t * tau), 0.352]),
    0.015,
  )
  for (const s of [-1, 1]) {
    g.cord(
      bronze,
      line(9, (t) => [x + 0.176 * s * t, 0.777 + 0.142 * t ** 2, 0.345 - 0.018 * t * t, 0.027 - 0.01 * t]),
    )
    g.cord(
      pewter,
      [
        [x + 0.159 * s, 0.865, 0.326, 0.032],
        [x + 0.197 * s, 0.994, 0.323, 0.002],
      ],
      0.028,
      4,
    )
  }
  // Floats and fragments of chain fixed to the rim of the shield.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const y = 1.177 + 0.072 * i
      g.oval(i % 2 ? bronze : teal, x + s * 0.271, y, 0.178, 0.044, 0.044, 0.04, 8, 4)
    }
  }
}

function coral(g, s) {
  g.bone = 'head'
  const stalk = (t) => [
    s * (0.135 + 0.213 * t + 0.069 * sin(t * PI * 1.6)),
    2.094 + 0.48 * t + 0.069 * sin(t * 4.06 + s),
    -0.012 - 0.138 * t + 0.062 * sin(t * 6.28),
    0.049 - 0.046 * t,
    0.4 + t * 0.62,
  ]
  g.cord(teal, line(17, stalk), 0.04, 7)
  for (let j = 0; j < 5; j++) {
    const [x, y, z] = stalk(0.19 + 0.159 * j)
    const m = j % 2 === 1 ? -1 : 1
    const l = 0.162 + 0.056 * sin(37 * j + 8 * s)
    const fork = (t) => [
      x + s * m * l * t,
      y + 0.09 * t + 0.042 * sin(5 * t + j),
      z + 0.032 * t,
      0.022 - 0.019 * t,
    ]
    g.cord(horn, line(7, fork), 0.02, 6)
    const [a, b, c] = fork(0.52)
    g.cord(pewter, [
      [a, b, c, 0.016],
      [a, b + 0.065, c + 0.018, 0.01],
      [a + s * m * 0.035, b + 0.1, c + 0.024, 0.001],
    ])
    g.oval(salt, ...fork(1).slice(0, 3), 0.011, 0.016, 0.009, 6, 3)
  }
}

// The archer still wears a piece of the trawler's net. Its weights tug
// on the lower hem with the same spring as the cloak.
function salvage(g) {
  g.bone = 'spine'
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const offset = (j / 6 - 0.5) * 0.81
      g.cord(
        rope,
        line(9, (t) => [
          (0.38 + 0.44 * t) * (offset + s * (t - 0.5) * 0.49),
          1.706 - 0.933 * t,
          -0.26 - 0.377 * t - 0.137 * sin(PI * t),
          0.0064,
          0.61 + 0.39 * t,
          ['spine', 'mantle', min(1, t * 3)],
        ]),
        0.007,
        4,
      )
    }
  }
  g.cord(
    rope,
    line(16, (t) => [(t - 0.5) * 1.063, 0.774 - 0.038 * sin(t * PI), -0.638, 0.011, 0.77, 'mantle']),
  )
  for (let j = 0; j < 8; j++) {
    g.bone = 'mantle'
    g.oval(
      j % 2 ? horn : teal,
      (j - 3.5) * 0.148,
      0.739 - 0.021 * sin((j * PI) / 7),
      -0.63,
      0.024,
      0.047,
      0.021,
      7,
      5,
    )
  }
}

export function shipwreckGear(g, kind) {
  const { xyz, paint, finish } = g
  for (let i = 0, j = 0; i < g.vertexCount * 3; i += 3, j += 4) {
    const glow = finish[j + 1] > 0
    const wet = max(0, 1.18 - xyz[i + 1]) * 0.6
    const tide =
      0.5 + 0.24 * sin(19 * xyz[i] + 48 * xyz[i + 1]) + 0.26 * cos(77 * xyz[i + 1] - 53 * xyz[i + 2])
    const oxide = finish[j] > 0.3 ? tide * tide : 0
    const crust = max(0, tide + wet * 0.31 - 0.78) ** 2
    if (glow) {
      paint[i] = 0.035
      paint[i + 1] = 0.76
      paint[i + 2] = 0.87
    } else {
      const pale = finish[j + 1] === -4 ? 0.8 : 0.53
      paint[i] *= pale * (1 - wet) * (1 - 0.68 * oxide)
      paint[i + 1] = paint[i + 1] * (1 - wet) + crust * 0.62 + 0.07 * oxide
      paint[i + 2] = paint[i + 2] * (1.31 - wet) + crust * 0.86 + 0.04 * oxide
    }
  }
  if (kind === 'knight') anchor(g)
  if (kind === 'archer') salvage(g)
  for (const s of [-1, 1]) {
    if (kind === 'wraith') coral(g, s)
    // Colonies of chipped barnacles cluster around wet shoulders.
    g.bone = 'arm' + s
    for (let i = 0; i < 11; i++) {
      const x = s * (0.365 + 0.061 * cos(i * 27.3)),
        z = 0.186 + 0.04 * sin(i * 7.3)
      const y = 1.594 + 0.064 * cos(s * 5 + i * 19.71)
      const r = 0.021 + 0.012 * sin(i * 12.98)
      g.cord(
        horn,
        [
          [x, y, z - 0.063, 0.92 * r, 0.24],
          [x, y, z, r, 0.63],
          [x, y + 0.01, z + 0.025, r * 0.76, 1.19],
          [x, y + 0.01, z + 0.028, r * 0.32, 1.07],
        ],
        0.01,
        7,
      )
      g.oval(teal, x, y + 0.009, z + 0.024, r * 0.48, r * 0.48, 0.004, 6, 3)
    }
  }
}
