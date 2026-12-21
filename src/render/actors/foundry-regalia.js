// The same masks return in Dhoram. Keep fittings on the host's bone so
// opening a jaw or twisting an arm never pulls its hardware off the skin.
const { sin, cos, PI } = Math
const tau = PI * 2
const sides = [-1, 1]
const bronze = [0x9b5934, 0.53]
const gilt = [0xdeb472, 0.55]
const black = [0x27232a, 0.57]
const recess = [0x28171b, 0.06, -1]
const trace = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))

function bezel(g, material, x, y, z, rx, ry, depth, width) {
  g.cord(
    material,
    trace(21, (t) => {
      const a = tau * t
      return [x + rx * sin(a), y + ry * cos(a), z + depth * sin(a) ** 2]
    }),
    width,
    6,
  )
}

// Interlock alternating links around the tangent of a draped chain.
// y has a minimum at the centre, x runs from -span to +span.
function chain(g, span, top, drop, z, bow, links) {
  const ring = (1.33 * span) / links
  for (let i = 0; i < links; i++) {
    const t = (2 * (i + 0.5)) / links - 1
    const scale = ring * Math.sqrt(1 + ((2 * t * drop) / span) ** 2)
    g.cord(
      i % 2 ? bronze : gilt,
      trace(9, (u) => {
        const along = t + (ring * cos(tau * u)) / span
        const w = 0.71 * scale * sin(tau * u)
        return [
          span * along,
          top - drop * (1 - along * along) + (i % 2 ? w : 0.19 * w),
          z + bow * (1 - along * along) + (i % 2 ? 0.14 * w : w),
        ]
      }),
      0.22 * scale,
      5,
    )
  }
}

export function cantorFittings(g) {
  // Support the roots of the broken incisors with dark, scalloped
  // gumlines. Individual gaps expose the unlit interior of the mouth.
  for (const lower of [false, true]) {
    g.bone = lower ? 'jaw' : 'head'
    g.cord(
      recess,
      trace(28, (u) => {
        const t = 2 * u - 1
        return [
          0.106 * t,
          (lower ? 1.866 : 1.947) + 0.006 * t * t,
          (lower ? 0.311 : 0.32) - 0.094 * t * t,
          0.015 + 0.0025 * cos(14 * PI * t),
        ]
      }),
      0.012,
      8,
    )
  }
  g.bone = 'spine'
  for (const s of sides) {
    // Cloak pins support two hanging chains at slightly different slopes.
    g.oval(black, s * 0.244, 1.71, 0.249, 0.055, 0.06, 0.021, 13, 7)
    bezel(g, gilt, s * 0.244, 1.71, 0.264, 0.046, 0.05, 0, 0.0055)
    g.oval([0x6a291c, 0.14], s * 0.244, 1.71, 0.266, 0.031, 0.034, 0.015, 8, 5)
    for (let i = 0; i < 8; i++) {
      const angle = (i * tau) / 8
      g.oval(
        gilt,
        s * 0.244 + 0.038 * sin(angle),
        1.71 + 0.042 * cos(angle),
        0.271,
        0.005,
        0.006,
        0.005,
        6,
        3,
      )
    }
  }
  chain(g, 0.242, 1.691, 0.117, 0.274, 0.068, 25)
  chain(g, 0.244, 1.694, 0.203, 0.27, 0.078, 27)
  // Pendulum suspended between the two chains.
  bezel(g, gilt, 0, 1.531, 0.353, 0.028, 0.052, 0.003, 0.006)
  g.oval([0x56b3da, 0.08, 1.35], 0, 1.533, 0.355, 0.011, 0.029, 0.012, 6, 4)
}

function faceplate(g, s, trim) {
  g.bone = 'head'
  // Nested curved plates spring from the central fire opal. The lower
  // rim casts a narrow shadow over a recessed vertical pupil.
  for (let i = 0; i < 3; i++) {
    const band = (t, v) => {
      const k = i + v
      return [
        s * (0.026 + 0.154 * t - 0.012 * k * t),
        2.015 + 0.043 * k + 0.07 * sin(2.07 * t) - 0.045 * k * t * t,
        0.233 - 0.021 * k - 0.129 * t * t + 0.016 * sin(v * PI),
        0.61 + 0.35 * sin(v * PI),
      ]
    }
    g.grid(i === 1 ? bronze : black, 15, 5, band)
    g.cord(
      i === 1 ? gilt : trim,
      trace(14, (t) => band(t, 0.08).slice(0, 3)),
      0.0043,
      6,
    )
    for (const t of [0.22, 0.51, 0.86]) {
      const [x, y, z] = band(t, 0.39)
      g.oval(gilt, x, y, z, 0.005, 0.006, 0.006, 6, 4)
    }
  }
  g.oval(black, s * 0.074, 1.983, 0.225, 0.005, 0.011, 0.002, 8, 5, s * 0.16)
  g.oval([0xffdb9e, 0.08, 1.84], s * 0.078, 1.987, 0.226, 0.003, 0.004, 0.002, 6, 4)
  g.cord(
    black,
    [
      [s * 0.021, 1.946, 0.237, 0.005],
      [s * 0.077, 1.96, 0.228, 0.009],
      [s * 0.129, 1.982, 0.199, 0.015],
      [s * 0.161, 2.053, 0.168, 0.006],
    ],
    0.01,
    8,
  )
  g.cord(
    gilt,
    [
      [s * 0.021, 1.957, 0.238, 0.003],
      [s * 0.089, 1.995, 0.231, 0.006],
      [s * 0.153, 2.033, 0.183, 0.002],
    ],
    0.005,
    6,
  )
  // Draw three progressively smaller cheek vents over a dark backing.
  g.oval(black, s * 0.122, 1.924, 0.164, 0.059, 0.084, 0.035, 14, 8, -s * 0.43)
  for (let i = 0; i < 3; i++) {
    const x = 0.091 + 0.026 * i
    g.cord(
      i === 1 ? trim : bronze,
      [
        [s * x, 1.963, 0.218 - 0.011 * i, 0.011],
        [s * (x + 0.005), 1.925, 0.22 - 0.012 * i, 0.015],
        [s * (x - 0.013), 1.902, 0.223 - 0.013 * i, 0.012],
        [s * (x - 0.023), 1.865 - 0.022 * i, 0.246 - 0.013 * i, 0.001],
      ],
      0.01,
      7,
    )
  }
  g.bone = 'jaw'
  g.cord(
    black,
    [
      [s * 0.132, 1.943, 0.135, 0.021],
      [s * 0.133, 1.853, 0.164, 0.033],
      [s * 0.086, 1.806, 0.224, 0.042],
      [s * 0.031, 1.788, 0.265, 0.022],
    ],
    0.03,
    9,
  )
  bezel(g, trim, s * 0.123, 1.861, 0.188, 0.021, 0.021, 0, 0.005)
  g.oval(gilt, s * 0.123, 1.861, 0.19, 0.012, 0.012, 0.009, 9, 5)
  g.cord(
    gilt,
    [
      [s * 0.122, 1.846, 0.19, 0.007],
      [s * 0.081, 1.8, 0.268, 0.011],
      [0, 1.77, 0.298, 0.004],
    ],
    0.008,
    7,
  )
}

export function inaraFittings(g, { trim }) {
  for (const s of sides) faceplate(g, s, trim)
  g.bone = 'spine'
  // Bevelled, riveted furnace door enclosing the bright sternum. Grille
  // follows the same ellipsoid as the core even as the torso pitches.
  for (const [rx, ry, z, width, mat] of [
    [0.119, 0.196, 0.294, 0.009, black],
    [0.099, 0.17, 0.312, 0.014, bronze],
    [0.086, 0.155, 0.325, 0.005, gilt],
    [0.063, 0.139, 0.341, 0.008, black],
  ])
    bezel(g, mat, 0, 1.485, z, rx, ry, 0.014, width)
  for (let i = 0; i < 18; i++) {
    const a = (tau * i) / 18
    g.oval(
      i % 3 ? trim : gilt,
      0.099 * sin(a),
      1.485 + 0.17 * cos(a),
      0.327 + 0.014 * sin(a) ** 2,
      0.007,
      0.008,
      0.007,
      7,
      5,
    )
  }
  for (let i = -3; i <= 3; i++) {
    const y = 0.035 * i
    const arc = Math.sqrt(1 - (y / 0.14) ** 2)
    g.cord(
      i === 0 ? bronze : black,
      trace(12, (t) => {
        const a = PI * (t - 0.5)
        return [
          0.065 * sin(a) * arc,
          1.485 + y + 0.009 * cos(a),
          0.345 + 0.037 * cos(a) * arc,
          0.005 + 0.004 * (1 - Math.abs(i) / 3),
        ]
      }),
      0.006,
      6,
    )
  }
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      // Pins articulate the outer rib plates at the armholes.
      const u = 0.74 - 0.031 * i
      const x = s * (0.014 + 0.281 * u)
      const y = 1.272 + 0.058 * i + 0.12 * u + 0.021 * sin(u * PI)
      const z = 0.224 - 0.115 * u * u + 0.007 * i + 0.049 * sin(u * PI)
      g.oval(black, x, y, z, 0.024, 0.021, 0.016, 10, 5)
      g.oval(gilt, x, y, z + 0.012, 0.011, 0.012, 0.012, 7, 5)
    }
  }
}
