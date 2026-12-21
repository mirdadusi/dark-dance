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
    g.oval(gem, s * 0.074, 1.983, 0.215, 0.046, 0.012, 0.01, 12, 4, s * 0.28)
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
    const horn = (t) => {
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
    g.cord(fire ? plate : hide, points(27, horn), 0.08, 8)
    for (const j of [0.13, 0.21, 0.48]) {
      g.cord(
        trim,
        points(3, (v) => {
          const [x, y, z, r] = horn(j + 0.041 * v)
          return [x, y, z, r + 0.004 + 0.008 * sin(v * PI)]
        }),
        0.03,
        8,
      )
    }
    if (rank === 0)
      for (const j of [0.28, 0.47, 0.69]) {
        const [x, y, z] = horn(j)
        g.cord(edge, [
          [x, y, z, 0.041],
          [x - s * 0.03, y + 0.126, z, 0.023],
          [x + s * 0.042, y + 0.25, z - 0.049, 0.001],
        ])
      }
  }
  g.cord(hide, [
    [0, 2.161, 0.129, 0.064],
    [0, 2.035, 0.219, 0.041],
    [0, 1.932, 0.253, 0.028],
    [0, 1.891, 0.27, 0.002],
  ])
  g.oval(trim, 0, 2.116, 0.209, 0.055, 0.104, 0.031, 6, 3)
  g.oval(gem, 0, 2.116, 0.238, 0.024, 0.061, 0.013, 5, 3)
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
    for (let i = -5; i <= 5; i++) {
      const sign = jaw ? 1 : -1
      const x = 0.016 * i,
        y = jaw ? 1.825 : 1.923,
        z = 0.242 - 0.045 * (i / 5) ** 2
      g.cord(
        bone,
        [
          [x, y, z, 0.011],
          [x, y + sign * 0.021, z + 0.006, 0.009],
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

export function abyssSuit(g, index) {
  const palette = underCourt[index],
    { plate, trim, gem } = palette
  const fire = index >= 3,
    rank = index % 3
  mask(g, rank, fire, palette)
  polearm(g, rank, fire, palette)
  for (const s of [-1, 1]) {
    sail(g, s, rank, fire, palette)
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
  g.oval(gem, 0, 1.485, 0.328, 0.055, 0.135, 0.046, 8, 5)
  g.bone = 'hand-1'
  for (let i = -2; i <= 2; i++) {
    g.cord(
      fire ? trim : bone,
      [
        [-0.346 + 0.03 * i, 0.99, 0.106, 0.024],
        [-0.346 + 0.057 * i, 0.91, 0.168, 0.026],
        [-0.346 + 0.065 * i, 0.82, 0.238, 0.019],
        [-0.346 + 0.041 * i, 0.79, 0.313, 0.001],
      ],
      0.025,
      7,
    )
  }
  if (index === 4) inaraFittings(g, palette)
}
