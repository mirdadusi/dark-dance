import { MathUtils } from 'three'
import { sculpt } from './features.js'
const { cos, sin, PI, abs, max } = Math
const { damp, clamp, smoothstep } = MathUtils
const tau = 2 * PI
const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i))
const sides = [-1, 1]
const black = [0x101421, 0.52],
  gold = [0xf1c867, 0.54],
  copper = [0xb96e3d, 0.51]
const lace = [0x653425, 0.49],
  jade = [0x1d6260, 0.52],
  mirror = [0xbadad8, 0.56]
const kiln = [0x52eee5, 0.11, 1.96],
  solar = [0xffaa32, 0.15, 2.38],
  pearl = [0xffedc4, 0.08, 1.5]
const garnet = [0x4a0f1a],
  midnight = [0x0d2937],
  kohl = [0x1a1618, 0.03, -8]
const iris = [0xd69539, 0.085, 1.54]

function circle(g, m, x, y, z, r, w, n = 36) {
  g.cord(
    m,
    line(n, (t) => [x + r * sin(t * tau), y + r * cos(t * tau), z]),
    w,
    5,
  )
}

// Carnelian pectoral, concentric beaten rings, enamel in a tapered ray.
function sundial(g, x, y, z, r, fire, back = false) {
  const d = back ? -1 : 1
  g.oval(lace, x, y, z, r, r, 0.016, 24, 6)
  if (back) g.oval(fire, x, y, z - 0.016, r * 0.57, r * 0.57, 0.031, 14, 5)
  else {
    // A convex inset with an offset opaque moon. The seam of light
    // remains visible even edge-on, as the wrist turns the sickle.
    const inset = fire === kiln ? jade : garnet
    const radius = r * 0.46
    g.oval(fire, x, y, z + 0.016, r * 0.615, r * 0.615, 0.027, 24, 7)
    circle(g, copper, x, y, z + 0.034, r * 0.612, 0.006)
    circle(g, gold, x, y, z + 0.041, r * 0.577, 0.002)
    g.oval(black, x + 0.086 * r, y, z + 0.042, radius, radius, 0.016, 24, 6)
    circle(g, gold, x + 0.086 * r, y, z + 0.047, radius, 0.003, 24)
    g.oval(inset, x + 0.086 * r, y, z + 0.054, r * 0.346, r * 0.346, 0.014, 12, 4)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      g.cord(
        i % 2 ? copper : gold,
        [
          [x + r * (0.086 + 0.37 * sin(a)), y + 0.37 * r * cos(a), z + 0.056, 0.001],
          [x + 0.086 * r, y, z + 0.073, i % 2 ? 0.002 : 0.005],
        ],
        0.002,
        4,
      )
    }
    g.oval(fire, x + 0.086 * r, y, z + 0.076, r * 0.094, r * 0.094, 0.007, 8, 4)
  }
  circle(g, gold, x, y, z + 0.021 * d, r * 0.69, 0.006, 24)
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8
    const l = i % 2 ? 1.105 : 1.55
    g.cord(
      i % 2 ? copper : gold,
      [
        [x + r * 0.71 * sin(a), y + r * 0.71 * cos(a), z + 0.025 * d, 0.006],
        [x + r * 0.88 * sin(a), y + r * 0.88 * cos(a), z + 0.031 * d, 0.018],
        [x + r * l * sin(a), y + r * l * cos(a), z + 0.009 * d, 0.001],
      ],
      0.009,
      4,
    )
  }
}

// The reward sits over the original garment. The two sides move with the
// upper arms while the concentric sun stays attached to the cape clasp.
export function sunMantle(g) {
  g.bone = 'spine'
  sundial(g, 0, 1.521, -0.371, 0.108, pearl, true)
  for (const s of sides) {
    const brim = (u, v, d = 0) => {
      const a = PI * v
      const x = 0.129 + 0.31 * u + 0.076 * sin(a)
      const y = 1.647 + 0.144 * sin(a) - 0.085 * u + 0.029 * sin(u * PI)
      return [
        s * x,
        y + d,
        -0.26 + 0.451 * v + 0.088 * u - 0.16 * u * v,
        0.44 + 0.56 * sin(a),
        ['spine', 'arm' + s, smoothstep(u, 0.14, 0.95)],
      ]
    }
    for (let i = 0; i < 4; i++) {
      const flare = (u, v, d = 0) => {
        const p = brim(0.113 + i * 0.224 + 0.295 * u, v, d + 0.023 * i)
        p[1] += 0.034 * sin(PI * u) - 0.062 * u * u
        p[3] *= 0.72 + 0.27 * sin(u * PI)
        return p
      }
      g.grid(i % 2 === 0 ? copper : gold, 6, 16, (u, v) => flare(u, v))
      g.grid(lace, 1, 16, (u, v) => flare(0.78 + 0.14 * u, v, 0.004))
      g.grid(gold, 1, 16, (u, v) => flare(0.88 + 0.04 * u, v, 0.006))
      if (i === 2) g.grid(solar, 1, 16, (u, v) => flare(0.52 + 0.052 * u, v, 0.004))
    }
    g.bone = 'spine'
    const chain = line(17, (t) => [
      s * (0.083 + 0.175 * t),
      1.547 + 0.157 * t * t,
      -0.387 + 0.133 * t,
      0.007,
      0.8 + 0.21 * cos(t * PI * 11),
    ])
    g.cord(gold, chain, 0.008, 5)
  }
}

function diadem(g) {
  const skin = 0xad6950
  g.bone = 'spine'
  g.shell([skin, 0.03, -2], 0, 0, [
    [1.683, 0.115],
    [1.84, 0.086],
    [1.926, 0.094],
  ])
  sculpt(g, {
    mage: 'woman',
    skin,
    hair: 0x261814,
    iris: 0xffda73,
    jaw: 0.92,
    brow: 1.13,
    age: 0.51,
    nose: 1.06,
  })
  g.bone = 'pupils'
  for (const s of sides) g.oval(iris, 0.05 * s, 1.983, 0.158, 0.008, 0.006, 0.003, 8, 4)
  g.bone = 'head'
  g.shell(
    kohl,
    0,
    -0.013,
    [
      [2.037, 0.15, 0.167],
      [2.107, 0.159, 0.178],
      [2.182, 0.126, 0.14],
      [2.21, 0.001, 0.001],
    ],
    22,
  )
  for (const s of sides) {
    for (let i = 0; i < 16; i++) {
      const a = 0.87 + 0.137 * i
      const len = 0.465 + 0.157 * sin(a)
      g.cord(
        kohl,
        line(11, (t) => {
          const w = smoothstep(t, 0, 0.39)
          const r = 0.172 + 0.039 * w
          return [
            s * (r * sin(a + 0.45 * w) + 0.082 * w + 0.013 * sin(9 * t + 2 * i)),
            2.14 - len * t,
            r * cos(a + 0.45 * w) - 0.109 * w,
            0.003 + 0.029 * (1 - t),
            0.71 + 0.28 * cos(i * 2.7),
            ['head', 'mantle', smoothstep(t, 0.71, 1) * 0.52],
          ]
        }),
        0.02,
        6,
      )
    }
    for (let i = 0; i < 3; i++) {
      const z = 0.11 - 0.038 * i
      const x = 0.149 + 0.027 * i
      const y = 1.914 + 0.045 * i
      g.cord(
        gold,
        line(9, (t) => [s * (x + 0.021 * t), 2.066 - t * (2.047 - y), z + 0.007 * cos(6 * t)]),
        0.003,
        4,
      )
      g.oval(gold, s * (x + 0.021), y, z, 0.013, 0.028, 0.011, 5, 4)
      g.oval(solar, s * (x + 0.021), y, z + 0.007, 0.009, 0.014, 0.006, 5, 3)
    }
  }
  g.shell(
    lace,
    0,
    0,
    [
      [2.035, 0.166, 0.187],
      [2.087, 0.173, 0.19],
      [2.134, 0.167, 0.174],
    ],
    24,
  )
  for (let i = 0; i < 18; i++) {
    const a = (tau * i) / 18
    const ray = (t, v, d = 0) => {
      const angle = a + 0.196 * (2 * v - 1) * (1 - t ** 1.65)
      const r = 0.178 + 0.053 * t + 0.03 * sin(t * PI) + 0.008 * sin(v * PI) + d
      const y = 2.051 + t * (i % 2 ? 0.162 : 0.274) + 0.043 * sin(PI * t)
      return [sin(angle) * r, y, cos(angle) * r, 0.47 + 0.41 * t + 0.15 * sin(v * PI)]
    }
    g.grid(i % 2 ? copper : gold, 6, 6, (u, v) => ray(v, u))
    g.grid(i % 2 ? lace : solar, 1, 5, (u, v) => ray(0.075 + 0.825 * v, 0.46 + 0.08 * u, 0.003))
    for (const side of sides) {
      g.grid(i % 2 ? gold : garnet, 2, 8, (u, v) =>
        ray(0.124 + 0.795 * v, 0.5 + side * (0.101 + 0.254 * sin(PI * v) + 0.048 * u), 0.003),
      )
    }
    g.oval(gold, 0.178 * sin(a), 2.049, 0.191 * cos(a), 0.019, 0.021, 0.015, 8, 4)
  }
  for (const side of sides) {
    for (const i of [0, 1, 2]) {
      g.cord(
        i === 1 ? copper : gold,
        line(25, (t) => [
          side * 0.175 * sin(t * 1.61),
          2.026 + i * 0.01 + 0.032 * sin(PI * t),
          0.196 * cos(t * 1.61),
          0.002 + 0.003 * sin(PI * t),
        ]),
        0.004,
        4,
      )
    }
    for (let i = 0; i < 9; i++) {
      const a = 0.19 + i * 0.154
      g.oval(
        pearl,
        side * 0.176 * sin(a),
        2.025 + 0.029 * sin(1.95 * a),
        0.201 * cos(a),
        0.004,
        0.008,
        0.005,
        5,
        3,
      )
    }
  }
  g.oval(gold, 0, 2.038, 0.202, 0.028, 0.046, 0.017, 6, 4)
  g.oval(solar, 0, 2.035, 0.213, 0.019, 0.036, 0.014, 6, 4)
}

// Fit the outer pleats and border to a shared, continuous underskirt.
// Keep the top ring on the cuirass even when the spine twists away
// from the hips. Only the free ends follow the moving legs.
function courtDress(g) {
  function drape(a, t, d = 0) {
    const v = max(0, t)
    const fold = cos(a * 20 + v * 1.63)
    const pleat = 0.019 * v * fold
    const width = 0.225 + 0.348 * t + 0.108 * sin(PI * v) + d + pleat
    const depth = 0.163 + 0.225 * t + 0.203 * sin(PI * v) + d + pleat + 0.041 * smoothstep(v, 0.2, 0.52)
    const pull = 0.75 * v * clamp(4.5 * sin(a), -1, 1)
    return [
      width * sin(a),
      1.275 - 1.024 * t + 0.029 * v * v * fold,
      depth * cos(a) - 0.043 * v,
      0.65 + 0.17 * fold,
      [
        'hips',
        'spine',
        1 - smoothstep(t, 0.02, 0.187),
        'leg' + (pull < 0 ? -1 : 1),
        abs(pull) * smoothstep(t, 0.187, 0.5),
      ],
    ]
  }
  g.grid(garnet, 60, 20, (u, v) => drape(tau * u, 1 - v), true)
  g.grid(copper, 60, 2, (u, v) => drape(tau * u, 0.984 - 0.017 * v, 0.004), true)
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const edge = (u, v, d = 0) => {
        const a = s * (0.012 + 0.555 * j + 0.57 * u + 0.104 * v * v)
        const t = 0.084 + (0.939 - 0.049 * j) * v + 0.024 * sin(PI * u) * v
        const flare = smoothstep(v, 0, 0.137)
        const q = drape(a, t, d + flare * (0.026 + 0.012 * sin(u * 3.1 * PI + v * 2)))
        q[3] = 0.51 + 0.27 * sin(PI * u) + 0.14 * sin(v * 18)
        return q
      }
      g.grid(j % 2 ? lace : garnet, 10, 18, (u, v) => edge(u, v))
      for (const a of [0.07, 0.9]) g.grid(gold, 1, 18, (u, v) => edge(a + 0.036 * u, v, 0.006))
    }
  }

  // A shaped, braided sash overlaps the pleat roots. Its border and
  // clasps use the same bone blends, keeping the seam closed in recoil.
  const belt = (u, v, d = 0) => drape(tau * u, 0.134 - 0.111 * v, 0.009 + 0.006 * sin(v * PI) + d)
  g.grid(lace, 48, 6, (u, v) => belt(u, v), true)
  for (const k of sides) {
    g.grid(gold, 48, 2, (u, v) => belt(u, 0.463 + 0.43 * k + 0.072 * v, 0.003), true)
    g.grid(gold, 144, 1, (u, v) => belt(u, 0.462 + 0.26 * k * cos(tau * 16 * u) + 0.068 * v, 0.004), true)
  }
  for (const [metal, r, d] of [
    [lace, 0.062, 0.014],
    [gold, 0.051, 0.023],
    [garnet, 0.039, 0.037],
    [solar, 0.024, 0.046],
  ]) {
    g.grid(
      metal,
      8,
      4,
      (u, v) => {
        const x = r * sin(tau * u) * v
        const y = r * cos(tau * u) * v
        const pin = belt(0, 0.5 + y * 8, d + 0.013 * (1 - v * v))
        pin[0] = x
        pin[3] = 0.79 + 0.21 * (1 - v)
        return pin
      },
      true,
    )
  }
}

function courtSleeve(g, s) {
  // A quilted sleeve fills the inside of the open pauldron. Wrap
  // the lower edge around the bicep just above the elbow hinge.
  g.bone = 'arm' + s
  const sleeve = (u, v, d = 0) => {
    const a = tau * u
    const gather = sin(v * PI)
    const ridge = cos(a * 12 + v * 1.15)
    const taper = 0.025 * smoothstep(v, 0.43, 0.72)
    const r = 0.096 + 0.041 * v + 0.031 * gather + 0.009 * gather * ridge + d - taper
    return [
      s * 0.319 + r * sin(a),
      1.324 + 0.238 * v + 0.007 * cos(a * 3 + v),
      1.08 * r * cos(a),
      0.72 + 0.22 * ridge,
    ]
  }
  g.grid(garnet, 36, 16, (u, v) => sleeve(u, v), true)
  g.shell(
    lace,
    s * 0.318,
    0,
    [
      [1.491, 0.119, 0.127],
      [1.545, 0.121, 0.135],
      [1.609, 0.127, 0.141],
      [1.685, 0.112, 0.122],
    ],
    24,
  )
  g.grid(copper, 36, 3, (u, v) => sleeve(u, 0.027 + 0.22 * v, 0.004), true)
  for (const h of [0.037, 0.201, 0.488])
    g.grid(gold, 36, 2, (u, v) => sleeve(u, h + 0.042 * v, 0.009 + 0.003 * sin(PI * v)), true)
  for (let i = 0; i < 12; i++) {
    const u = i / 12
    g.oval(gold, ...sleeve(u, 0.141, 0.004).slice(0, 3), 0.01, 0.012, 0.01, 6, 3)
  }
  g.bone = 'elbow' + s
  g.shell(
    lace,
    s * 0.327,
    0,
    [
      [1.235, 0.103, 0.105, 0, 0.016],
      [1.271, 0.111, 0.118, 0, 0.011],
      [1.312, 0.106, 0.112],
      [1.358, 0.094],
    ],
    24,
  )
  for (const y of [1.247, 1.302])
    g.shell(
      gold,
      s * 0.327,
      0,
      [
        [y, 0.11, 0.116, 0, 0.007],
        [y + 0.008, 0.116, 0.124, 0, 0.007],
        [y + 0.016, 0.111, 0.116, 0, 0.007],
      ],
      24,
    )
}

function azraSuit(g) {
  diadem(g)
  courtDress(g)
  g.bone = 'spine'
  for (let i = 0; i < 5; i++) {
    const h = 1.637 + i * 0.028
    g.shell(
      i % 2 ? gold : lace,
      0,
      0,
      [
        [h, 0.298 - 0.018 * i, 0.217 - 0.004 * i],
        [h + 0.032, 0.282 - 0.016 * i, 0.221 - 0.004 * i],
      ],
      36,
      (p, a) => {
        p[1] -= 0.095 * max(0, cos(a)) ** 4
        p[3] = 0.81 + 0.17 * cos(a * 32)
        return p
      },
    )
  }
  sundial(g, 0, 1.549, 0.252, 0.117, solar)
  // Two hinged sections of the corona part behind the empress's arms.
  for (const s of sides) {
    g.bone = 'fin' + s
    const arc = (a, r, z) => [s * r * sin(a), 1.931 + r * cos(a), z]
    for (const [m, r, w] of [
      [gold, 0.436, 0.016],
      [lace, 0.473, 0.035],
      [pearl, 0.459, 0.011],
      [gold, 0.536, 0.007],
    ])
      g.cord(
        m,
        line(45, (t) => arc(PI * t, r, -0.385)),
        w,
      )
    for (let i = 0; i < 19; i++) {
      const a = ((i + 0.5) * PI) / 19
      const size = (i % 2 ? 0.236 : 0.427) + 0.067 * cos(9 * a)
      const ray = (u, v, d = 0) => {
        const width = 0.043 * sin(v * PI) ** 0.63 + 0.018 * (1 - v)
        const r = 0.456 + size * v
        const p = arc(
          a + (2 * u - 1) * width + 0.096 * v * v,
          r,
          -0.394 + 0.047 * sin(u * PI) + 0.062 * v + d,
        )
        return [...p, 0.57 + 0.31 * v + 0.18 * cos(tau * u)]
      }
      g.grid(i % 2 ? gold : copper, 5, 9, (u, v) => ray(u, v))
      g.grid(i % 2 ? garnet : solar, 1, 8, (u, v) => ray(0.424 + 0.152 * u, 0.108 + 0.854 * v, 0.004))
      g.oval(pearl, ...arc(a, 0.485, -0.323), 0.014, 0.016, 0.012, 6, 3)
    }
    courtSleeve(g, s)
  }
  // An eclipse sickle, chased along the inside edge with fine wires.
  g.bone = 'hand1'
  g.cord(
    copper,
    [
      [0.346, 0.225, 0.1, 0.002],
      [0.346, 0.358, 0.1, 0.031],
      [0.346, 0.996, 0.1, 0.024],
      [0.346, 1.843, 0.1, 0.035],
    ],
    0.02,
    10,
  )
  const moon = (u, v, d = 0) => {
    const a = (u - 0.5) * PI * 1.59
    const r = 0.282 + 0.109 * (1 - v) * sin(PI * u)
    return [0.346 + sin(a) * r, 2.096 - cos(a) * r, 0.1 + 0.039 * sin(PI * v) + d, 0.64 + 0.27 * sin(v * PI)]
  }
  g.grid(gold, 48, 7, (u, v) => moon(u, v))
  g.grid(solar, 48, 1, (u, v) => moon(u, 0.818 + 0.145 * v, 0.007))
  g.cord(
    gold,
    [
      [0.346, 1.781, 0.1],
      [0.346, 2.071, 0.1],
    ],
    0.013,
  )
  sundial(g, 0.346, 2.082, 0.1, 0.1, solar)
  g.bone = 'hand-1'
  g.oval(solar, -0.346, 0.799, 0.121, 0.093, 0.091, 0.093, 16, 8)
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7
    g.cord(
      i % 2 ? copper : gold,
      line(17, (t) => {
        const r = 0.1 * sin(PI * t)
        return [
          -0.346 + r * cos(a + 0.921 * t),
          0.799 + 0.095 * cos(PI * t),
          0.121 + r * sin(a + 0.921 * t),
          0.004 + 0.003 * sin(PI * t),
        ]
      }),
      0.005,
      5,
    )
  }
  for (const z of [-1, 1]) circle(g, gold, -0.346, 0.799, 0.121 + 0.036 * z, 0.147, 0.009)
}

// Each carved mask is formed on its own radial plane. The reflected eyes
// are recessed into matched slits. All three are joined at the central helm.
function mask(g, angle, r, dx, dy, dz) {
  const m = cos(angle),
    n = sin(angle)
  const pos = (x, y, z) => [dx + r * (m * x + n * z), dy + r * y, dz + r * (m * z - n * x)]
  const point = (x, y, z, w) => [...pos(x, y, z), r * w]
  const at = (u, v, d = 0) => {
    const t = 2 * u - 1
    const w = sin(PI * (0.02 + 0.947 * v)) ** 0.45
    const nose = 0.078 * Math.exp(-t * t * 36 - (v - 0.427) ** 2 * 25)
    const cheeks = 0.033 * cos(6.7 * t) * sin(PI * v) ** 3
    return [
      ...pos(0.181 * t * w, 0.465 * (v - 0.5), 0.059 + 0.116 * (1 - t * t) * w + cheeks + nose + d),
      0.41 + 0.38 * v + 0.19 * cos(t * 8),
    ]
  }
  g.grid(mirror, 28, 26, (u, v) => at(u, v))
  for (const j of [-1, 0, 1]) {
    g.cord(
      j ? copper : gold,
      line(22, (t) => [
        ...at(0.5 + j * (0.016 + 0.073 * t ** 3), 0.285 + 0.715 * t, 0.006).slice(0, 3),
        r * (0.002 + 0.006 * sin(PI * t)),
      ]),
      0.006,
      5,
    )
  }
  g.oval(black, ...pos(0, 0.133, 0.195), r * 0.026, r * 0.044, r * 0.016, 10, 5)
  g.oval(kiln, ...pos(0, 0.133, 0.205), r * 0.013, r * 0.032, r * 0.009, 6, 3)
  for (const s of sides) {
    g.cord(
      copper,
      line(21, (t) => [...at(s < 0 ? 0 : 1, t).slice(0, 3), 0.015 * r]),
    )
    g.cord(black, [
      point(0.016 * s, 0.016, 0.201, 0.019),
      point(0.082 * s, 0.047, 0.171, 0.039),
      point(0.154 * s, 0.099, 0.098, 0.004),
    ])
    g.cord(kiln, [
      point(0.025 * s, 0.025, 0.221, 0.004),
      point(0.079 * s, 0.043, 0.205, 0.018),
      point(0.151 * s, 0.091, 0.131, 0.001),
    ])
    g.cord(gold, [
      point(0.019 * s, 0.057, 0.224, 0.017),
      point(0.104 * s, 0.092, 0.166, 0.027),
      point(0.19 * s, 0.146, 0.043, 0.003),
    ])
    // Raised flutes follow the actual cheek contour. Deep channels
    // separate them, so they read as cut metal at grazing angles.
    for (let j = 0; j < 4; j++) {
      const path = (t, offset) =>
        at(
          0.5 + s * (0.121 + 0.068 * j + 0.117 * t - 0.09 * sin(t * PI)),
          0.072 + 0.039 * j + 0.416 * t,
          offset,
        ).slice(0, 3)
      for (const k of [0, 1]) {
        g.cord(
          k ? copper : black,
          line(12, (t) => [
            ...path(t, k ? 0.009 : 0.001),
            r * (k ? 0.0055 : 0.011) * (0.12 + 0.88 * sin(t * PI)),
          ]),
          0.005,
          5,
        )
      }
    }
    for (const j of [0, 1, 2]) {
      g.cord(
        j === 1 ? gold : jade,
        line(13, (t) => [
          ...at(0.5 + s * (0.484 * t), 0.627 + 0.088 * j + 0.177 * sin(t * 1.94), 0.007).slice(0, 3),
          r * (0.003 + 0.008 * sin(t * PI)),
        ]),
        0.01,
        5,
      )
    }
    // A spiralling ridge and hammered brass collars run over a
    // swept, tapering horn. The ridges narrow towards the tip.
    const horn = (u, v, d = 0) => {
      const a = u * tau
      const shade = cos(8 * a + 11 * v)
      const width = (0.092 + 0.036 * sin(v * PI * 1.58)) * (1 - v) ** 0.86 * (1 + 0.072 * shade) + d
      return [
        ...pos(
          s * (0.088 + 0.116 * sin(PI * v) + 0.079 * v + width * cos(a)),
          0.123 + 0.459 * v + width * (0.48 * sin(a) * v - 0.55 * (1 - v) * cos(a)),
          0.043 - 0.239 * v * v + width * sin(a),
        ),
        0.56 + 0.29 * v + 0.13 * shade + 0.09 * sin(v * 121),
      ]
    }
    g.grid(jade, 32, 28, (u, v) => horn(u, v))
    for (const v of [0.105, 0.162, 0.244, 0.581, 0.613]) {
      g.grid(v === 0.162 ? gold : copper, 24, 3, (u, t) =>
        horn(u, v + t * 0.031, 0.003 + 0.006 * sin(t * PI)),
      )
    }
    g.cord(
      gold,
      line(19, (t) => [
        ...horn(0.26 + 0.084 * sin(PI * t), t, 0.004 * (1 - t)).slice(0, 3),
        r * (0.001 + 0.007 * (1 - t)),
      ]),
      0.005,
      4,
    )
    for (let j = 0; j < 4; j++) {
      const x = 0.018 + 0.024 * j
      g.cord(
        j % 2 ? copper : black,
        [
          point(s * x, -0.077, 0.215 - 0.39 * x, 0.019),
          point(s * x, -0.166, 0.177 - 0.46 * x, 0.012),
          point(s * x * 0.76, -0.267 + 0.012 * j, 0.109, 0.002),
        ],
        0.009,
        4,
      )
    }
  }
}
function manyFaced(g) {
  g.bone = 'head'
  g.oval(black, 0, 1.994, 0, 0.245, 0.224, 0.213, 14, 8)
  mask(g, 0, 1.05, 0, 2.026, 0.105)
  for (const s of sides) {
    mask(g, 1.24 * s, 0.84, 0.186 * s, 1.996, -0.022)
    g.bone = 'arm' + s
    g.oval(lace, 0.39 * s, 1.61, 0.14, 0.123, 0.193, 0.085, 14, 8)
    mask(g, 0.35 * s, 0.78, 0.372 * s, 1.626, 0.135)
    g.bone = 'head'
  }
  g.bone = 'spine'
  sundial(g, 0, 1.471, 0.257, 0.131, kiln)
  for (const s of sides) {
    g.bone = 'fin' + s
    // A fan of polished, bevelled mirrors with two faces and a hinged
    // copper brace. Opening the fan announces an echo of the last spell.
    g.cord(copper, [
      [s * 0.116, 1.494, -0.172, 0.104],
      [s * 0.541, 1.609, -0.348, 0.092],
      [s * 0.922, 1.872, -0.342, 0.068],
    ])
    for (let j = 0; j < 7; j++) {
      const a = 0.36 + j * 0.274
      const len = 0.721 + 0.231 * sin(a * 2.14) + 0.149 * cos(j * 2.7)
      const vane = (u, v, d = 0) => {
        const h = 2 * u - 1
        const w = (0.012 + 0.154 * sin(v * PI) ** 0.67) * h
        const r = 0.192 + v * len
        const depth = 0.074 * (1 - abs(h))
        return [
          s * (0.363 + r * sin(a) + w * cos(a)),
          1.44 + r * cos(a) - w * sin(a),
          -0.494 + depth + 0.21 * v * v + d,
          0.56 + 0.38 * v + 0.16 * abs(h),
        ]
      }
      g.grid(j % 2 ? jade : mirror, 6, 9, (u, v) => vane(u, v))
      g.grid(kiln, 2, 9, (u, v) => vane(0.47 + 0.06 * u, 0.16 + 0.79 * v, 0.004))
      for (const wing of sides) {
        for (const y of [0.33, 0.37, 0.444, 0.67, 0.72]) {
          g.grid(y === 0.37 ? gold : copper, 6, 2, (u, v) =>
            vane(0.5 + wing * (0.061 + 0.409 * u), y + 0.115 * u ** 0.72 + 0.016 * v, 0.006),
          )
        }
      }
      for (const edge of [0, 0.965]) g.grid(copper, 1, 9, (u, v) => vane(edge + u * 0.035, v, 0.005))
    }
    g.bone = 'hand' + s
    // Blown glass crescents follow both wrists.
    const x = s * 0.346
    g.cord(copper, [
      [x, 0.552, 0.1, 0.003],
      [x, 0.657, 0.1, 0.034],
      [x, 1.239, 0.1, 0.034],
    ])
    g.oval(jade, x, 0.611, 0.1, 0.064, 0.091, 0.063, 5, 4)
    for (let i = 0; i < 6; i++) g.oval(gold, x, 0.69 + i * 0.078, 0.1, 0.039, 0.017, 0.041, 10, 3)
    for (const j of sides) {
      const curve = (u, v, d = 0) => {
        const t = 2 * u - 1
        const w = 0.074 * sin(PI * v) ** 0.53
        const y = 1.134 + v * (j < 0 ? 0.633 : 0.879)
        return [
          x + s * j * (0.031 + w * t + 0.214 * sin(v * PI)),
          y,
          0.106 + 0.065 * (1 - abs(t)) + 0.212 * v ** 3 + d,
          0.55 + 0.34 * v,
        ]
      }
      g.grid(mirror, 6, 14, (u, v) => curve(u, v))
      g.grid(kiln, 2, 14, (u, v) => curve(0.446 + 0.108 * u, v, 0.007))
    }
    sundial(g, x, 1.161, 0.146, 0.079, kiln)
  }
}

export function sunSuit(g, azra, cloak, torso, limbs) {
  const cloth = azra ? garnet : midnight
  const trim = azra ? gold : copper
  const plate = azra ? copper : jade
  const gem = azra ? solar : kiln
  cloak(g, cloth, trim, false, false, false, true, gem, 0)
  torso(g, cloth, trim, plate, gem, azra, false, !azra, true, 0)
  for (const s of sides) limbs(g, s, cloth, trim, plate, gem, azra, false, !azra, true, 0)
  // Overlapping finger plates on the leather grip. Keep these
  // attached to the wrist rigidly to retain the weapon's centre line.
  for (const s of sides) {
    g.bone = 'hand' + s
    const x = s * 0.346
    for (let i = 0; i < 4; i++) {
      const y = 1.008 - 0.034 * i
      const knuckle = (u, v, d = 0) => {
        const a = -0.68 + u * 3.1
        const w = 0.071 + (1 - v) * 0.004 + 0.007 * sin(v * PI) + d - 0.002 * i
        return [x + s * w * cos(a), y - 0.032 * v + 0.006 * sin(PI * u), 0.095 + w * sin(a), 0.56 + 0.33 * v]
      }
      g.grid(plate, 16, 5, (u, v) => knuckle(u, v))
      g.grid(trim, 16, 2, (u, v) => knuckle(u, 0.16 * v, 0.003))
      g.oval(trim, ...knuckle(0.267, 0.5, 0.003).slice(0, 3), 0.005, 0.007, 0.007, 6, 4)
    }
    g.shell(
      trim,
      x,
      0.077,
      [
        [1.011, 0.072],
        [1.023, 0.083],
        [1.036, 0.078],
      ],
      18,
    )
  }
  if (azra) azraSuit(g)
  else manyFaced(g)
}

// In a charge, tuck both hands towards the breastplate. A pulse runs
// outward through the gilded arc after the central seal opens. The mirror
// beast's timing is heavier, with one fan leading on each reflection.
export function solarMotion(b, azra) {
  let charge = 0,
    release = 0,
    lift = 0,
    phase = 0
  return (time, dt, p, pose, fall, impact) => {
    const turn = p.sun?.turn ?? 0,
      echo = p.sun?.echo ?? 0
    const draw = azra
      ? turn > 0
        ? 1 - smoothstep(turn, 0, 7)
        : 0
      : echo > 0
      ? 1 - smoothstep(echo, 0, 2.4)
      : 0
    const open = azra ? p.sun?.open > 0 : echo > 0
    charge = damp(charge, draw, 10, dt)
    release = damp(release, Number(open), 6, dt)
    lift = damp(lift, charge, 7, dt)
    phase += dt * (0.85 + 1.6 * charge)
    const free = 1 - fall
    const fury = clamp(charge + pose.wind * 0.56, 0, 1) * free
    const flinch = impact.stagger
    b.spine.rotation.x += (azra ? -0.28 : 0.26) * fury + 0.23 * flinch
    b.head.rotation.x += (azra ? 0.46 : 0.39) * free - 0.32 * fury - 0.23 * flinch
    b.head.rotation.y -= 0.45 * b.spine.rotation.y
    b.hips.position.y += (0.063 * lift - 0.114 * flinch) * free
    b.hips.position.z += 0.105 * pose.swing * free
    for (const s of sides) {
      const offset = sin(phase * 1.83 + s * 0.54)
      const brace = azra ? 1 - release : 1 - 0.77 * release
      b['fin' + s].rotation.set(
        -0.106 + 0.122 * offset + 0.11 * lift,
        s * (0.33 * brace + 0.144 * flinch + 0.42 * fall - 0.22 * fury + 0.061 * offset),
        s *
          (azra
            ? 0.24 * brace + 0.093 * offset - 0.29 * fury
            : 0.73 * brace - 0.73 * fury - 0.51 * pose.swing + 0.08 * offset),
      )
      if (azra) {
        b['arm' + s].rotation.z += s * (0.423 + 0.65 * fury - 0.21 * pose.swing + 0.108 * offset) * free
        b['arm' + s].rotation.x -= (0.15 + 0.66 * lift) * free
        b['elbow' + s].rotation.x -= (s < 0 ? 0.496 : 0.155) * free
        b['hand' + s].rotation.z -= s * (0.23 + 0.6 * fury - 0.1 * offset) * free
      } else {
        b['arm' + s].rotation.y += s * (0.16 + 0.42 * fury - 0.51 * pose.swing) * free
        b['arm' + s].rotation.z += s * (0.18 + 0.28 * release + 0.36 * pose.wind) * free
        b['elbow' + s].rotation.x += 0.37 * flinch - 0.46 * lift
        if (s < 0) b['hand' + s].rotation.z += 0.71 * pose.wind - 0.59 * pose.swing
      }
    }
  }
}
