import { submersion } from '../motion/river-motion.js'
import { MathUtils } from 'three'
import { tuft, hornCurve, throat } from './beast-anatomy.js'
import { quadruped } from './quadruped.js'

const { PI, sin, cos, abs } = Math
const { damp, smoothstep } = MathUtils
const tau = 2 * PI
const sides = [-1, 1]
const ice = [0x92e4ff, 0.19, 1.71]
const starlight = [0xf08f2d, 0.1, 0.87]
const horn = [0xd6c3a5, 0.08, -4]
const enamel = [0xe1c999, 0.08, -5]
const lid = [0x1d1b20, 0.08, -5]
const char = [0x413b3d, 0.09, -4]
const skin = [0x283b49, 0.06, -11]
const belly = [0x95897b, 0.06, -11]
const mouth = [0x351420, 0.06, -5]
const nose = [0x110e13, 0.06, -1]
const resin = [0x315e77, 0.48]
const mane = [0x445464, 0x324855, 0x647788, 0x91a3ae, 0x536879, 0x465662, 0x293a47]
const trace = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))

// The three orbits sweep around the cranium. Each cornea, limbal ring
// and pair of lids shares a local frame angled towards the temple.
function eye(g, s, index) {
  const x = 0.127 + 0.052 * index
  const y = 1.313 + 0.015 * index
  const z = 1.076 - 0.056 * index
  const size = 1 - index * 0.22
  const a = 0.51 + index * 0.256
  const at = (u, v, w) => [
    s * (x + size * (u * cos(a) + w * sin(a))),
    y + size * (v + u * 0.37),
    z + size * (w * cos(a) - u * sin(a)),
  ]
  const socket = (t) => 0.026 * cos(t) * (1 - 0.34 * abs(sin(t)))
  g.grid(
    [0x09090c, 0.09, -6],
    18,
    5,
    (u, t) => [...at(0.056 * t * sin(u * tau), socket(u * tau) * t, 0.031 - 0.027 * t * t), 1],
    true,
  )
  g.grid(
    index ? [0x78d0e7, 0.08, 0.9] : starlight,
    20,
    4,
    (u, t) => [
      ...at((0.005 + 0.016 * t) * sin(tau * u), (0.014 + 0.007 * t) * cos(tau * u), 0.036 - 0.009 * t * t),
      (0.12 + 0.98 * sin(PI * (0.15 + 0.85 * t))) * (1 - 0.44 * cos(tau * u) + 0.22 * sin(9 * tau * u)),
    ],
    true,
  )
  // Narrow irides leave a dark, vertical pupil visible through the centre.
  for (const k of sides) {
    g.cord(
      lid,
      trace(9, (t) => {
        const q = t * PI
        return [...at(-0.054 * cos(q), k * socket(q - PI / 2), 0.009), size * (0.002 + 0.006 * sin(q))]
      }),
      0.003,
      5,
    )
    g.cord(
      skin,
      trace(7, (t) => {
        const q = t * PI
        return [
          ...at(-0.067 * cos(q), k * (0.019 + 0.024 * sin(q)), -0.003),
          size * (0.014 + 0.016 * sin(q)),
          k > 0 ? 1.04 : 0.62,
        ]
      }),
      0.013,
      6,
    )
  }
  g.oval([0xd4eafa, 0.1, 1.43], ...at(-0.008, 0.01, 0.036), 0.0045 * size, 0.0045 * size, 0.0045 * size, 6, 3)
}

function* skull(g) {
  g.bone = 'head'
  // Overhanging wolf brow with three staggered pairs of hunting eyes.
  g.oval(skin, 0, 1.241, 0.852, 0.252, 0.248, 0.273, 28, 21)
  g.oval(nose, 0, 1.183, 1.115, 0.151, 0.078, 0.195, 16, 9)
  g.oval(skin, 0, 1.239, 1.139, 0.158, 0.108, 0.216, 21, 12)
  g.oval([0x312c31, 0.06, -1], 0, 1.263, 1.324, 0.114, 0.069, 0.061, 24, 13)
  for (const s of sides) {
    yield
    g.oval([0x060609], 0.061 * s, 1.259, 1.373, 0.033, 0.021, 0.014, 14, 8, s * 0.51)
    g.cord(
      lid,
      trace(10, (t) => [
        s * (0.026 + 0.071 * t),
        1.245 + 0.036 * t + 0.021 * sin(PI * t),
        1.383 - 0.024 * t * t,
        0.003 + 0.003 * sin(PI * t),
      ]),
      0.005,
      6,
    )
    for (let i = 0; i < 17; i++) {
      const y = 1.181 + 0.045 * sin(i * 59)
      const z = 1.255 + 0.043 * cos(i * 83)
      const x =
        0.095 + 0.099 * Math.sqrt(Math.max(0, 1 - ((y - 1.199) / 0.077) ** 2 - ((z - 1.211) / 0.113) ** 2))
      g.oval(nose, s * x, y, z, 0.004, 0.003, 0.004, 5, 3)
    }
    g.oval([0x738091, 0.06, -11], 0.095 * s, 1.199, 1.211, 0.098, 0.077, 0.113, 18, 10, s * 0.33)
    g.cord(
      lid,
      [
        [0, 1.209, 1.343, 0.004],
        [s * 0.061, 1.161, 1.309, 0.009],
        [s * 0.152, 1.153, 1.26, 0.014],
        [s * 0.184, 1.166, 1.201, 0.012],
        [s * 0.158, 1.151, 1.106, 0.007],
      ],
      0.006,
      7,
    )
    g.cord(
      skin,
      hornCurve([
        [0.049 * s, 1.342, 1.105, 0.031],
        [0.123 * s, 1.374, 1.034, 0.058],
        [0.21 * s, 1.405, 0.914, 0.069],
        [0.258 * s, 1.441, 0.809, 0.041],
        [0.294 * s, 1.51, 0.744, 0.002],
      ]),
      0.04,
      10,
    )
    yield
    for (let i = 0; i < 3; i++) eye(g, s, i)
    for (let i = 0; i < 26; i++) {
      const t = i / 26
      tuft(
        g,
        mane[i % 7],
        [s * (0.062 + 0.148 * t), 1.347 + 0.082 * t, 1.092 - 0.154 * t + 0.009 * cos(54 * i)],
        [s * (0.08 + 0.036 * cos(i)), 0.026 + 0.019 * sin(41 * i), -0.119],
        [s * 0.014, 0.008 * sin(i * 10), 0.013],
        0.017,
      )
    }
    // A broad osseous crown, swept behind the ears. Hooked end tines
    // catch highlights even when the head is seen in silhouette.
    g.cord(
      char,
      hornCurve([
        [0.126 * s, 1.398, 0.849, 0.092],
        [0.229 * s, 1.556, 0.713, 0.079],
        [0.358 * s, 1.588, 0.584, 0.069],
        [0.569 * s, 1.614, 0.514, 0.048],
        [0.679 * s, 1.751, 0.482, 0.033],
        [0.644 * s, 1.951, 0.502, 0.001],
      ]),
      0.009,
      12,
    )
    yield
    for (let i = 0; i < 4; i++) {
      const x = 0.25 + i * 0.098,
        z = 0.684 - i * 0.054,
        y = 1.54 + i * 0.023
      g.cord(
        horn,
        hornCurve([
          [x * s, y, z, 0.043],
          [(x + 0.044) * s, y + 0.087, z - 0.058, 0.034],
          [(x + 0.069) * s, y + 0.181 - 0.021 * i, z + 0.019, 0.023],
          [(x + 0.042) * s, y + 0.324 - 0.045 * i, z + 0.183, 0.001],
        ]),
        0.02,
        8,
      )
      for (let j = 0; j < 3; j++)
        g.oval(
          i === j ? ice : char,
          s * (x + 0.021 + j * 0.006),
          y + 0.041 + j * 0.016,
          z - 0.033,
          0.047 - j * 0.003,
          0.012,
          0.046 - j * 0.003,
          10,
          4,
          s * -0.34,
        )
    }
    // Short, wind-combed guard hairs soften the edge of the muzzle.
    for (let j = 0; j < 12; j++) {
      const u = j / 11
      const x = s * (0.117 + 0.046 * u)
      const z = 1.268 - 0.163 * u
      g.cord(
        [j % 2 ? 0xa38d70 : 0x706369, 0.03, -12],
        [
          [x, 1.216, z, 0.0037],
          [x + s * 0.017, 1.212 - 0.014 * sin(j), z + 0.018, 0.0031],
          [x + s * 0.033, 1.188 - 0.024 * sin(j), z + 0.009, 0.0002],
        ],
        0.0025,
        3,
      )
    }
    // Heavy canine sabres, pack teeth, and whisker follicles.
    g.cord(
      enamel,
      hornCurve([
        [s * 0.127, 1.184, 1.238, 0.038],
        [s * 0.14, 1.095, 1.26, 0.03],
        [s * 0.136, 1.005, 1.236, 0.02],
        [s * 0.107, 0.945, 1.191, 0.001],
      ]),
      0.01,
      10,
    )
    for (let i = 0; i < 8; i++) {
      const z = 1.054 + 0.033 * i
      const x = s * (0.135 - 0.002 * i)
      g.cord(
        enamel,
        [
          [x, 1.16, z, 0.019],
          [x, 1.136, z, 0.016],
          [x, 1.073 + 0.01 * (i % 3), z - 0.011, 0.001],
        ],
        0.02,
        6,
      )
      const phase = (tau * i) / 8
      g.cord(
        belly,
        trace(7, (t) => [
          s * (0.164 + 0.164 * t),
          1.187 + 0.024 * sin(phase) + 0.013 * t - 0.085 * t * t,
          1.241 + 0.05 * cos(phase) - 0.235 * t * t,
          0.0016 - 0.0015 * t,
        ]),
        0.001,
        4,
      )
    }
    // A folded triangular ear with a warm, hollow concha.
    g.grid(
      skin,
      12,
      9,
      (u, t) => {
        const r = 0.102 * (1.01 - t) ** 0.71
        return [
          s * (0.187 + t * 0.172 + sin(tau * u) * r),
          1.375 + 0.256 * t,
          0.831 - 0.129 * t + cos(tau * u) * r * 0.62,
          1.28 - 0.8 * t,
        ]
      },
      true,
    )
    g.grid([0x775c58, 0.06, -1], 6, 6, (u, t) => {
      const r = 0.064 * (1.01 - t) ** 0.74
      return [
        s * (0.219 + t * 0.117 + (u * 2 - 1) * r),
        1.416 + 0.186 * t,
        0.879 - 0.129 * t + 0.011 * sin(PI * u),
        (1.25 - 0.93 * sin(PI * u)) * (0.45 + t),
      ]
    })
    yield
    for (let i = 0; i < 94; i++) {
      const u = (i + 0.5) / 94
      const x = 0.124 + 0.094 * sin(PI * u) + 0.019 * sin(i * 83)
      const reach = 0.84 + 0.26 * cos(i * 12.97)
      tuft(
        g,
        u < 0.16 ? 0xb9a892 : mane[i % mane.length],
        [s * x, 1.084 + 0.284 * u, 1.062 - 0.162 * u + 0.048 * sin(i * 31)],
        [s * (0.129 + 0.055 * cos(i * 13)), (-0.187 + 0.146 * u) * reach, -0.25 * reach],
        [s * 0.017 * cos(PI * u), -0.013 - 0.009 * sin(i * 53), 0.011 * sin(i)],
        0.033,
      )
    }
  }
  g.oval(mouth, 0, 1.162, 1.185, 0.135, 0.028, 0.147, 18, 8)
  throat(g, 0.131)
  g.bone = 'jaw'
  g.oval(skin, 0, 1.059, 1.101, 0.132, 0.069, 0.205, 18, 8)
  g.oval(mouth, 0, 1.12, 1.106, 0.108, 0.024, 0.191, 18, 8)
  g.grid([0x7d3445, 0.07, -5], 12, 9, (u, t) => {
    const k = 2 * u - 1
    const h = sin(PI * t)
    return [
      0.087 * k * (0.62 + 0.38 * h),
      1.136 + h * (0.024 - 0.01 * cos(k * PI * 2)) - 0.023 * k * k,
      1.007 + 0.277 * t - 0.032 * k * k,
      0.47 + 0.69 * t - 0.25 * k * k,
    ]
  })
  for (const s of sides)
    for (let i = 0; i < 6; i++) {
      const z = 1.047 + 0.043 * i,
        x = s * (0.104 - 0.002 * i)
      g.cord(
        enamel,
        [
          [x, 1.098, z, 0.017],
          [x, 1.124, z, 0.011],
          [x, 1.157 + 0.009 * (i % 3), z + 0.009, 0.001],
        ],
        0.012,
        6,
      )
    }
}

function* limbs(g, legs) {
  for (const { upper, lower, foot, fore, side: s } of legs) {
    yield
    const z = fore ? 0.481 : -0.481,
      x = s * 0.175,
      k = fore ? 1 : -1
    const joint = z - 0.173 * k
    g.bone = upper.name
    g.oval(skin, x, 0.93, z, 0.194, 0.341, 0.231, 15, 12)
    g.cord(
      skin,
      [
        [x, 1.04, z, 0.126],
        [x, 0.844, z, 0.183],
        [x, 0.663, z - 0.076 * k, 0.151],
        [x, 0.516, joint, 0.115],
      ],
      0.07,
      12,
    )
    g.oval(belly, x + s * 0.065, 0.723, z - 0.113 * k, 0.092, 0.218, 0.101, 13, 9)
    g.bone = lower.name
    g.oval(skin, x, 0.513, joint, 0.116, 0.133, 0.119, 14, 8)
    g.cord(
      skin,
      [
        [x, 0.533, joint, 0.113],
        [x, 0.374, joint + 0.081 * k, 0.087],
        [x, 0.218, z, 0.073],
        [x, 0.108, z, 0.089],
      ],
      0.05,
      10,
    )
    for (let i = 0; i < 3; i++) {
      const a = i / 3,
        y = 0.449 - 0.216 * a
      g.cord(
        i === 1 ? ice : resin,
        [
          [x + s * 0.065, y, joint + 0.156 * a * k, 0.056],
          [x + s * 0.119, y + 0.056, joint + 0.086 * a * k, 0.038],
          [x + s * 0.15, y + 0.167, joint + 0.086 * a * k - 0.127, 0.001],
        ],
        0.01,
        6,
      )
    }
    g.bone = foot.name
    g.oval(skin, x, 0.113, z + 0.041, 0.132, 0.092, 0.142, 15, 9)
    for (let j = 0; j < 4; j++) {
      const d = j - 1.5,
        tx = x + 0.063 * d,
        tz = z + 0.132 - 0.034 * abs(d)
      g.oval([mane[j], 0.03, -11], tx, 0.064, tz, 0.047, 0.061, 0.084, 9, 6)
      g.cord(
        horn,
        [
          [tx, 0.094, tz + 0.038, 0.021],
          [tx, 0.082, tz + 0.089, 0.027],
          [tx, 0.019, tz + 0.153, 0.001],
        ],
        0.013,
        7,
      )
    }
  }
}

function* build(g, legs) {
  // Pelvis, rib cage, nape and trailing flukes use the same diagonal gait
  // as the desert hounds. The nape blends into the skull above the withers.
  const rings = [
    [-0.876, 0.05, 0.06, 0.881],
    [-0.739, 0.237, 0.217, 0.895],
    [-0.52, 0.312, 0.31, 0.917],
    [-0.27, 0.262, 0.248, 0.919],
    [-0.015, 0.247, 0.305, 0.921],
    [0.22, 0.31, 0.373, 0.962],
    [0.403, 0.362, 0.443, 0.982],
    [0.559, 0.323, 0.398, 1.052],
    [0.695, 0.268, 0.319, 1.113],
    [0.827, 0.214, 0.241, 1.183],
    [0.917, 0.129, 0.15, 1.211],
  ]
  g.grid(
    skin,
    36,
    rings.length - 1,
    (u, v, j, i) => {
      const [z, w, h, y] = rings[i],
        a = tau * u
      const r = 1 + 0.016 * cos(8 * a + v * 12)
      return [
        w * r * sin(a),
        y + h * r * cos(a),
        z,
        0.82 + 0.32 * cos(a),
        [
          'hips',
          'spine',
          smoothstep(z, -0.52, 0.34) - smoothstep(z, 0.58, 0.9) * 0.58,
          'head',
          smoothstep(z, 0.58, 0.9) * 0.58,
        ],
      ]
    },
    true,
  )
  g.bone = 'spine'
  g.oval(belly, 0, 0.977, 0.557, 0.239, 0.417, 0.235, 18, 11)
  g.oval(skin, 0, 1.013, 0.557, 0.372, 0.469, 0.31, 22, 17)
  g.oval(belly, 0, 0.755, 0.57, 0.303, 0.236, 0.241, 19, 14)
  for (const s of sides) {
    yield
    // Each side begins a new shoulder after the previous tail fluke.
    g.bone = 'spine'
    for (let i = 0; i < 325; i++) {
      if (i && i % 64 === 0) yield
      const u = ((i % 41) + 0.5 + 0.47 * cos(i * 71)) / 41
      const a = u * PI
      const z = 0.759 - 0.072 * Math.floor(i / 41) + 0.028 * sin(311 * i)
      const r = 0.391 + 0.033 * cos(i * 67) - 0.061 * smoothstep(z, 0.51, 0.77)
      const l = 0.267 + 0.105 * cos(17 * i)
      const width = 0.031 + 0.011 * sin(59 * i)
      const dye = u + 0.089 * sin(i * 29) > 0.64 ? (i % 2 ? 0xa38d70 : 0xc2b39e) : mane[i % mane.length]
      tuft(
        g,
        dye,
        [s * (r - 0.083) * sin(a), 1.031 + r * cos(a), z],
        [
          s * ((0.148 + 0.037 * sin(i)) * sin(a) + 0.029 * sin(i * 23)),
          0.094 * cos(a) - 0.165 * u - 0.048 * sin(i * 29),
          -l,
        ],
        [s * width * cos(a), -width * sin(a), 0.011 * cos(i * 53)],
        0.038 + 0.016 * sin(i * 83),
      )
    }
    // Pale bib under the jaw. The outer strands overlap the mane at
    // the collar and the foreleg, with shorter down at the chest.
    yield
    for (let i = 0; i < 124; i++) {
      if (i && i % 64 === 0) yield
      const u = ((i % 31) + 0.47 * cos(i * 13)) / 31
      const a = u * 1.42
      const k = Math.floor(i / 31)
      const r = 0.89 + 0.26 * cos(i * 31)
      const width = 0.026 + 0.014 * sin(i * 37)
      const dye = u + 0.119 * sin(i * 97) < 0.61 ? (i % 2 ? 0x97816c : 0x716969) : mane[i % 7]
      tuft(
        g,
        dye,
        [s * 0.332 * sin(a), 1.024 - 0.076 * k + 0.027 * sin(i), 0.56 + 0.296 * cos(a)],
        [s * 0.17 * sin(a), -0.219 * r, 0.041 * cos(a) - 0.154 * u],
        [s * width * cos(a), 0.014 * sin(i * 23), -width * sin(a)],
        0.022,
      )
    }
    yield
    for (let i = 0; i < 7; i++) {
      const k = i / 6,
        r = 0.198 - 0.135 * k,
        y = 1.386 - 0.218 * k,
        z = 0.509 - 0.946 * k
      g.bone = i < 4 ? 'spine' : 'hips'
      g.cord(
        i % 2 ? resin : char,
        [
          [s * 0.102, y - 0.075, z, 0.079],
          [s * 0.144, y + 0.083, z - 0.06, 0.063],
          [s * 0.169, y + r, z - 0.18, 0.023],
          [s * 0.11, y + r + 0.017, z - 0.257, 0.001],
        ],
        0.03,
        8,
      )
      g.oval(ice, s * 0.18, y + 0.061, z - 0.047, 0.013, 0.024, 0.018, 6, 6)
    }
    g.bone = 'brush'
    g.cord(
      resin,
      [
        [0, 0.763, -1.184, 0.079],
        [s * 0.121, 0.675, -1.326, 0.115],
        [s * 0.311, 0.679, -1.408, 0.076],
        [s * 0.497, 0.758, -1.656, 0.002],
      ],
      0.04,
      9,
    )
    for (let j = 0; j < 5; j++)
      g.cord(
        j === 0 ? ice : skin,
        [
          [s * 0.05, 0.741, -1.241, 0.041],
          [s * (0.278 - 0.039 * j), 0.718, -1.404, 0.06],
          [s * (0.489 - 0.098 * j), 0.749 - 0.037 * j, -1.644 + 0.039 * j, 0.003],
        ],
        0.018,
        6,
      )
  }
  g.bone = 'tail'
  g.cord(
    skin,
    [
      [0, 0.934, -0.586, 0.177],
      [0, 0.913, -0.806, 0.167],
      [0, 0.826, -1.014, 0.094],
      [0, 0.738, -1.216, 0.066, 1, 'brush'],
      [0, 0.694, -1.333, 0.062, 1, 'brush'],
    ],
    0.062,
    11,
  )
  yield
  yield* skull(g)
  yield* limbs(g, legs)
}

// Telegraph the dive with a sustained howl. On descent the body vanishes
// through the ice and its luminous reflection rises over the same collider.
// Phase comes from the realm clock so a late join sees the same target.
const echoes = new WeakMap()
function echo(base) {
  if (!echoes.has(base)) {
    const mirror = base.clone()
    mirror.onBeforeCompile = base.onBeforeCompile
    mirror.color.setRGB(0.37, 1.31, 1.85)
    mirror.emissive.g += 0.23
    mirror.emissive.b += 0.51
    echoes.set(base, mirror)
  }
  return echoes.get(base)
}

function motion(b, mesh) {
  let howl = 0,
    under = 0
  return (time, dt, p, fall) => {
    const state = p.north?.meridian
    const phase = state?.phase
    const seconds = state?.remaining
    const free = 1 - fall
    howl = damp(howl, phase === 'wake' ? 1 : 0, 4.7, dt)
    under =
      phase === 'dive' && Number.isFinite(seconds)
        ? submersion(seconds, state.duration)
        : damp(under, phase === 'dive' ? 1 : 0, 5.6, dt)
    // An intake of breath just before each two-second lane pulse gives
    // both the current party and joining clients the same warning.
    const toll = phase === 'dive' && seconds > 0 ? (1 - smoothstep(seconds % 2, 0, 0.54)) * free * under : 0
    const rise = howl * free
    const sink = sin(PI * under) * free
    b.head.rotation.x -= 0.54 * rise - 0.67 * sink + 0.22 * toll
    b.jaw.rotation.x += 0.66 * rise + 0.16 * sink + 0.43 * toll
    b.spine.rotation.x -= 0.17 * rise - 0.42 * sink
    b.tail.rotation.x += 0.77 * sink
    b.brush.rotation.z = 0.42 * sin(4 * time) * free
    mesh.position.y = -1.87 * sink + (0.077 + 0.064 * sin(3.2 * time)) * under * free
    mesh.rotation.z = 0.044 * under * sin(time * 2.7) * free
    mesh.castShadow = under < 0.52
    if (!mesh.castShadow) mesh.material = echo(mesh.material)
  }
}

export function hadrun(Suit, surface) {
  return quadruped(Suit, surface, build, { scale: [1.71, 1.58, 1.67], motion })
}
