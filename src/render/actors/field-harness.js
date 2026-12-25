// Dark iron, temper colour and brown-blackened steel differ most on the
// exposed bevels. Bake these surfaces in the suit once, never during a strike.
const { PI, sin, cos, abs, max, min } = Math
const tau = PI * 2
const path = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i))
const bronze = [0xbe8d53, 0.54]
const burnished = [0xd6c197, 0.54]
const dark = [0x2d2726, 0.4]
const steel = [0x697077, 0.56]
const edge = [0xc0c6cf, 0.59]
const iron = [0x38393d, 0.52]
const hide = [0x522c22, 0.037, -1]
const umber = [0x291716, 0.03, -1]
const horn = [0x89654b, 0.04, -4]

function armingSword(g, gem) {
  g.bone = 'hand1'
  const x = 0.346,
    z = 0.099
  // Rising centre ridge between two shallow fullers. The cutting bevel is
  // a separate strip so that its thin reflection survives rotation.
  for (const s of [-1, 1]) {
    for (const face of [-1, 1]) {
      const blade = (u, v) => {
        const taper = 1 - max(0, (v - 0.79) / 0.21)
        const width = (0.061 - 0.023 * v + 0.019 * max(0, 1 - v * 8)) * taper
        const rise = (0.021 - 0.007 * cos((u - 0.4) * tau) - 0.006 * u) * min(1, (1 - u) * 6)
        return [
          x + s * u * width,
          1.115 + 1.244 * v,
          z + face * rise * taper,
          0.91 + 0.29 * cos(u * 6) + 0.28 * v,
        ]
      }
      g.grid([0x93989b, 0.49], 6, 9, (u, v) => blade(u * 0.84, v))
      g.grid(edge, 1, 9, (u, v) => blade(0.84 + 0.16 * u, v))
    }
    const quillon = (t) => [
      x + s * 0.228 * t,
      1.128 - 0.045 * sin(t * PI) + 0.061 * t * t,
      z,
      0.027 - 0.016 * sin(t * PI),
      0.64 + 0.32 * t,
    ]
    g.cord(bronze, path(8, quillon), 0.016, 7)
    g.oval(burnished, ...quillon(1).slice(0, 3), 0.019, 0.034, 0.023, 7, 3, -s * 0.54)
    for (let j = 0; j < 4; j++) {
      const y = 1.179 + 0.069 * j
      g.cord(
        burnished,
        [
          [x, y, 0.126, 0.003],
          [x + 0.024 * s, y + 0.031, 0.12, 0.004],
          [x + 0.027 * s, y + 0.047, 0.121, 0.001],
        ],
        0.004,
        4,
      )
    }
  }
  g.oval(dark, x, 1.124, 0.115, 0.057, 0.061, 0.033, 9, 4)
  g.oval(bronze, x, 1.13, 0.14, 0.037, 0.043, 0.018, 8, 3)
  g.oval(gem, x, 1.13, 0.154, 0.013, 0.024, 0.008, 7, 3)
  g.shell(
    umber,
    x,
    z,
    [
      [0.824, 0.025],
      [0.894, 0.032],
      [1.113, 0.029],
    ],
    10,
  )
  g.cord(
    hide,
    path(54, (t) => [x + sin(t * tau * 9) * 0.031, 0.842 + t * 0.256, z + 0.031 * cos(t * tau * 9)]),
    0.006,
    4,
  )
  g.oval(bronze, x, 0.798, z, 0.058, 0.056, 0.039, 9, 4)
  g.oval(iron, x, 0.798, z + 0.032, 0.031, 0.033, 0.016, 8, 3)
}

// A dished heater with a turned steel rim, two inner straps and a feathered
// bronze charge. The grip and sword are both in the animated hand frames.
export function fieldArms(g, gem) {
  armingSword(g, gem)
  g.bone = 'hand-1'
  const x = -0.346
  const shield = (u, v, d = 0) => {
    const w = 2 * u - 1
    const radius = 0.312 * (0.06 + 0.94 * (1 - (1 - v) ** 3.65))
    const dx = w * radius
    const crease = 0.025 * max(0, 1 - abs(w) * 6) ** 2
    return [
      x + dx,
      0.479 + v * 0.977 - abs(w) ** 2 * 0.038 + 0.024 * cos(PI * w) * v ** 5,
      0.249 - dx * dx * 1.18 + crease + 0.028 * sin(PI * v) + d,
      0.54 + 0.39 * v + 0.043 * sin(u * 49) + 0.13 * cos(v * 5.7),
    ]
  }
  g.grid([0x354152, 0.48], 12, 11, (u, v) => shield(u, v))
  for (const s of [-1, 1]) {
    const rim = (u, v, d) => shield(0.5 + s * (0.501 - 0.047 * u), v, d)
    g.grid(bronze, 3, 11, (u, v) => rim(u, v, 0.011 + 0.01 * sin(u * PI)))
    g.grid(dark, 1, 11, (u, v) => rim(0, v, 0.012 - 0.031 * u))
    g.grid(burnished, 8, 1, (u, v) => shield(0.5 + 0.5 * s * u, 0.98 + 0.02 * v, 0.008))
    g.cord(
      hide,
      [
        [x + 0.08 * s, 1.184, 0.239],
        [x + 0.05 * s, 1.137, 0.041],
        [x + 0.05 * s, 0.884, 0.04],
        [x + 0.08 * s, 0.823, 0.21],
      ],
      0.015,
    )
    for (let i = 1; i <= 6; i++) {
      const center = rim(0.56, 0.147 * i + 0.059, 0.021)
      g.oval(iron, ...center.slice(0, 3), 0.012, 0.013, 0.011, 5, 3)
    }
    // Each feather rises off the surface before sweeping down the shield.
    for (let j = 0; j < 5; j++) {
      const f = (u, v, d = 0) => {
        const dx = 0.018 + v * (0.234 - 0.024 * j) + 0.019 * sin(PI * v)
        const y =
          1.09 - 0.048 * j + 0.212 * sin(PI * v * 0.8) - (0.12 + 0.022 * j) * v * v + 0.081 * u * sin(PI * v)
        return [x + s * dx, y, 0.305 - 1.42 * dx * dx + 0.027 * sin(u * PI) + d, 0.44 + 0.72 * u - 0.12 * v]
      }
      g.grid(j % 2 ? bronze : burnished, 3, 7, (u, v) => f(u, v))
      g.grid(dark, 1, 7, (u, v) => f(0.45 + 0.042 * u, v, 0.002))
    }
    g.cord(
      bronze,
      [
        [x, 0.566, 0.294, 0.002],
        [x + s * 0.064, 0.862, 0.303, 0.024],
        [x + s * 0.039, 1.005, 0.316, 0.012],
      ],
      0.019,
      5,
    )
    for (let i = 0; i < 3; i++) {
      const y = 1.28 - 0.188 * i
      g.cord(
        i === 0 ? dark : edge,
        [
          [x + 0.231 * s, y, 0.21, 0.001],
          [x + 0.187 * s, y - 0.042, 0.236, 0.004],
          [x + 0.151 * s, y - 0.067, 0.25, 0.0001],
        ],
        0.002,
        3,
      )
    }
  }
  g.oval(dark, x, 1.009, 0.302, 0.093, 0.132, 0.055, 9, 5)
  g.oval(bronze, x, 1.012, 0.327, 0.072, 0.098, 0.042, 10, 5)
  g.oval(iron, x, 1.019, 0.354, 0.047, 0.072, 0.023, 8, 3)
  g.oval(gem, x, 1.019, 0.372, 0.015, 0.029, 0.008, 7, 3)
}

// The gorget sits on the cuirass independently of the rotating helmet.
function gorget(g) {
  for (let i = 0; i < 3; i++) {
    const plate = (u, v, d = 0) => {
      const a = tau * u
      const front = max(0, cos(a))
      const ridge = 0.022 * front ** 17
      const flute = 0.005 * cos(10 * a)
      const r = 0.311 - 0.029 * i - 0.016 * v + 0.007 * sin(PI * v) + flute + d
      return [
        r * 1.07 * sin(a),
        1.62 + 0.062 * i + 0.078 * v - 0.064 * front ** 7 + 0.061 * sin(a) ** 2,
        (r * 0.89 + ridge) * cos(a),
        0.34 + 0.48 * v + 0.37 * sin(PI * v) + flute * 67,
      ]
    }
    g.grid(i === 1 ? iron : steel, 24, 3, (u, v) => plate(u, v), true)
    g.grid(i === 1 ? edge : bronze, 24, 1, (u, v) => plate(u, 0.047 + v * 0.106, 0.003), true)
    if (i === 2) continue
    for (const a of [0.06, 0.14, 0.86, 0.94]) {
      g.oval(bronze, ...plate(a, 0.29, 0.003).slice(0, 3), 0.008, 0.009, 0.009, 5, 3)
    }
  }
}

// Aged leather bands follow the hood. A broken ivory talisman hangs from
// the clasp, with unequal pointed lengths on the two sides.
function cowl(g, cloth, ghost) {
  for (let j = 0; j < 3; j++) {
    const fold = (u, v, d = 0) => {
      const a = u * tau
      const gather = sin(9 * a + 3 * v + j) * 0.013 + sin(21 * a - 2 * v + j) * 0.005
      const r = 0.293 - 0.027 * j - 0.019 * v + 0.023 * sin(PI * v) + gather + d
      return [
        sin(a) * r * 1.08,
        1.588 + 0.066 * j + 0.112 * v + 0.082 * sin(a) ** 2 + 0.057 * sin(a + 0.68 * j) - 0.048 * cos(a),
        cos(a) * r * 0.9,
        0.4 + gather * 11 + 0.49 * sin(PI * v) + 0.19 * v,
      ]
    }
    g.grid(j === 1 ? umber : cloth, 32, 5, (u, v) => fold(u, v), true)
    g.grid(j === 1 ? bronze : hide, 32, 1, (u, v) => fold(u, 0.16 + 0.043 * v, 0.005), true)
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < (ghost ? 4 : 8); j++) {
      const root = 0.107 + 0.026 * j
      const len = 0.106 + 0.101 * (0.5 + 0.5 * cos(j * 5.21 + s))
      if (ghost) {
        g.cord(
          horn,
          [
            [s * root, 1.67, 0.184, 0.023, 0.34],
            [s * (root + 0.075), 1.72, 0.208, 0.018, 0.63],
            [s * (root + 0.12), 1.78, 0.16, 0.012, 0.78],
            [s * (root + 0.13), 1.82 + len * 0.49, 0.04, 0.0007, 1.32],
          ],
          0.011,
          6,
        )
      } else {
        g.grid(j % 2 ? hide : [0x493227, 0.035, -3], 3, 6, (u, v) => {
          const w = (2 * u - 1) * (1 - v)
          return [
            s * (root + 0.036 * w + 0.08 * v),
            1.679 + (0.042 * j) / 8 - len * v,
            0.242 - (0.105 * j) / 8 + 0.047 * sin(PI * v) + 0.016 * cos(w * 2.7),
            0.33 + 0.68 * v + 0.21 * cos(w * 3),
          ]
        })
      }
    }
  }
}

export function fieldCollar(g, cloth, armored, ghost) {
  g.bone = 'spine'
  if (armored) gorget(g)
  else cowl(g, cloth, ghost)
}

// The same damaged spots are present in every pose. Oxidation accumulates
// in the hollows, and old ivory yellows strongest near the root of a tine.
export function weatherSuit(g, first = 0, end = g.vertexCount) {
  const { xyz, paint, finish } = g
  for (let i = first * 3, j = first * 4; i < end * 3; i += 3, j += 4) {
    const code = finish[j + 1]
    if (code > 0) continue
    const x = xyz[i],
      y = xyz[i + 1],
      z = xyz[i + 2]
    const dirt =
      0.5 +
      0.24 * sin(x * 34 + y * 23 + z * 28) +
      0.17 * sin(x * 56 - y * 84 + z * 98) +
      0.09 * cos(x * 138 + y * 116)
    const bone = code === -4
    const metal = finish[j] > 0.3
    const patina = dirt * dirt * (bone ? 0.74 : metal ? 0.5 : 0.43)
    const buried = max(0, 0.84 - y * 1.56)
    const light = 1 - 0.55 * buried
    paint[i] *= light * (1 - patina * 0.57)
    paint[i + 1] *= light * (1 - patina * 0.94)
    paint[i + 2] *= light * (1 - patina * (bone ? 1.19 : 1.04))
  }
}
