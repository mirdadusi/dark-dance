import { starFittings } from './othrys-regalia.js'
import { orchardFittings } from './mireth-regalia.js'
import { fittings } from './avara-regalia.js'
import { inaraFittings } from './foundry-regalia.js'
// The drowned court wears the skeletons of sea creatures. In the lower forge,
// the same joints support overlapping blackened iron vanes and a spiked sun.
const { cos, sin, PI, abs } = Math
const tau = PI * 2
const bone = [0xc6b898, 0.075, -4]
const charcoal = [0x18131a, 0.28]
const recess = [0x130e13, 0.03]
const rim = [0xd2c496, 0.5]
const points = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
export const underCourt = [
  [0x202c31, 0x4b7370, 0xc3b88a, 0x65efde],
  [0x152436, 0x284856, 0x92b7b9, 0x6cb6ff],
  [0x11292c, 0x193136, 0xb9a069, 0x6affea],
  [0x451421, 0x403136, 0xa68059, 0xff531e],
  [0x311017, 0x32252b, 0xaf5b32, 0xffab3d],
  [0x481318, 0x291e22, 0xc79647, 0xff711a],
].map(([cloth, plate, trim, gem]) => ({
  cloth: [cloth],
  plate: [plate, 0.54],
  trim: [trim, 0.51],
  gem: [gem, 0.09, 2.85],
}))

// The socket, cheek plates and hinge share a skull, but not a single
// rigid jaw. Skin the soft edge to both bones so the mouth stays lined
// when the mandible drops all the way during a roar.
function maxilla(g, s, fire, { trim, plate, gem }) {
  const ivory = fire ? plate : bone
  const side = (x, y, z) => [x * s, y, z]
  const eye = (u, v, d = 0) => {
    const x = 0.024 + u * 0.117
    const width = sin(u * PI) ** 0.65
    return [
      ...side(
        x,
        1.968 + 0.036 * u + (v - 0.5) * width * 0.054,
        0.241 - 0.049 * u * u + d + 0.009 * width * sin(v * PI),
      ),
      0.62 + 0.38 * v,
    ]
  }
  g.grid(recess, 16, 6, (u, v) => eye(u, v))
  // A translucent limbus around the emissive slit leaves a dark
  // recess below the brow. The iris faces the intended victim.
  g.grid([gem[0], 0.06, 0.74], 20, 8, (u, v) => {
    const q = eye(0.124 + 0.719 * u, 0.262 + 0.419 * v, 0.003)
    const w = sin(PI * u) * sin(PI * v)
    q[2] += 0.003 * w
    q[3] = 0.039 + w * (0.63 + 0.154 * cos(u * 63))
    return q
  })
  g.oval(recess, ...side(0.076, 1.983, 0.246), 0.0058, 0.012, 0.005, 6, 4)
  g.oval(gem, ...side(0.073, 1.988, 0.251), 0.003, 0.0025, 0.002, 6, 3)
  for (const k of [0, 1]) {
    g.cord(
      k ? ivory : trim,
      points(15, (t) => [...eye(t, k, 0.004).slice(0, 3), 0.001 + 0.006 * sin(t * PI)]),
      0.006,
      5,
    )
  }
  const cheek = (u, v, d = 0) => {
    const a = 0.591 + 1.056 * u
    const r = 0.182 - 0.044 * (1 - v) + 0.029 * sin(v * PI) + 0.009 * sin(3 * PI * u) * sin(v * PI) + d
    return [
      ...side(r * sin(a), 1.81 + 0.149 * v + 0.059 * u, 0.063 + 0.155 * cos(a) + 0.012 * sin(v * PI) + d),
      0.54 + 0.29 * v + 0.18 * cos(u * PI * 6),
    ]
  }
  g.grid(ivory, 12, 8, (u, v) => cheek(u, v))
  for (let i = 0; i < 4; i++) {
    const curve = (u, v) => cheek(0.021 + 0.198 * i + 0.132 * v + 0.093 * u, 0.061 + 0.762 * v, 0.006)
    g.grid(i % 2 ? recess : trim, 2, 7, curve)
  }
  g.oval(trim, ...side(0.179, 1.927, 0.091), 0.023, 0.037, 0.038, 10, 5)
  g.oval(plate, ...side(0.199, 1.927, 0.091), 0.012, 0.021, 0.022, 8, 4)
  // Connect the canines to a recessed gum line rather than letting
  // tooth roots float over the dark cavity.
  g.grid([fire ? 0x5b1c14 : 0x43222c, 0.04, -7], 9, 7, (u, v) => [
    ...side(
      0.101 + 0.012 * sin(u * PI) + 0.006 * v,
      1.918 - 0.091 * v + 0.011 * cos(PI * u),
      0.127 + 0.073 * u,
    ),
    0.31 + 0.41 * u,
    ['head', 'jaw', v],
  ])
  g.bone = 'jaw'
  g.cord(
    ivory,
    [
      [...side(0.176, 1.91, 0.105), 0.027],
      [...side(0.148, 1.82, 0.141), 0.042],
      [...side(0.083, 1.791, 0.211), 0.037],
      [...side(0.02, 1.791, 0.267), 0.016],
    ],
    0.026,
    7,
  )
  for (let j = 0; j < 3; j++) {
    const x = 0.021 + j * 0.029
    const z = 0.298 - j * 0.009
    g.cord(
      j === 0 ? trim : ivory,
      [
        [s * x, 1.833, z - 0.048, 0.015],
        [s * x, 1.79, z, 0.019],
        [s * x * 0.71, 1.732 + j * 0.011, z - 0.012, 0.002],
      ],
      0.016,
      6,
    )
  }
  g.bone = 'head'
}

function ribbedHorn(g, path, material, trim) {
  // Concentric growth rings interrupt long specular streaks along
  // the curve. Wrap the collars around that same changing section.
  const ridge = (t) => {
    const [x, y, z, r, shade] = path(t)
    const fold = cos(t * 122 - 12 * t * t)
    return [x, y, z, r * (1 + 0.055 * fold), shade + 0.123 * fold]
  }
  g.cord(material, points(53, ridge), 0.08, 13)
  for (const j of [0.105, 0.15, 0.211, 0.479, 0.512, 0.748]) {
    g.cord(
      trim,
      points(4, (v) => {
        const [x, y, z, r] = ridge(j + 0.022 * v)
        return [x, y, z, r + 0.003 + 0.005 * sin(v * PI)]
      }),
      0.025,
      10,
    )
  }
}

function hornSection(s, rank, fire, t) {
  const curve = t * (rank === 0 ? 1.74 : rank === 1 ? 3.65 : 2.34)
  const width = 0.146 + 0.297 * sin(curve) + (rank === 1 ? 0.305 : 0.093) * t
  const lift = rank === 1 ? -0.162 : 0.26
  return [
    s * width,
    2.064 + lift * (1 - cos(curve)) + 0.051 * sin(t * PI) + (fire ? t * 0.081 : 0),
    0.045 - 0.205 * sin(t * PI) + (rank === 1 ? 0.267 : -0.223) * t,
    (0.092 - 0.091 * t) * (1 + 0.043 * sin(t * 18 * PI)),
    0.84 + 0.14 * cos(t * 18 * PI),
  ]
}

export function rigPendants(joint, gaol) {
  for (const s of [-1, 1]) {
    const [x, y, z] = hornSection(s, 0, gaol, 0.774)
    joint('pendant' + s, 'head', x, y - 0.012, z)
  }
}

function mask(g, rank, fire, { trim, plate, gem }) {
  g.bone = 'head'
  const hide = fire ? charcoal : bone
  const edge = fire ? trim : bone
  g.oval(recess, 0, 1.961, 0.036, 0.181, 0.215, 0.195, 18, 12)
  g.shell(
    hide,
    0,
    0,
    [
      [1.971, 0.17, 0.181],
      [2.043, 0.204, 0.209],
      [2.135, 0.182, 0.184],
      [2.21, 0.13, 0.129],
      [2.236, 0.001],
    ],
    24,
  )
  for (const s of [-1, 1]) {
    // Brow ridges sweep across recessed slits into the ram's horns.
    maxilla(g, s, fire, { trim, plate, gem })
    g.cord(
      hide,
      [
        [0, 1.977, 0.237, 0.03],
        [s * 0.09, 2.032, 0.202, 0.039],
        [s * 0.164, 2.061, 0.138, 0.05],
        [s * 0.189, 2.016, 0.023, 0.046],
      ],
      0.05,
      9,
    )
    g.cord(
      edge,
      [
        [s * 0.035, 1.936, 0.228, 0.006],
        [s * 0.132, 1.961, 0.183, 0.026],
        [s * 0.169, 1.972, 0.121, 0.039],
        [s * 0.132, 1.894, 0.15, 0.024],
        [s * 0.063, 1.791, 0.252, 0.001],
      ],
      0.03,
      6,
    )
    const horn = (t) => hornSection(s, rank, fire, t)
    ribbedHorn(g, horn, fire ? plate : hide, trim)
    if (rank === 0) fittings(g, s, fire, horn, { trim, plate })
  }
  g.cord(hide, [
    [0, 2.161, 0.129, 0.064],
    [0, 2.035, 0.219, 0.041],
    [0, 1.932, 0.253, 0.028],
    [0, 1.891, 0.27, 0.002],
  ])
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const flare = 0.039 * i
      g.cord(
        i === 1 ? trim : plate,
        points(10, (t) => [
          side * (0.012 + t * 0.179),
          2.019 + flare + (0.067 - 0.017 * i) * sin(t * PI * 0.87),
          0.235 - 0.062 * flare - 0.132 * t * t,
          0.003 + 0.008 * sin(t * PI),
        ]),
        0.006,
        5,
      )
    }
  }
  g.oval(trim, 0, 2.116, 0.209, 0.055, 0.104, 0.031, 10, 5)
  g.oval([gem[0], 0.058, 0.76], 0, 2.116, 0.248, 0.022, 0.055, 0.022, 7, 4)
  if (rank === 2) {
    for (let i = 0; i < 13; i++) {
      const a = (i * tau) / 13
      const rise = 0.22 + 0.12 * cos(a) ** 2 + 0.11 * cos(5 * a)
      g.cord(
        trim,
        [
          [0.196 * sin(a), 2.026, 0.209 * cos(a), 0.041],
          [0.215 * sin(a), 2.183, 0.217 * cos(a), 0.06],
          [0.264 * sin(a), 2.183 + rise, 0.269 * cos(a), 0.001],
        ],
        0.04,
        4,
      )
      g.oval(gem, 0.22 * sin(a), 2.189, 0.247 * cos(a), 0.016, 0.051, 0.019, 5, 2)
    }
  }
  for (const jaw of [false, true]) {
    g.bone = jaw ? 'jaw' : 'head'
    if (jaw) g.oval(plate, 0, 1.797, 0.192, 0.111, 0.058, 0.105, 13, 6)
    const gum = [fire ? 0x592620 : 0x473035, 0.05, -7]
    g.cord(
      gum,
      points(23, (t) => {
        const x = 2 * t - 1
        return [x * 0.096, jaw ? 1.82 : 1.923, 0.235 - 0.052 * x * x, 0.021 + 0.004 * cos(t * PI * 18)]
      }),
      0.014,
      7,
    )
    for (let i = -5; i <= 5; i++) {
      const sign = jaw ? 1 : -1
      const x = 0.016 * i,
        y = jaw ? 1.825 : 1.923,
        z = 0.242 - 0.045 * (i / 5) ** 2
      g.cord(
        bone,
        [
          [x, y, z, 0.011],
          [x, y + sign * 0.011, z + 0.01, 0.012],
          [x, y + sign * 0.024, z + 0.012, 0.008],
          [x * 0.89, y + sign * (abs(i) === 4 ? 0.081 : 0.045 + 0.01 * cos(i * 3)), z, 0.001],
        ],
        0.01,
        5,
      )
    }
  }
}

function sail(g, s, rank, fire, { gem, plate, trim, cloth }) {
  g.bone = 'fin' + s
  const n = rank === 0 ? 4 : rank === 1 ? 6 : 9
  const span = rank === 0 ? 0.98 : rank === 1 ? 1.31 : 1.57
  const spar = (u, v) => {
    const a = 0.28 + u * (rank === 2 ? 2.36 : 2.08)
    const d = span * (1 - 0.29 * u + 0.062 * sin(31 * u))
    return [
      s * (0.193 + sin(a) * d * v + 0.127 * sin(PI * v)),
      1.565 + v * (0.27 + d * cos(a)) + 0.298 * sin(PI * v),
      -0.189 - 0.565 * v - 0.21 * sin(PI * v) + 0.163 * u,
    ]
  }
  for (let i = 0; i < n; i++) {
    const u = i / n
    const strut = (t) => spar(u, t)
    g.cord(
      fire ? trim : bone,
      points(12, (t) => [...strut(t), 0.065 * (1 - t) ** 0.78 + 0.001, 0.72 + 0.37 * t]),
      0.04,
      6,
    )
    if (i % 2 === 0) g.oval(trim, ...strut(0.52), 0.064, 0.062, 0.054, 7, 5)
    const vane = (k, t, raise = 0) => {
      const v = t * (0.979 - (fire ? 0.29 : 0.159) * sin(PI * k) ** 0.57)
      const [x, y, z] = spar(u + k / n, v)
      const seam = sin(PI * k)
      const rut = sin(31 * k + v * 1.6)
      return [
        x,
        y,
        z + (fire ? 0.14 : -0.07) * seam * v + 0.007 * rut + raise,
        0.34 + 0.41 * t + 0.27 * seam + 0.065 * rut,
      ]
    }
    g.grid(fire ? plate : cloth, 9, 10, (k, t) => vane(k, t))
    g.grid(gem, 9, 1, (k, t) => vane(k, 0.937 + 0.034 * t, 0.004))
    g.grid(fire ? charcoal : plate, 9, 1, (k, t) => vane(k, 0.972 + 0.028 * t, 0.005))
    for (const k of [0.31, 0.72]) {
      g.cord(
        fire ? trim : plate,
        points(7, (t) => [...vane(k, 0.42 + 0.48 * t, 0.008).slice(0, 3), 0.002 + 0.006 * t]),
        0.004,
        4,
      )
    }
  }
  g.cord(
    fire ? trim : bone,
    points(11, (t) => [...spar(1, t), 0.042 * (1 - t) + 0.001]),
  )
}

function polearm(g, rank, fire, { trim, plate, gem }) {
  g.bone = 'hand1'
  const x = 0.346,
    z = 0.1
  g.shell(charcoal, x, z, [
    [-0.13, 0.004],
    [-0.07, 0.041],
    [1.83, 0.043],
    [1.915, 0.087],
    [2.14, 0.001],
  ])
  for (const y of [0.041, 0.167, 0.48, 0.86, 1.089, 1.315, 1.56, 1.76, 1.806])
    g.shell(
      trim,
      x,
      z,
      [
        [y, 0.041],
        [y + 0.021, 0.055],
        [y + 0.037, 0.042],
      ],
      9,
    )
  g.oval(trim, x, 1.99, z, 0.136, 0.199, 0.127, 8, 4)
  g.oval(gem, x, 1.99, z + 0.108, 0.076, 0.124, 0.057, 7, 3)
  for (const s of [-1, 1]) {
    if (rank === 1) {
      // A one-sided reaping hook with a narrow counterweight.
      const k = s === 1 ? 1 : 0.45
      const blade = (u, v) => {
        const lift = 0.168 * sin(u * PI)
        return [
          x + s * k * (0.026 + 0.85 * u),
          1.964 + lift - k * u ** 3 * 0.49 + (0.252 - 0.249 * u) * v,
          z + 0.132 * (1 - u) * sin(v * PI),
          0.45 + 0.53 * v,
        ]
      }
      g.grid(plate, 18, 6, blade)
      g.grid(gem, 18, 1, (u, v) => blade(u, v * 0.135))
      g.cord(
        trim,
        points(12, (t) => [...blade(t, 1).slice(0, 3), 0.038 * (1 - t) + 0.001]),
      )
    } else {
      const r = rank === 2 ? 0.342 : 0.176
      const blade = (t) => [x + s * (0.031 + r * sin(2.94 * t)), 1.662 + 0.76 * t, z + 0.04 * sin(t * PI)]
      g.cord(
        plate,
        points(19, (t) => [...blade(t), 0.007 + 0.065 * sin(t * PI) ** 0.7]),
        0.046,
        6,
      )
      g.cord(
        gem,
        points(19, (t) => {
          const [a, b, c] = blade(t)
          return [a, b, c + 0.054 * sin(t * PI), 0.002 + 0.016 * sin(t * PI)]
        }),
      )
      for (const t of [0.44, 0.61, 0.77]) {
        const [a, b, c] = blade(t)
        g.cord(trim, [
          [a, b, c, 0.059],
          [a + s * 0.106, b + 0.082, c, 0.041],
          [a + s * 0.16, b + 0.236, c - 0.06, 0.001],
        ])
      }
      g.cord(
        fire ? trim : rim,
        [
          [x, 2.23, z, 0.077],
          [x, 2.457, z, 0.067],
          [x, 2.77, z, 0.002],
        ],
        0.028,
        4,
      )
    }
  }
}

// Keep the elbow lining inside the overlapping pauldron. A turned
// rim, a recessed channel and a set of raised bosses hold at distance.
function plateSleeve(g, s, { plate, trim, cloth }) {
  g.bone = 'arm' + s
  const cuff = (u, v, d = 0) => {
    const a = tau * u
    const r = 0.093 + v * 0.038 + 0.026 * sin(PI * v) + d + 0.007 * cos(a * 12)
    return [
      s * 0.318 + r * sin(a),
      1.305 + 0.249 * v + 0.017 * sin(a * 3 + v),
      r * 1.11 * cos(a),
      0.67 + 0.16 * cos(a * 12) + 0.13 * v,
    ]
  }
  g.grid(cloth, 24, 8, (u, v) => cuff(u, v), true)
  g.grid(plate, 24, 4, (u, v) => cuff(u, 0.046 + 0.341 * v, 0.008), true)
  for (const h of [0.061, 0.342])
    g.grid(trim, 24, 2, (u, v) => cuff(u, h + 0.043 * v, 0.012 + 0.003 * sin(v * PI)), true)
  for (let i = 0; i < 8; i++) {
    g.oval(trim, ...cuff(i / 8, 0.204, 0.009).slice(0, 3), 0.011, 0.012, 0.011, 5, 3)
  }
  g.bone = 'elbow' + s
  g.shell(
    plate,
    s * 0.327,
    0,
    [
      [1.231, 0.096, 0.114, 0, 0.017],
      [1.271, 0.111, 0.117, 0, 0.009],
      [1.327, 0.102, 0.109],
      [1.36, 0.086],
    ],
    18,
  )
  g.bone = 'hand' + s
  for (let j = 0; j < 4; j++) {
    const band = (u, v, d = 0) => {
      const a = 3.246 * u - 0.523
      const r = 0.071 + (1 - v) * 0.004 + 0.006 * sin(PI * v) + d - 0.002 * j
      return [
        s * (0.346 + r * cos(a)),
        1.015 - 0.033 * (j + v) + 0.008 * sin(PI * u),
        0.095 + r * sin(a),
        0.59 + 0.34 * v,
      ]
    }
    g.grid(plate, 11, 3, (u, v) => band(u, v))
    g.grid(trim, 11, 1, (u, v) => band(u, 0.18 * v, 0.004))
  }
}

// A captive luminous core. The claws and recessed bezel are part of
// the breastplate rather than another emissive draw.
function relicClasp(g, rank, { plate, trim }) {
  const edge = (t, r, d = 0) => [0.089 * r * sin(t), 1.485 + 0.156 * r * cos(t), 0.354 - 0.025 * r * r + d]
  for (const [m, r, w] of [
    [plate, 1.24, 0.012],
    [trim, 1.09, 0.007],
    [trim, 0.85, 0.006],
  ]) {
    g.cord(
      m,
      points(28, (t) => edge(t * tau, r)),
      w,
      5,
    )
  }
  const count = 8 + 2 * rank
  for (let j = 0; j < count; j++) {
    const a = (j * tau) / count
    g.cord(
      j % 2 ? trim : plate,
      [
        [...edge(a, 1.32, -0.009), 0.008],
        [...edge(a, 1.097, 0.007), 0.021],
        [...edge(a + 0.155, 0.716, 0.023), 0.011],
        [...edge(a + 0.212, 0.39, 0.027), 0.001],
      ],
      0.007,
      5,
    )
    g.oval(trim, ...edge(a, 1.12, 0.027), 0.007, 0.008, 0.009, 5, 3)
  }
}

export function* abyssSuit(g, index) {
  const palette = underCourt[index],
    { plate, trim, gem } = palette
  const fire = index >= 3,
    rank = index % 3
  mask(g, rank, fire, palette)
  yield
  polearm(g, rank, fire, palette)
  if (index === 1 || index === 2) orchardFittings(g, index === 1, palette)
  for (const s of [-1, 1]) {
    yield
    sail(g, s, rank, fire, palette)
    yield
    plateSleeve(g, s, palette)
    yield
    g.bone = 'spine'
    for (let i = 0; i < 5; i++) {
      const lo = 1.272 + 0.058 * i
      const rib = (u) => [
        s * (0.014 + 0.281 * u),
        lo + 0.12 * u + 0.021 * sin(u * PI),
        0.221 - 0.115 * u * u + 0.007 * i,
      ]
      g.cord(
        fire ? plate : bone,
        points(9, (t) => [...rib(t), 0.011 + 0.033 * sin(t * PI)]),
        0.031,
        7,
      )
      g.cord(
        i === 3 ? gem : trim,
        points(9, (t) => {
          const [x, y, z] = rib(t)
          return [x, y, z + 0.016 + 0.031 * sin(t * PI), 0.004 + 0.005 * sin(t * PI)]
        }),
      )
    }
    g.bone = 'knee' + s
    for (let i = 0; i < 3; i++) {
      const y = 0.18 + 0.115 * i
      g.cord(plate, [
        [s * 0.149, y, 0.086, 0.05],
        [s * 0.213, y + 0.086, 0.1, 0.049],
        [s * 0.317, y + 0.23, 0.04, 0.003],
      ])
    }
  }
  g.bone = 'spine'
  g.oval(trim, 0, 1.485, 0.243, 0.132, 0.224, 0.091, 10, 5)
  g.oval(charcoal, 0, 1.485, 0.289, 0.109, 0.187, 0.066, 10, 5)
  g.oval([gem[0], 0.13, 0.86], 0, 1.485, 0.328, 0.055, 0.135, 0.046, 12, 7)
  if (index !== 4) relicClasp(g, rank, palette)
  g.bone = 'hand-1'
  for (let i = -2; i <= 2; i++) {
    // The existing digit hinge curls the distal phalanges. An opposing
    // thumb and progressively shorter little finger break the rake shape.
    const thumb = i === 2
    const radius = thumb ? 0.023 : 0.019
    const length = thumb ? 0.144 : 0.194 - 0.011 * i * i
    const spread = thumb ? 0.126 : 0.05 * i
    const claw = (t) => {
      const x = -0.344 + 0.028 * i * (1 - t) + spread * t + 0.023 * sin(PI * t)
      const y = 1.006 - length * sin(1.63 * t) - 0.023 * t
      const z = 0.107 + (thumb ? 0.098 : 0.159) * t + 0.025 * t * t
      const r = radius * (0.68 + 0.29 * cos(2 * t) + 0.23 * cos(4 * PI * t)) * (1 - t ** 6)
      const blend = Math.min(1, 2.1 * t)
      return [x, y, z, Math.max(0.0007, r), 0.64 + 0.21 * t, ['hand-1', 'digits-1', blend]]
    }
    g.cord(fire ? trim : bone, points(12, claw), 0.018, 7)
    for (const h of [0.24, 0.58]) {
      g.cord(
        plate,
        points(4, (v) => {
          const p = claw(h + 0.104 * v)
          p[3] += 0.0039 + 0.001 * sin(v * PI)
          return p
        }),
        0.012,
        7,
      )
    }
  }
  yield
  if (index === 4) inaraFittings(g, palette)
  if (index === 4 || index === 5) starFittings(g, index === 4, palette)
}
