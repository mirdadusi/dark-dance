import { cantorFittings } from './foundry-regalia.js'
import { MathUtils } from 'three'
import { tuft, hornCurve } from './beast-anatomy.js'
const { sin, cos, PI } = Math
const { damp, smoothstep } = MathUtils
const tau = 2 * PI,
  sides = [-1, 1]
const bronze = [0xa7693a, 0.52]
const gold = [0xe4b970, 0.55]
const iron = [0x24303c, 0.56]
const silver = [0xadc2c8, 0.58]
const dusk = [0x142337]
const wine = [0x4a1923]
const bone = [0xb8a489, 0.06, -4]
const hollow = [0x08070b]
const star = [0x83dcff, 0.1, 2.38]
const ember = [0xffad48, 0.13, 1.67]
const trace = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))

function ring(g, m, x, y, z, r, w, n = 24) {
  g.cord(
    m,
    trace(n, (t) => [x + r * sin(t * tau), y + r * cos(t * tau), z]),
    w,
    5,
  )
}

function compass(g, x, y, z, r) {
  g.oval(iron, x, y, z, r, r, 0.026, 16, 6)
  ring(g, silver, x, y, z + 0.022, r, 0.006)
  ring(g, gold, x, y, z + 0.024, r * 0.68, 0.003)
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4,
      to = i % 2 ? 0.84 : 1.28
    g.cord(
      i % 2 ? gold : silver,
      [
        [x, y, z + 0.032, 0.006],
        [x + sin(a) * r * 0.44, y + cos(a) * r * 0.44, z + 0.039, 0.17 * r],
        [x + sin(a) * r * to, y + cos(a) * r * to, z + 0.024, 0.001],
      ],
      0.006,
      4,
    )
  }
  g.oval(star, x, y, z + 0.042, 0.26 * r, 0.26 * r, 0.019, 8, 4)
}

// Norrveil expedition reward. Anchored to the forging overlay so changing
// lineage, swapping robes or learning a new school never duplicates it.
export function starMantle(g) {
  g.bone = 'spine'
  for (const s of sides) {
    compass(g, s * 0.246, 1.617, 0.229, 0.064)
    for (let i = 0; i < 3; i++) {
      g.cord(
        i === 1 ? silver : gold,
        trace(18, (t) => [
          s * 0.224 * t,
          1.485 + 0.102 * t * t - 0.024 * i,
          0.264 - 0.033 * t * t + 0.004 * i,
        ]),
        0.0035,
        5,
      )
    }
    // Engraved pauldrons layered like the flight feathers of a snowy owl.
    // The overlap bridges the upper arm and chest during a high cast.
    g.bone = 'arm' + s
    for (let i = 0; i < 6; i++) {
      const d = i / 5
      const leaf = (w, t) => {
        const lift = 0.12 * t + 0.094 * sin(PI * t)
        const span = 0.03 * sin(PI * t) ** 0.54 * w
        return [
          s * (0.263 + 0.22 * t + 0.074 * d * lift),
          1.685 + 0.055 * sin(PI * d) + lift - 0.095 * t * d + 0.017 * (1 - w * w),
          0.16 - 0.37 * d - 0.088 * t + span,
          0.37 + 0.58 * (1 - w * w) + 0.29 * t,
          ['spine', 'arm' + s, 0.18 + 0.82 * smoothstep(t, 0, 0.91)],
        ]
      }
      g.grid(i % 2 ? iron : silver, 5, 8, (u, v) => leaf(u * 2 - 1, v))
      for (const side of [-1, 1])
        g.cord(
          silver,
          trace(8, (t) => {
            const [x, y, z, , weight] = leaf(side, t)
            return [x, y, z, 0.004, 1, weight]
          }),
          0.004,
          4,
        )
      g.cord(
        star,
        trace(6, (t) => {
          const [x, y, z, , weight] = leaf(0, t * 0.73 + 0.19)
          return [x, y + 0.003, z, 0.004, 1, weight]
        }),
        0.004,
        4,
      )
    }
    g.bone = 'spine'
  }
  compass(g, 0, 1.45, 0.269, 0.055)
  // Low-hanging chart sewn into the back of the mantle.
  g.bone = 'mantle'
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * tau
    const x = 0.175 * sin(a),
      y = 1.285 + 0.17 * cos(a),
      z = -0.482 + 0.064 * cos(a)
    g.oval(i % 3 ? silver : star, x, y, z, 0.013, 0.013, 0.014, 7, 5)
    const b = a + tau / 12
    g.cord(
      gold,
      [
        [x, y, z],
        [0.175 * sin(b), 1.285 + 0.17 * cos(b), -0.482 + 0.064 * cos(b)],
      ],
      0.003,
      5,
    )
    if (i % 3 === 0)
      g.cord(
        star,
        [
          [0, 1.285, -0.486, 0.006],
          [x * 0.36, 1.285 + 0.06 * cos(a), -0.475 + 0.023 * cos(a), 0.019],
          [x, y, z, 0.001],
        ],
        0.003,
        4,
      )
  }
}

function organ(g, s) {
  // The gilded lips are cut into each open flue. The ranks are anchored
  // on different shoulder joints so the bellows can open during a chord.
  g.bone = 'fin' + s
  for (let i = 0; i < 7; i++) {
    const t = i / 6,
      x = s * (0.267 + 0.081 * i),
      z = -0.201 - 0.142 * t
    const y = 2.683 - 0.41 * t + 0.108 * sin(3 * PI * t),
      r = 0.043 + 0.004 * cos(PI * i)
    g.shell(
      i % 2 ? bronze : gold,
      x,
      z,
      [
        [1.374 + 0.14 * t, r * 0.35],
        [1.618, r],
        [y - 0.077, r],
        [y - 0.021, r * 1.28],
        [y, r * 1.23],
        [y, r * 0.77],
        [y - 0.077, r * 0.75],
      ],
      12,
    )
    g.oval(hollow, x, y - 0.066, z, r * 0.8, 0.02, r * 0.8, 10, 4)
    for (const dy of [0.014, 0.061, 0.266])
      g.oval(dy === 0.061 ? gold : iron, x, y - dy, z, r * 1.37, 0.011, r * 1.37, 12, 4)
    g.oval(hollow, x, y - 0.181, z + 0.041, 0.027, 0.059, 0.009, 6, 6)
    g.oval(ember, x, y - 0.202, z + 0.051, 0.016, 0.03, 0.004, 6, 4)
    g.oval(bronze, x, 1.768 - 0.07 * t, z, r * 1.42, 0.061, r * 1.42, 10, 6)
  }
  g.cord(
    iron,
    [
      [s * 0.21, 1.708, -0.239, 0.071],
      [s * 0.531, 1.702, -0.29, 0.084],
      [s * 0.82, 1.617, -0.361, 0.038],
    ],
    0.08,
    8,
  )
  for (let i = 0; i < 5; i++) {
    const x = s * (0.323 + i * 0.088),
      y = 1.436 - 0.07 * i,
      z = -0.216 - 0.045 * i
    g.cord(
      bronze,
      [
        [x, 1.654, z],
        [x, y, z],
      ],
      0.006,
      5,
    )
    g.shell(
      gold,
      x,
      z,
      [
        [y - 0.112, 0.055],
        [y - 0.094, 0.041],
        [y - 0.027, 0.033],
        [y, 0.009],
      ],
      9,
    )
    g.oval(ember, x, y - 0.108, z, 0.017, 0.026, 0.017, 8, 5)
  }
}

function teeth(g, lower) {
  // Upper and lower rows follow slightly different arcs and travel with
  // separate bones. Leave gaps where the edge of a crown has broken away.
  g.bone = lower ? 'jaw' : 'head'
  const enamel = [0xddc69e, 0.06, -5]
  for (const s of sides)
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.52) / 7
      const x = s * (0.105 * t - 0.012 * t * t)
      const z = 0.336 - 0.098 * t * t - (lower ? 0.009 : 0)
      const y = (lower ? 1.876 : 1.947) + 0.006 * t
      const h = (lower ? 0.029 : -0.041) + (i === 3 && !lower ? -0.031 : 0.006 * sin(i * 7 + s))
      const w = 0.0077 + 0.004 * t
      // Slightly flattened incisors, rounder molars, two pointed canines.
      const tip = !lower && i === 3 ? 0.031 : 0.74
      g.shell(
        !lower && (i === 3 || (s < 0 && i === 1)) ? gold : enamel,
        x,
        z,
        [
          [y, 0.64 * w, 0.82 * w, 0, -0.009, 0.34],
          [y + h * 0.44, w, w, 0, 0, 0.77],
          [y + h * 0.87, w * (0.49 + tip / 2), 0.72 * w, 0, 0, 1.15],
          [y + h, w * tip, 0.44 * w, 0, -0.004, 0.94],
          [y + h, 0, 0, 0, -0.006],
        ],
        8,
      )
    }
}

function deathMask(g) {
  g.bone = 'head'
  g.oval(hollow, 0, 1.975, 0.114, 0.208, 0.249, 0.123, 24, 16)
  // Narrow the maxilla towards the mouth. The vault of the cranium
  // overhangs the upper orbits, beneath the double edge of the hood.
  g.shell(
    bone,
    0,
    0.176,
    [
      [1.915, 0.064, 0.131, 0, 0.007, 0.38],
      [1.935, 0.097, 0.154, 0, 0, 0.71],
      [1.958, 0.091, 0.149],
      [1.981, 0.134, 0.126],
      [2.002, 0.151, 0.13],
      [2.043, 0.148, 0.111, 0, 0, 0.59],
      [2.084, 0.154, 0.134],
      [2.104, 0.165, 0.136],
      [2.151, 0.153, 0.119],
      [2.187, 0.127, 0.093],
      [2.213, 0.08, 0.051],
      [2.225, 0, 0],
    ],
    38,
  )
  g.oval(hollow, 0, 1.909, 0.243, 0.094, 0.067, 0.068, 14, 7)
  for (const s of sides) {
    // The lower orbit sweeps into the cheek arch. The cool point of light
    // sits deep behind a ring of blue glass, sheltered under the brow.
    const orbit = (a) => [
      s * (0.084 + 0.055 * sin(a)),
      2.041 + 0.04 * cos(a) + 0.016 * sin(a),
      0.293 - 0.026 * sin(a) + 0.013 * cos(a),
    ]
    g.grid(
      hollow,
      24,
      4,
      (u, t) => {
        const [x, y, z] = orbit(u * tau)
        return [s * 0.084 + (x - s * 0.084) * t, 2.041 + (y - 2.041) * t, 0.288 + (z - 0.288) * t]
      },
      true,
    )
    g.cord(
      bone,
      trace(21, (t) => {
        const a = t * tau
        return [...orbit(a), 0.014 + 0.005 * cos(a) + 0.003 * sin(3 * a), 1.023 + 0.217 * cos(a)]
      }),
      0.012,
      8,
    )
    g.oval([0x185769, 0.09, 0.21], s * 0.081, 2.042, 0.295, 0.014, 0.016, 0.011, 12, 6)
    g.oval(star, s * 0.081, 2.042, 0.305, 0.006, 0.009, 0.006, 9, 6)
    g.cord(
      bone,
      hornCurve([
        [0.001 * s, 2.061, 0.312, 0.013],
        [0.072 * s, 2.087, 0.309, 0.029],
        [0.13 * s, 2.115, 0.259, 0.017],
        [0.161 * s, 2.115, 0.209, 0.006],
      ]),
      0.018,
      8,
    )
    g.cord(
      gold,
      hornCurve([
        [0.012 * s, 2.105, 0.316, 0.003],
        [0.07 * s, 2.133, 0.306, 0.004],
        [0.133 * s, 2.151, 0.251, 0.003],
        [0.166 * s, 2.149, 0.188, 0.001],
      ]),
      0.008,
      6,
    )
    g.cord(
      bone,
      hornCurve([
        [0.154 * s, 2.056, 0.217, 0.015],
        [0.144 * s, 2.011, 0.254, 0.026],
        [0.112 * s, 1.99, 0.269, 0.019],
        [0.084 * s, 1.966, 0.274, 0.014],
        [0.072 * s, 1.933, 0.273, 0.017],
      ]),
      0.018,
      8,
    )
    // Taper the nasal cavity into the bridge between the two sockets.
    g.shell(
      hollow,
      s * 0.014,
      0.311,
      [
        [1.966, 0.006, 0.014],
        [1.975, 0.014, 0.019],
        [1.99, 0.014, 0.019],
        [2.017, 0.007, 0.011, -s * 0.007],
        [2.034, 0, 0, -s * 0.012],
      ],
      10,
    )
    g.cord(
      bone,
      [
        [0, 2.06, 0.297, 0.022],
        [s * 0.012, 2.023, 0.314, 0.013],
        [s * 0.034, 1.989, 0.304, 0.011],
        [s * 0.031, 1.959, 0.31, 0.009],
      ],
      0.012,
      7,
    )
    // Continue the folded velvet from the fillet back into the hood.
    // The hem follows the neck, so the hood stays closed during a cry.
    const hem = hornCurve([
      [s * 0.201, 1.786, 0.128],
      [s * 0.221, 2.029, 0.191],
      [s * 0.16, 2.192, 0.171],
      [0, 2.321, 0.077],
    ])
    g.grid(wine, 9, hem.length - 1, (u, v, j, i) => {
      const [x, y, z] = hem[i]
      const fold = sin(4.5 * PI * v + 3 * u)
      return [x * (1 + 0.28 * sin(PI * u) - 0.28 * u),
        y - u * (0.226 - 0.132 * v), z - 0.231 * u + 0.021 * fold,
        0.65 + 0.32 * fold, ['head', 'spine', u * (1 - 0.64 * v)]]
    })
    for (const inset of [0, 0.019])
      g.cord(
        inset ? bronze : gold,
        hornCurve([
          [s * 0.201, 1.786, 0.128, 0.025 - inset],
          [s * (0.221 + inset), 2.029, 0.191, 0.026 - inset],
          [s * (0.16 + inset), 2.192, 0.171, 0.024 - inset],
          [0, 2.321 + inset, 0.077, 0.008],
        ]),
        0.018,
        9,
      )
  }
  compass(g, 0, 2.127, 0.312, 0.032)
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.5) / 5
      g.oval(
        gold,
        s * (0.024 + 0.106 * t),
        2.139 + 0.028 * t,
        0.298 - 0.064 * t * t,
        0.004,
        0.009,
        0.005,
        7,
        5,
        -s * 0.36,
      )
    }
  }
  g.bone = 'jaw'
  for (const s of sides)
    g.cord(
      bone,
      hornCurve([
        [0.124 * s, 2.032, 0.238, 0.024],
        [0.125 * s, 1.957, 0.241, 0.02],
        [0.114 * s, 1.864, 0.254, 0.023],
        [0.067 * s, 1.844, 0.288, 0.031],
        [0, 1.842, 0.299, 0.028],
      ]),
      0.026,
      10,
    )
  g.shell(
    bone,
    0,
    0.235,
    [
      [1.808, 0.013, 0.039, 0, 0.028, 0.62],
      [1.818, 0.081, 0.081],
      [1.846, 0.096, 0.097],
      [1.869, 0.097, 0.091],
      [1.884, 0.086, 0.081, 0, 0, 0.62],
      [1.876, 0.04, 0.052, 0, 0, 0.41],
    ],
    28,
  )
  teeth(g, true)
  teeth(g, false)
}

function cantor(g) {
  g.bone = 'spine'
  // Monumental cowl, the gold stole crossing the cuirass.
  g.shell(
    wine,
    0,
    -0.013,
    [
      [1.535, 0.362, 0.217],
      [1.751, 0.337, 0.251],
      [2.001, 0.251, 0.232],
      [2.191, 0.191, 0.187],
      [2.306, 0.118, 0.123],
      [2.381, 0.002, 0.001],
    ],
    27,
    ([x, y, z], a, v) => [
      x,
      y - 0.128 * Math.max(0, cos(a)) * (1 - v),
      z - 0.041 * v,
      0.61 + 0.29 * sin(13 * a),
      ['spine', 'head', smoothstep(v, 0, 0.61)],
    ],
  )
  for (const s of sides) {
    g.bone = 'spine'
    const edge = (t, w) => [
      s * (0.192 - 0.074 * t + 0.029 * sin(PI * t) + w),
      1.731 - 0.712 * t,
      0.251 - 0.033 * sin(t * PI),
    ]
    g.grid(bronze, 4, 12, (u, v) => edge(v, (u - 0.5) * 0.136))
    for (const side of sides)
      g.cord(
        gold,
        trace(12, (t) => edge(t, 0.068 * side)),
        0.008,
      )
    for (let i = 0; i < 17; i++)
      g.oval(i % 3 ? iron : ember, ...edge(i / 17, 0), 0.029, 0.017, 0.009, 4, 4, s * 0.37)
    organ(g, s)
  }
  cantorFittings(g)
  deathMask(g)
  ring(g, bronze, 0, 2.041, -0.137, 0.389, 0.036, 42)
  ring(g, ember, 0, 2.041, -0.122, 0.435, 0.008, 42)
  for (let i = 0; i < 21; i++) {
    const a = (i / 20 - 0.5) * 3.91
    g.cord(
      gold,
      [
        [sin(a) * 0.37, 2.041 + cos(a) * 0.37, -0.128, 0.01],
        [sin(a) * 0.437, 2.041 + cos(a) * 0.437, -0.128, 0.025],
        [sin(a) * 0.541, 2.041 + cos(a) * 0.541, -0.135, 0.002],
      ],
      0.01,
      5,
    )
  }
  g.bone = 'hand1'
  // A massive brass thurible serves as the mace head.
  const x = 0.346,
    z = 0.098
  g.shell(
    iron,
    x,
    z,
    [
      [0.479, 0.025],
      [0.578, 0.043],
      [0.86, 0.024],
      [1.514, 0.028],
      [1.694, 0.069],
      [1.824, 0.066],
    ],
    12,
  )
  for (const y of [0.48, 0.745, 1.141, 1.415, 1.6]) g.oval(gold, x, y, z, 0.051, 0.041, 0.051, 10, 6)
  g.oval(ember, x, 1.861, z, 0.12, 0.204, 0.12, 18, 11)
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10
    g.cord(
      i % 2 ? gold : bronze,
      trace(14, (t) => [
        x + 0.135 * sin(a) * sin(PI * t),
        1.649 + 0.434 * t,
        z + 0.135 * cos(a) * sin(PI * t),
      ]),
      0.024,
    )
  }
  g.oval(gold, x, 2.083, z, 0.057, 0.086, 0.057, 10, 7)
}

function shoulderPelt(g, s) {
  g.bone = 'arm' + s
  const dyes = [0x9b8a72, 0xcbbeaf, 0xddd5cd, 0xb7b9b8, 0xd8d7ce, 0x927c68, 0xcac6b9]
  for (let i = 0; i < 483; i++) {
    // Stagger the roots of successive rows around the shoulder socket.
    const a = (((i % 55) + 0.53 + 0.43 * cos(37 * i)) / 55) * PI
    const radius = 0.097 + 0.019 * Math.floor(i / 55) + 0.017 * sin(i * 5)
    const v = 0.96 + 0.33 * cos(i * 23)
    const width = 0.009 + 0.006 * cos(i * 33)
    const dy = 0.033 * sin(29 * i) - 0.061 * cos(a) ** 2 - 0.033 * sin(a)
    tuft(
      g,
      dyes[i % 7],
      [s * (0.214 + radius * sin(a)), 1.772 + dy, (radius + 0.026) * cos(a)],
      [s * (0.114 * sin(a) + 0.038) * v, -0.163 * v, 0.071 * cos(a) * v],
      [s * width * cos(a), 0.006 * cos(i * 11), -width * sin(a)],
      0.027 + 0.023 * sin(i * 33),
    )
  }
}

function visor(g, s) {
  g.bone = 'head'
  // Arched ocular slots under a folded silver and bronze rim.
  g.oval(hollow, s * 0.083, 1.992, 0.185, 0.089, 0.052, 0.042, 18, 8, s * 0.31)
  g.oval([0x1e6e86, 0.1, 0.41], s * 0.072, 1.984, 0.224, 0.041, 0.011, 0.008, 10, 6, s * 0.37)
  g.oval(star, s * 0.072, 1.985, 0.229, 0.023, 0.004, 0.006, 10, 6, s * 0.32)
  const brow = [
    [0.003, 2.008, 0.231, 0.019],
    [0.045, 2.028, 0.218, 0.023],
    [0.109, 2.045, 0.207, 0.021],
    [0.154, 2.041, 0.171, 0.019],
    [0.191, 2.045, 0.069, 0.012],
  ]
  g.cord(silver, hornCurve(brow.map(([x, y, z, r]) => [s * x, y, z, r])), 0.014, 9)
  g.cord(bronze, hornCurve(brow.map(([x, y, z, r]) => [s * x, y + 0.022, z, r * 0.39])), 0.014, 7)
  const cheek = (t, v) => {
    const a = 0.038 + t * 1.354
    const z = 0.224 - 0.062 * v + 0.018 * sin(PI * v)
    return [
      s * ((0.215 - 0.026 * v) * sin(a)),
      1.952 + 0.056 * t * t - 0.177 * v - 0.026 * v * cos(a),
      z * cos(a) + 0.014 + 0.013 * t + 0.011 * sin(t * 7 * PI),
    ]
  }
  g.grid(iron, 32, 7, cheek)
  for (const v of [0, 0.074, 0.84, 0.93, 1])
    g.cord(
      v === 0 || v === 1 ? silver : bronze,
      trace(32, (t) => cheek(t, v)),
      v === 0 || v === 1 ? 0.008 : 0.004,
      6,
    )
  for (let i = 0; i < 8; i++) {
    const u = (i + 0.44) / 8
    g.cord(
      i % 2 ? silver : bronze,
      trace(8, (t) => [...cheek(u, 0.064 + 0.79 * t), 0.003 + 0.005 * sin(PI * t)]),
      0.006,
      6,
    )
    g.oval(gold, ...cheek(u, 0.89), 0.008, 0.008, 0.008, 8, 4)
    if (i < 6) {
      // Blackened, recessed vents between the flutes.
      g.cord(
        hollow,
        trace(9, (t) => {
          const [x, y, z] = cheek(u + 0.061, 0.133 + 0.621 * t)
          return [x, y, z + 0.002, 0.003 + 0.004 * sin(t * PI)]
        }),
        0.005,
        6,
      )
    }
  }
  // Rising ribs anchor the crown to the reinforced eye slit.
  for (let i = 0; i < 4; i++) {
    const a = 0.202 + 0.351 * i
    g.cord(
      i === 3 ? bronze : silver,
      hornCurve([
        [s * 0.196 * sin(a), 2.041, 0.213 * cos(a), 0.004],
        [s * 0.181 * sin(a), 2.123, 0.188 * cos(a), 0.006],
        [s * 0.143 * sin(a), 2.185, 0.151 * cos(a), 0.005],
        [s * 0.083 * sin(a), 2.237, 0.09 * cos(a), 0.003],
        [s * 0.031 * sin(a), 2.271, 0.03 * cos(a), 0.001],
      ]),
      0.006,
      6,
    )
    g.oval(gold, s * 0.194 * sin(a), 2.084, 0.204 * cos(a), 0.008, 0.008, 0.008, 8, 5)
  }
  // An iron ferrule, brass wire and a filed ridge secure each tusk.
  const horn = hornCurve(
    [
      [0.151 * s, 2.045, 0.016, 0.068],
      [0.271 * s, 2.086, -0.013, 0.071],
      [0.377 * s, 2.211, -0.074, 0.042],
      [0.371 * s, 2.337, 0.045, 0.023],
      [0.291 * s, 2.397, 0.092, 0.001],
    ],
    6,
  )
  g.cord(bone, horn, 0.045, 18)
  g.cord(
    iron,
    horn.slice(0, 7).map(([x, y, z, r]) => [x, y, z, r + 0.004]),
    0.066,
    18,
  )
  for (const i of [1, 3, 5, 8, 12])
    g.cord(
      i === 3 ? silver : bronze,
      horn.slice(i, i + 2).map(([x, y, z, r], j) => {
        const t = 0.42 * j
        const end = horn[i + 1]
        return [
          x + (end[0] - x) * t,
          y + (end[1] - y) * t,
          z + (end[2] - z) * t,
          r + (end[3] - r) * t + (i < 6 ? 0.008 : 0.003),
        ]
      }),
      0.064,
      18,
    )
}

function frost(g) {
  g.bone = 'head'
  g.shell(
    iron,
    0,
    0,
    [
      [1.761, 0.134, 0.136],
      [1.857, 0.158, 0.185],
      [2.024, 0.193, 0.21],
      [2.123, 0.176, 0.184],
      [2.185, 0.139, 0.146],
      [2.237, 0.08, 0.087],
      [2.272, 0.014, 0.019],
    ],
    36,
  )
  for (const s of sides) {
    shoulderPelt(g, s)
    visor(g, s)
  }
  g.cord(
    silver,
    hornCurve([
      [0, 1.746, 0.181, 0.006],
      [0, 1.836, 0.222, 0.014],
      [0, 1.94, 0.242, 0.022],
      [0, 2.042, 0.228, 0.029],
      [0, 2.151, 0.183, 0.021],
      [0, 2.23, 0.11, 0.021],
      [0, 2.278, 0.003, 0.004],
    ]),
    0.01,
    10,
  )
  compass(g, 0, 2.098, 0.215, 0.042)
  g.bone = 'spine'
  // Overlapping linked scales protect the lower stomach.
  for (let i = 0; i < 5; i++) {
    const y = 1.23 + 0.055 * i
    g.cord(
      i % 2 ? iron : silver,
      trace(18, (t) => {
        const a = (t - 0.5) * 2.46
        return [0.27 * sin(a), y + 0.083 * (1 - cos(a)), (0.236 + (0.036 * i) / 5) * cos(a), 0.018]
      }),
      0.019,
      5,
    )
  }
  g.bone = 'hand-1'
  const x = -0.396,
    y = 0.979,
    z = 0.176
  g.oval(iron, x, y, z, 0.335, 0.337, 0.048, 26, 8)
  for (const r of [0.151, 0.291, 0.322]) ring(g, r > 0.299 ? silver : bronze, x, y, z + 0.028, r, 0.017)
  for (let i = 0; i < 20; i++)
    g.oval(
      i % 4 ? gold : star,
      x + 0.262 * sin((i * tau) / 20),
      y + 0.262 * cos((i * tau) / 20),
      z + 0.04,
      0.013,
      0.013,
      0.015,
      7,
      4,
    )
  compass(g, x, y, z + 0.067, 0.175)
  g.bone = 'hand1'
  g.cord(
    [0x4c3729, 0.03, -1],
    [
      [0.346, 0.733, 0.082],
      [0.346, 2.062, 0.082],
    ],
    0.029,
    9,
  )
  for (const y of [0.762, 0.876, 1.174, 1.561, 1.672, 1.759])
    g.oval(silver, 0.346, y, 0.082, 0.043, 0.029, 0.043, 9, 4)
  for (const s of sides) {
    const blade = (u, v) => [
      0.346 + s * (0.019 + 0.234 * v + 0.037 * sin(PI * u)),
      1.98 + (u - 0.5) * (0.219 + 0.344 * v * v),
      0.082 + 0.052 * (1 - v),
    ]
    g.grid(iron, 9, 8, blade)
    g.grid(silver, 9, 2, (u, v) => blade(u, 0.856 + v * 0.144))
    g.cord(
      star,
      trace(9, (t) => blade(t, 0.842)),
      0.006,
    )
  }
  g.oval(iron, 0.346, 1.998, 0.082, 0.071, 0.202, 0.069, 8, 6)
}

export function northernSuit(g, choir, cloak, torso, limbs) {
  const cloth = choir ? wine : dusk,
    trim = choir ? bronze : silver
  cloak(g, cloth, trim, false, false, false, choir, star, 0)
  torso(g, cloth, trim, iron, star, false, false, true, choir, 0)
  for (const s of sides) limbs(g, s, cloth, trim, iron, star, false, false, true, choir, 0)
  if (choir) cantor(g)
  else frost(g)
}

export function cantorMotion(b) {
  let voice = 0,
    echo = 0
  return (time, dt, p, fall, chant = 0) => {
    voice = p.foundry ? chant : damp(voice, p.north?.abbey?.phase === 'chord' ? 1 : 0, 6, dt)
    echo = damp(echo, voice, 8, dt)
    const v = voice * (1 - fall)
    const lane = (p.north?.abbey?.lane ?? 1) - 1
    const aim = lane * cos(p.yaw ?? 0)
    b.head.rotation.x -= 0.33 * v
    b.head.rotation.y += 0.36 * aim * v
    b.spine.rotation.y += 0.13 * aim * v
    b.spine.rotation.x -= 0.12 * v
    b.jaw.rotation.x = (0.074 + 0.026 * sin(time * 4.8) + v * (0.59 + 0.049 * sin(time * 32))) * (1 - fall)
    // The singing skull projects further than the base humanoid jaw.
    // Rotate around the condyles below its cheekbones during each chord.
    const hinge = 0.208
    b.jaw.position.y = b.jaw.userData.rest.y - b.head.userData.rest.y + hinge * sin(b.jaw.rotation.x)
    b.jaw.position.z = b.jaw.userData.rest.z + hinge * (1 - cos(b.jaw.rotation.x))
    for (const s of sides) {
      const f = echo * (1 - fall)
      b['fin' + s].rotation.set(
        0.019 * sin(2 * time + s) - 0.115 * v,
        -s * 0.145 * f,
        -s * (0.082 + 0.41 * f + 0.031 * sin(4 * time + s)),
      )
      b['arm' + s].rotation.z += s * (0.87 + 0.28 * s * aim) * v
      b['elbow' + s].rotation.x -= 0.43 * f
      b['hand' + s].rotation.z += s * 0.21 * (v - f)
    }
  }
}
