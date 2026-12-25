import { MathUtils } from 'three'
import { tuft, hornCurve, throat } from './beast-anatomy.js'
import { quadruped } from './quadruped.js'
const { PI, sin, cos, min } = Math
const tau = PI * 2
const basalt = [0x142229, 0.49],
  teal = [0x539d99, 0.57],
  mirror = [0xadcfcf, 0.54]
const braze = [0xb57744, 0.46],
  teeth = [0xe3caa3, 0.04, -4]
const eye = [0x70ded1, 0.15, 1.14],
  onyx = [0x090609, 0.24]
const mane = [0x291e1a, 0x574338, 0x382620]
const trace = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))
const sides = [-1, 1]

function* body(g, legs) {
  // Ribcage tapers sharply behind the withers, opening into a deep keel.
  const rings = [
    [-0.81, 0.062, 0.105, 0.916],
    [-0.71, 0.211, 0.204, 0.929],
    [-0.53, 0.252, 0.248, 0.91],
    [-0.41, 0.233, 0.237, 0.91],
    [-0.25, 0.193, 0.196, 0.922],
    [-0.09, 0.176, 0.198, 0.934],
    [0.12, 0.212, 0.274, 0.913],
    [0.28, 0.267, 0.324, 0.888],
    [0.42, 0.284, 0.347, 0.89],
    [0.56, 0.248, 0.321, 0.896],
    [0.67, 0.193, 0.263, 0.93],
    [0.74, 0.111, 0.154, 0.936],
    [0.77, 0.04, 0.055, 0.948],
  ]
  g.grid(
    basalt,
    24,
    rings.length - 1,
    (u, v, j, i) => {
      const [z, w, h, y] = rings[i],
        a = tau * u
      const light = 0.82 + 0.28 * cos(a) + 0.086 * sin(a * 7)
      return [w * sin(a), y + h * cos(a), z, light, ['hips', 'spine', MathUtils.smoothstep(z, -0.43, 0.37)]]
    },
    true,
  )
  g.bone = 'spine'
  // Overlapping blown-glass scales sit on a fluted copper breastplate.
  for (let i = 0; i < 5; i++) {
    const [z, w, h, y] = rings[9 - i]
    const strip = (u, t, d = 0) => {
      const a = u * tau,
        r = 0.022 + d + t * 0.009 - 0.036 * t * t
      return [
        (w + r) * sin(a),
        y + (h + r) * cos(a),
        z - 0.154 * t + 0.067 * cos(a * 2),
        0.64 + 0.36 * cos(a),
      ]
    }
    g.grid(i % 2 ? basalt : teal, 26, 4, (u, v) => strip(u, v), true)
    g.grid(braze, 26, 1, (u, v) => strip(u, 0.39 + 0.106 * v, 0.004), true)
  }
  g.cord(
    basalt,
    [
      [0, 0.96, 0.46, 0.26],
      [0, 1.128, 0.655, 0.253],
      [0, 1.224, 0.8, 0.171, 1, ['spine', 'head', 0.69]],
      [0, 1.271, 0.91, 0.14, 1, 'head'],
    ],
    0.15,
    14,
  )
  for (const s of sides) {
    yield
    for (let i = 0; i < 17; i++) {
      const u = i / 16,
        z = 0.791 - 0.77 * u,
        w = 0.066 + 0.067 * sin(PI * u)
      const y = 1.37 - 0.24 * u + 0.053 * sin(PI * u)
      const length = (0.16 + 0.085 * cos(i * 2.7)) * (1 - 0.5 * u)
      g.cord(
        i % 4 === 0 ? mirror : teal,
        [
          [w * s, y - 0.11, z, 0.091],
          [s * (w + 0.06), y, z - 0.11, 0.068],
          [s * (w + 0.166), y + length, z - 0.29, 0.0008],
        ],
        0.02,
        4,
      )
      for (let j = 0; j < (i % 3 ? 3 : 2); j++) {
        const rise = 0.061 * sin(i * 91 + j * 13)
        tuft(
          g,
          mane[j],
          [s * 0.12, y - 0.301 + j * 0.061, z],
          [s * (0.201 + rise), 0.012 + rise - j * 0.024, -0.309 + 0.063 * cos(61 * i + j)],
          [s * 0.017, 0.034, rise * 0.46],
          0.081,
        )
      }
    }
    g.oval(braze, s * 0.257, 0.95, 0.45, 0.065, 0.187, 0.178, 12, 8)
    g.oval(teal, s * 0.292, 0.96, 0.465, 0.05, 0.144, 0.139, 12, 7)
    g.oval(eye, s * 0.339, 0.96, 0.465, 0.011, 0.078, 0.032, 5, 4)
  }
  g.bone = 'head'
  g.oval(basalt, 0, 1.28, 0.94, 0.201, 0.19, 0.246, 16, 10)
  g.oval(basalt, 0, 1.207, 1.161, 0.126, 0.101, 0.24, 16, 8)
  g.oval([0x302124, 0.038, -1], 0, 1.232, 1.368, 0.087, 0.063, 0.056, 12, 6)
  // Recessed nares follow the sloping tip of the muzzle.
  for (const s of sides) {
    yield
    g.oval([0x050407], s * 0.042, 1.228, 1.414, 0.023, 0.015, 0.007, 8, 4, 0.61 * s)
    g.cord(
      [0x342827, 0.04, -1],
      trace(6, (u) => [
        s * (0.012 + 0.062 * u),
        1.226 + 0.028 * u + 0.011 * sin(PI * u),
        1.424 - 0.017 * u * u,
        0.002 + 0.005 * sin(PI * u),
      ]),
      0.004,
      4,
    )
    for (let i = 0; i < 3; i++) {
      const z = 1.233 + i * 0.037
      g.cord(
        onyx,
        [
          [s * 0.089, 1.185, z, 0.004],
          [s * 0.151, 1.172, z + 0.018, 0.002],
          [s * 0.207, 1.144, z + 0.016, 0.0004],
        ],
        0.002,
        3,
      )
    }
  }
  g.cord(
    teal,
    [
      [0, 1.385, 0.957, 0.098],
      [0, 1.332, 1.134, 0.063],
      [0, 1.274, 1.322, 0.023],
    ],
    0.03,
    5,
  )
  for (const s of sides) {
    yield
    g.cord(
      basalt,
      [
        [s * 0.116, 1.356, 0.896, 0.086],
        [s * 0.173, 1.511, 0.82, 0.078],
        [s * 0.236, 1.689, 0.733, 0.001],
      ],
      0.04,
      6,
    )
    g.cord(
      braze,
      [
        [s * 0.113, 1.411, 0.954, 0.054],
        [s * 0.156, 1.513, 0.883, 0.039],
        [s * 0.221, 1.658, 0.762, 0.001],
      ],
      0.04,
      5,
    )
    g.cord(
      mirror,
      hornCurve([
        [s * 0.128, 1.389, 1.077, 0.076],
        [s * 0.205, 1.51, 0.986, 0.061],
        [s * 0.314, 1.694, 0.801, 0.048],
        [s * 0.327, 1.81, 0.614, 0.001],
      ]),
      0.03,
      9,
    )
    // Seat the hollow glass horns inside flared brass ferrules.
    g.cord(
      braze,
      [
        [s * 0.094, 1.341, 1.137, 0.001],
        [s * 0.107, 1.359, 1.134, 0.038],
        [s * 0.135, 1.393, 1.079, 0.086],
        [s * 0.143, 1.423, 1.062, 0.078],
      ],
      0.032,
      12,
    )
    g.oval(onyx, s * 0.126, 1.303, 1.085, 0.073, 0.064, 0.05, 12, 6)
    g.oval(eye, s * 0.139, 1.301, 1.125, 0.039, 0.018, 0.024, 11, 6, s * 0.41)
    g.oval(onyx, s * 0.147, 1.302, 1.147, 0.005, 0.016, 0.007, 8, 4)
    for (const k of sides)
      g.cord(
        braze,
        trace(7, (t) => [
          s * (0.085 + 0.114 * t),
          1.281 + 0.052 * t + k * (0.013 + 0.023 * sin(PI * t)),
          1.132 - 0.051 * t * t,
          0.004 + 0.004 * sin(PI * t),
        ]),
        0.006,
        5,
      )
    g.cord(braze, [
      [s * 0.055, 1.294, 1.172, 0.023],
      [s * 0.145, 1.369, 1.12, 0.042],
      [s * 0.24, 1.432, 0.908, 0.003],
    ])
    g.cord(
      teal,
      [
        [s * 0.097, 1.246, 1.117, 0.04],
        [s * 0.187, 1.228, 1.014, 0.077],
        [s * 0.239, 1.314, 0.7, 0.002],
      ],
      0.08,
      4,
    )
    for (let i = 0; i < 6; i++) {
      const z = 1.104 + i * 0.045
      const x = s * (0.101 - 0.0019 * i * i)
      g.cord(
        teeth,
        [
          [x * 0.88, 1.168, z, 0.018],
          [x + 0.006 * s, 1.133, z, 0.015],
          [x, 1.092 - (i === 4 ? 0.051 : 0), z - 0.013, 0.001],
        ],
        0.02,
        5,
      )
    }
  }
  g.oval([0x211c23, 0.04, -1], 0, 1.153, 1.187, 0.126, 0.045, 0.191, 12, 6)
  throat(g, 0.112)
  g.bone = 'jaw'
  g.oval(basalt, 0, 1.074, 1.112, 0.116, 0.061, 0.24, 14, 7)
  g.oval([0x4b1420], 0, 1.117, 1.108, 0.083, 0.023, 0.207)
  for (const s of sides)
    for (let i = 0; i < 5; i++) {
      const x = s * (0.092 - i * i * 0.0024),
        z = 1.131 + i * 0.042
      g.cord(
        teeth,
        [
          [x * 0.96, 1.081, z, 0.015],
          [x, 1.122, z, 0.012],
          [x, 1.14 + (i === 4 ? 0.029 : 0), z - 0.009, 0.001],
        ],
        0.02,
        5,
      )
    }
  for (const { upper, lower, foot, fore, side: s } of legs) {
    yield
    const sign = fore ? 1 : -1
    const x = s * 0.175
    const z = sign * 0.481
    const elbow = z - 0.173 * sign
    g.bone = upper.name
    g.cord(
      basalt,
      [
        [x, 1.01, z, 0.143],
        [x, 0.863, z, 0.169],
        [x, 0.75, z - 0.065 * sign, 0.14],
        [x, 0.505, elbow, 0.092],
      ],
      0.03,
      10,
    )
    g.cord(
      teal,
      [
        [x, 0.791, z - 0.037 * sign, 0.156],
        [x, 0.732, z - 0.065 * sign, 0.152],
        [x, 0.55, elbow, 0.107],
      ],
      0.04,
      9,
    )
    g.bone = lower.name
    g.oval(braze, x, 0.504, elbow, 0.11, 0.099, 0.098)
    g.cord(
      basalt,
      [
        [x, 0.541, elbow, 0.077],
        [x, 0.26, z, 0.062],
        [x, 0.109, z, 0.048],
      ],
      0.03,
      8,
    )
    g.cord(
      mirror,
      [
        [x, 0.461, elbow, 0.085],
        [x, 0.397, elbow * 0.87 + z * 0.13, 0.097],
        [x, 0.197, z, 0.058],
      ],
      0.04,
      7,
    )
    g.oval(braze, x, 0.175, z, 0.063, 0.036, 0.068, 8, 4)
    g.bone = foot.name
    g.oval(basalt, x, 0.092, z + 0.033, 0.106, 0.08, 0.113)
    for (let j = -1; j < 2; j++) {
      g.oval(teal, x + j * 0.058, 0.061, z + 0.11, 0.038, 0.049, 0.058, 7, 4)
      g.cord(
        teeth,
        [
          [x + j * 0.058, 0.072, z + 0.133, 0.02],
          [x + j * 0.059, 0.044, z + 0.181, 0.02],
          [x + j * 0.063, 0.017, z + 0.195, 0.001],
        ],
        0.01,
        5,
      )
    }
  }
  for (let i = 0; i < 10; i++) {
    g.bone = i < 5 ? 'tail' : 'brush'
    const z = -0.666 - 0.084 * i,
      y = 0.985 - 0.049 * i
    g.cord(
      i % 3 === 0 ? braze : basalt,
      [
        [0, y, z, 0.071],
        [0, y - 0.039, z - 0.063, 0.083],
        [0, y - 0.069, z - 0.112, 0.05],
      ],
      0.052,
      7,
    )
    g.cord(
      teal,
      [
        [0, y + 0.024, z, 0.058],
        [0, y + 0.022, z - 0.105, 0.064],
        [0, y + 0.046, z - 0.215, 0.001],
      ],
      0.04,
      4,
    )
  }
}

export function mirrorHound(Suit, surface) {
  return quadruped(Suit, surface, body)
}
