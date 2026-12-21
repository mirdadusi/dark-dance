import { MathUtils } from 'three'
import { quadruped } from './quadruped.js'

const { PI, sin, cos, abs } = Math
const { damp, smoothstep } = MathUtils
const tau = 2 * PI
const sides = [-1, 1]
const ice = [0x92e4ff, 0.19, 1.71]
const starlight = [0xffc16a, 0.17, 3.8]
const horn = [0xe9dbbc, 0.08, -4]
const char = [0x413b3d, 0.09, -4]
const skin = [0x283b49, 0.06, -10]
const belly = [0x95897b, 0.06, -10]
const mouth = [0x351420, 0.06, -5]
const nose = [0x110e13, 0.06, -1]
const resin = [0x315e77, 0.48]
const mane = [0x384653, 0x293644, 0x526777, 0x9caeac, 0x394b59]
const trace = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))

function skull(g) {
  g.bone = 'head'
  // Overhanging wolf brow with three staggered pairs of hunting eyes.
  g.oval(skin, 0, 1.241, 0.852, 0.252, 0.248, 0.273, 28, 21)
  g.oval(nose, 0, 1.183, 1.115, 0.151, 0.078, 0.195, 16, 9)
  g.oval(skin, 0, 1.239, 1.139, 0.158, 0.108, 0.216, 21, 12)
  g.oval(nose, 0, 1.263, 1.324, 0.114, 0.069, 0.061, 16, 8)
  for (const s of sides) {
    g.oval([0x060609], 0.052 * s, 1.262, 1.373, 0.036, 0.022, 0.012, 10, 5, s * 0.51)
    g.oval([0x495462, 0.06, -1], 0.106 * s, 1.199, 1.211, 0.09, 0.08, 0.105, 16, 9, s * 0.33)
    g.cord(
      resin,
      [
        [0.079 * s, 1.358, 1.079, 0.062],
        [0.151 * s, 1.405, 1.021, 0.067],
        [0.23 * s, 1.396, 0.941, 0.086],
        [0.312 * s, 1.516, 0.78, 0.006],
      ],
      0.04,
      9,
    )
    for (let i = 0; i < 3; i++) {
      const x = s * (0.129 + 0.051 * i),
        y = 1.309 + 0.019 * i,
        z = 1.063 - 0.057 * i
      const r = 1 - 0.19 * i
      g.oval(nose, x, y, z, 0.067 * r, 0.044 * r, 0.031 * r, 12, 8, 0.35 * s)
      g.oval(i ? ice : starlight, x, y, z + 0.025, 0.051 * r, 0.031 * r, 0.026 * r, 14, 9, 0.35 * s)
      g.oval(nose, x, y, z + 0.051 * r, 0.008 * r, 0.022 * r, 0.006 * r, 8, 4, 0.09 * s)
    }
    // A broad osseous crown, swept behind the ears. Hooked end tines
    // catch highlights even when the head is seen in silhouette.
    g.cord(
      char,
      [
        [0.126 * s, 1.398, 0.849, 0.092],
        [0.229 * s, 1.556, 0.713, 0.079],
        [0.358 * s, 1.588, 0.584, 0.069],
        [0.569 * s, 1.614, 0.514, 0.048],
        [0.679 * s, 1.751, 0.482, 0.033],
        [0.644 * s, 1.951, 0.502, 0.001],
      ],
      0.009,
      12,
    )
    for (let i = 0; i < 4; i++) {
      const x = 0.25 + i * 0.098,
        z = 0.684 - i * 0.054,
        y = 1.54 + i * 0.023
      g.cord(
        horn,
        [
          [x * s, y, z, 0.043],
          [(x + 0.044) * s, y + 0.087, z - 0.058, 0.034],
          [(x + 0.069) * s, y + 0.181 - 0.021 * i, z + 0.019, 0.023],
          [(x + 0.042) * s, y + 0.324 - 0.045 * i, z + 0.183, 0.001],
        ],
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
    // Heavy canine sabres, pack teeth, and whisker follicles.
    g.cord(
      horn,
      [
        [s * 0.127, 1.184, 1.238, 0.038],
        [s * 0.14, 1.095, 1.26, 0.03],
        [s * 0.136, 1.005, 1.236, 0.02],
        [s * 0.107, 0.945, 1.191, 0.001],
      ],
      0.01,
      10,
    )
    for (let i = 0; i < 8; i++) {
      const z = 1.054 + 0.033 * i
      const x = s * (0.135 - 0.002 * i)
      g.cord(
        horn,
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
          0.0024 - 0.0023 * t,
        ]),
        0.001,
        4,
      )
    }
    g.oval(resin, s * 0.194, 1.371, 0.769, 0.079, 0.166, 0.082, 10, 8, -0.52 * s)
    for (let i = 0; i < 34; i++) {
      const u = i / 34,
        y = 1.108 + 0.25 * u,
        z = 1.011 - 0.112 * u + 0.04 * sin(i * 31)
      g.cord(
        [mane[i % 5], 0.03, -8],
        trace(8, (t) => [
          s * (0.143 + 0.086 * sin(PI * u) + 0.123 * t + 0.039 * sin(i * 4.4)),
          y - 0.168 * t + 0.075 * sin(PI * t),
          z - 0.34 * t,
          0.029 * (1.09 - t),
          0.62 + 0.59 * sin(PI * t),
        ]),
        0.02,
        5,
      )
    }
  }
  g.bone = 'jaw'
  g.oval(skin, 0, 1.059, 1.101, 0.132, 0.069, 0.205, 18, 8)
  g.oval(mouth, 0, 1.12, 1.106, 0.108, 0.024, 0.191, 18, 8)
  for (const s of sides)
    for (let i = 0; i < 6; i++) {
      const z = 1.047 + 0.043 * i,
        x = s * (0.104 - 0.002 * i)
      g.cord(
        horn,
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

function limbs(g, legs) {
  for (const { upper, lower, foot, fore, side: s } of legs) {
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
      g.oval([mane[j], 0.03, -8], tx, 0.064, tz, 0.047, 0.061, 0.084, 9, 6)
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

function build(g, legs) {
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
    for (let i = 0; i < 118; i++) {
      const k = i % 24,
        t = k / 24,
        a = 2.8 * t
      const z = 0.729 - 0.114 * Math.floor(i / 24) + 0.028 * sin(311 * i)
      const h = 0.404 + 0.047 * cos(i * 67)
      const l = 0.256 + 0.126 * cos(17 * i)
      const color = t > 0.69 ? (i % 2 ? 0xa38d70 : 0xc2b39e) : mane[i % 5]
      g.cord(
        [color, 0.03, -8],
        trace(7, (v) => [
          s * (0.288 + 0.121 * v + 0.017 * sin(17 * i)) * sin(a),
          1.061 + h * cos(a) + 0.082 * sin(PI * v) - 0.216 * v * t,
          z - l * v,
          0.004 + 0.051 * (1 - v) ** 0.81,
          0.32 + 0.43 * v + 0.58 * sin(v * PI),
        ]),
        0.04,
        5,
      )
    }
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
  // Tapered tufts rise over the scapulae and blend with the hackles at
  // the nape, then lighten into a salt-streaked collar around the throat.
  g.bone = 'spine'
  for (const s of sides)
    for (let i = 0; i < 88; i++) {
      const u = i / 88,
        root = 0.644 + 0.134 * cos(i * 38),
        rise = 0.127 * sin(i * 72)
      const a = PI * u
      const dye = u > 0.67 ? (i % 2 ? 0xa38d70 : 0xc2b39e) : mane[i % 5]
      g.cord(
        [dye, 0.03, -8],
        trace(6, (t) => [
          s * (0.234 + 0.201 * t + 0.036 * sin(43 * i)) * sin(a),
          1.069 + 0.311 * cos(a) + 0.087 * sin(t * PI) + rise - 0.225 * t,
          root - 0.246 * t + 0.048 * u,
          0.001 + 0.043 * sin(PI * t) ** 0.54,
          0.34 + 0.49 * sin(PI * t) + 0.32 * t,
        ]),
        0.01,
        4,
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
  skull(g)
  limbs(g, legs)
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
        ? 1 - smoothstep(seconds, 9.58, 10)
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
