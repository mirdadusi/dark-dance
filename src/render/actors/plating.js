// Details are lofted directly onto the skinned robe. Keep the outlines
// readable from behind, where the camera spends most of a journey.
const { PI, sin, cos, abs } = Math
const tau = 2 * PI
const leather = [0x4a2d21, 0.038, -1],
  welt = [0x906049, 0.04, -1]
const bronze = [0x97683c, 0.45],
  gold = [0xe9b86a, 0.53],
  steel = [0xa8bec5, 0.54]
const black = [0x201c20, 0.38],
  charcoal = [0x332021, 0.041, -1]
const path = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i))

// A rounded welt, raised heel, two crossed straps and segmented toe plates.
export function sabaton(g, s, plate, trim, armor) {
  const x = s * 0.154
  const toe = armor ? plate : leather
  function section(y, z, r, d, tone = 1) {
    return [y, r, d, 0, z, tone]
  }
  const last = (p, a) => {
    p[0] += 0.009 * s * cos(a)
    p[1] += Math.max(0, cos(a)) ** 4 * 0.012
    return p
  }
  g.shell(
    [0x1b1416, 0.033, -1],
    x,
    0,
    [
      section(0.009, 0.059, 0.084, 0.162, 0.52),
      section(0.019, 0.059, 0.091, 0.166),
      section(0.04, 0.059, 0.091, 0.166),
      section(0.049, 0.059, 0.088, 0.16),
    ],
    18,
    last,
  )
  g.shell(welt, x, 0, [section(0.029, 0.059, 0.092, 0.167), section(0.038, 0.059, 0.092, 0.167)], 18, last)
  g.shell(
    charcoal,
    x,
    0,
    [
      section(0.04, 0.059, 0.089, 0.16),
      section(0.082, 0.056, 0.091, 0.157),
      section(0.129, 0.017, 0.081, 0.114),
      section(0.16, 0, 0.076, 0.098),
      section(0.186, 0, 0.073, 0.083),
    ],
    18,
    last,
  )
  g.shell(
    black,
    x,
    -0.042,
    [
      [0.001, 0.079, 0.065],
      [0.023, 0.081, 0.066],
    ],
    12,
  )
  for (let i = 0; i < 3; i++) {
    const flap = (u, v, d = 0) => {
      const a = (u - 0.5) * PI
      const r = 0.089 + d
      return [
        x + s * 0.008 + r * sin(a),
        0.044 + (0.094 - 0.014 * i - 0.014 * v + d) * cos(a),
        0.062 + 0.048 * i + 0.061 * v + 0.018 * cos(a),
        0.68 + 0.19 * cos(a) + 0.21 * v,
      ]
    }
    g.grid(toe, 12, 4, (u, v) => flap(u, v))
    g.grid(i === 2 && armor ? trim : welt, 12, 1, (u, v) => flap(u, 0.84 + v * 0.16, 0.002))
  }
  for (const k of [-1, 1]) {
    const strap = (u, v, d = 0) => {
      const a = (u - 0.5) * PI
      return [
        x + (0.089 + d) * sin(a),
        0.135 + 0.021 * v + 0.034 * k * sin(a),
        0.006 + (0.113 + d) * cos(a),
        0.78 + 0.22 * v,
      ]
    }
    g.grid(leather, 12, 2, (u, v) => strap(u, v))
    g.oval(trim, x + s * 0.082, 0.151 + k * 0.026, 0.047, 0.012, 0.014, 0.013, 6, 3)
  }
}

function fur(g, s, tier) {
  g.bone = 'spine'
  // Long guard hairs give a ragged silhouette over the dense wool collar.
  const coat = tier === 0 ? 0x503b30 : tier === 1 ? 0x312c29 : 0x554843
  const shade = tier === 0 ? 0x8c7960 : tier === 1 ? 0x655a54 : 0xa79784
  for (let i = 0; i < 44; i++) {
    const a = 0.49 + (i % 22) * 0.113 + 0.031 * sin(i * 83)
    const outer = i > 21
    const dye = [i % 5 === 1 ? shade : coat, 0.042, -3]
    const x = s * (0.332 + 0.031 * outer) * sin(a),
      y = 1.752 + 0.038 * sin(a) + 0.019 * sin(i * 36) - 0.041 * outer,
      z = 0.239 * cos(a)
    const broad = 0.021 + 0.01 * sin(i * 735)
    const h = 0.078 + 0.038 * cos(i * 9.3) + 0.023 * outer
    const sweep = 0.086 + 0.05 * (1 - cos(a)) + 0.042 * sin(5 * i)
    g.cord(
      dye,
      [
        [x * 0.81, y - 0.065, z * 0.86, 0.019],
        [x, y, z, broad, 0.72],
        [x + s * sin(a) * sweep * 0.48, y - 0.021, z + 0.026 * cos(a), 0.019, 1.1],
        [x + s * sin(a) * sweep * 0.77, y - h * 0.51, z + 0.043 * cos(a), 0.011, 0.72],
        [x + s * sin(a) * sweep + 0.029 * cos(i * 79), y - h, z + 0.061 * cos(a) - 0.014, 0.001, 0.54],
      ],
      0.026,
      5,
    )
    // Long and short hairs share the same root. Their curve separates
    // above the undercoat and tapers irregularly over the pauldron.
    for (let k = 0; k < 2; k++) {
      const bend = sin(i * 18.4 + k * 3.1)
      const length = 0.88 + 0.35 * sin(i * 27.3 + k * 4) + 0.21 * k
      g.cord(
        [k && i % 3 ? shade : coat, 0.039, -8],
        path(5, (t) => [
          x + s * sin(a) * sweep * length * t + 0.014 * bend * sin(PI * t),
          y + 0.029 * sin(PI * t) - h * length * t * t + 0.011 * bend,
          z + 0.052 * cos(a) * t + 0.019 * bend + 0.006 * sin(7 * t + i),
          0.00039 + (0.006 + 0.003 * sin(i * 68)) * sin(PI * t) ** 0.52,
          0.57 + 0.4 * sin(PI * t),
        ]),
        0.002,
        4,
      )
    }
  }
}

function lamellar(g, s, tier, plate, trim, gem) {
  g.bone = 'arm' + s
  const deep = tier >= 4
  const n = deep ? 4 : 3
  for (let row = 0; row < n; row++) {
    for (let i = 0; i < 5; i++) {
      const phi = (i - 2) * 0.57 + 0.137 * (row % 2)
      const scale = (u, v, d = 0) => {
        const w = u * 2 - 1
        const a = phi + 0.33 * w * (1 - 0.746 * (1 - v) ** 3)
        const crest = 0.008 * (1 - abs(w)) ** 4
        const r = 0.163 + 0.011 * row + 0.018 * sin(PI * v) + 0.012 * (1 - w * w) + crest + d
        return [
          s * (0.318 + cos(a) * r),
          1.389 +
            0.076 * row +
            v * 0.132 +
            0.031 * cos(a) +
            0.036 * w * w -
            0.016 * (1 - abs(w)) ** 3 * (1 - v),
          0.008 + 1.16 * r * sin(a),
          0.67 + 0.26 * v + 0.34 * (1 - abs(w)),
        ]
      }
      g.grid((row + i) % 3 ? plate : black, 6, 4, (u, v) => scale(u, v))
      g.grid(trim, 6, 1, (u, v) => scale(u, 0.07 + 0.063 * v, 0.002))
      if (row === n - 1 && i % 2 === 0)
        g.grid(gem, 1, 3, (u, v) => scale(0.455 + 0.09 * u, 0.14 + 0.72 * v, 0.003))
    }
  }
}

// Wrap each upper edge back around the lining so a high camera never sees
// through the overlapping folds. Embroidery lies on that same surface.
export function neckWrap(g, cloth, trim, gem, mage) {
  const count = mage ? 52 : 32
  for (let i = 0; i < 3; i++) {
    const fold = (u, v, d = 0) => {
      const a = u * tau
      const roll = Math.max(0, v - 0.84) / 0.16
      const r =
        0.259 -
        i * 0.027 +
        0.011 * sin(a * 7 + i * 0.89) +
        0.018 * sin(v * PI) -
        0.062 * roll * roll +
        d +
        0.004 * sin(a * 13 + 0.7 * i + v * 2.4) * sin(v * PI)
      const back = 0.086 * Math.max(-cos(a), 0) ** 3
      return [
        sin(a) * r * 1.14,
        1.65 +
          0.045 * i +
          v * 0.085 -
          0.017 * roll ** 2 +
          0.026 * sin(a + i * 0.79) +
          0.051 * sin(a) ** 2 -
          back -
          0.019 * cos(a * 3 + 0.12 * i) -
          (mage ? 0.037 * Math.max(cos(a), 0) : 0),
        cos(a) * (r * 0.87 + back),
        0.31 + 0.63 * sin(v * PI * 0.67) - 0.41 * roll,
      ]
    }
    g.grid(cloth, count, mage ? 9 : 6, (u, v) => fold(u, v), true)
    if (i === 0) g.grid(trim, count, 1, (u, v) => fold(u, 0.07 + 0.105 * v, 0.005), true)
    if (!mage) continue
    // Double row of couching along the seam, one woven diamond per fold.
    g.grid(i === 1 ? bronze : trim, count, 1, (u, v) => fold(u, 0.693 + 0.033 * v, 0.002), true)
    if (i !== 2) continue
    for (const side of [-1, 1]) {
      g.grid(
        trim,
        128,
        1,
        (u, v) => fold(u, 0.572 + 0.031 * v + side * 0.079 * sin(29 * tau * u), 0.003),
        true,
      )
    }
  }
  g.oval(trim, 0, 1.65, 0.213, 0.069, 0.086, 0.041, 8, 3)
  g.oval(gem, 0, 1.65, 0.247, 0.037, 0.058, 0.02, 6, 3)
  if (mage) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * tau
      g.oval(i % 2 ? bronze : trim, 0.042 * sin(a), 1.65 + 0.06 * cos(a), 0.242, 0.009, 0.009, 0.011, 5, 3)
    }
  }
}

// A fitted leather liner connects the raised metal circlet to the hair.
// Both follow the crown's existing three-lobed profile in head space.
export function crownBand(a, v, relief = 0) {
  const radius = 0.168 + relief
  return [
    radius * sin(a),
    2.094 - 0.022 * cos(3 * a) + 0.039 * v,
    (radius + 0.025) * cos(a) - 0.012,
    0.48 + 0.42 * v,
  ]
}

// The outer locks flatten only where a rigid crown bears on the hair.
// Bake the weights once for each head, not once per outfit. A worn comb
// scales its cross-section to 60%, so a linear blend by w shortens the
// strand radius by exactly 40% * w. Leave the mobile plaits independent.
export function fitCrown(g) {
  const head = g.boneNames.indexOf('head')
  const comb = g.boneNames.indexOf('comb')
  for (let i = 0, j = 0; i < g.vertexCount * 3; i += 3, j += 4) {
    if (g.finish[j + 1] !== -8 || g.joints[j] !== head || g.weights[j] !== 1) continue
    const y = g.xyz[i + 1]
    if (y < 1.99 || y > 2.196) continue
    const x = g.xyz[i],
      z = g.xyz[i + 2] + 0.012
    const radius = Math.hypot(x / 0.161, z / 0.186)
    if (radius <= 1) continue
    const angle = Math.atan2(x / 0.161, z / 0.186)
    const base = 2.094 - 0.022 * cos(3 * angle)
    const mask = Math.min(1, (y - base + 0.092) / 0.044, (base + 0.095 - y) / 0.036)
    if (mask <= 0) continue
    const w = Math.min(1, (radius - 1) / (0.4 * radius)) * mask
    g.joints[j + 1] = comb
    g.weights[j] = 1 - w
    g.weights[j + 1] = w
  }
}

function circlet(g, tier, plate, trim) {
  g.bone = 'head'
  const band = (u, v, d = 0) => crownBand(tau * u, v, d)
  g.grid(leather, 48, 1, (u, v) => band(u, 0.16, -0.052 * v), true)
  g.grid(tier === 5 ? plate : black, 48, 4, (u, v) => band(u, v, 0.004 * sin(v * PI)), true)
  g.grid(trim, 48, 1, (u, v) => band(u, 0.82 + v * 0.18, 0.004), true)
  for (const side of [-1, 1]) {
    g.grid(trim, 96, 1, (u, v) => band(u, 0.526 + 0.067 * v + side * 0.135 * cos(17 * tau * u), 0.005), true)
  }
  for (let i = 0; i < 17; i++) {
    const [x, y, z] = band(i / 17, 0.535, 0.006)
    g.oval(tier === 4 ? steel : bronze, x, y, z, 0.008, 0.009, 0.008, 5, 3)
  }
}

export function tailored(g, tier, plate, trim, gem) {
  if (tier >= 4) circlet(g, tier, plate, trim)
  for (const s of [-1, 1]) {
    if (tier === 0 || tier === 1 || tier === 3) fur(g, s, tier)
    if (tier === 1 || tier === 2 || tier >= 4) lamellar(g, s, tier, plate, trim, gem)
    g.bone = 'spine'
    const strap = (u, v, d = 0) => {
      return [
        s * (0.073 + 0.124 * v + (u - 0.5) * 0.064),
        1.223 + 0.468 * v - 0.018 * u,
        0.187 + 0.054 * sin(v * PI) - 0.037 * v - 0.018 * u + d,
        0.72 + 0.26 * sin(u * PI),
      ]
    }
    if (tier < 3) {
      g.grid(charcoal, 5, 12, (u, v) => strap(u, v))
      for (const j of [0.08, 0.87]) g.grid(welt, 1, 12, (u, v) => strap(j + 0.056 * u, v, 0.002))
      for (const j of [0.34, 0.44])
        g.cord(
          bronze,
          path(6, (t) => strap(t, j, 0.006).slice(0, 3)),
          0.007,
          5,
        )
      g.cord(
        bronze,
        [[...strap(0.5, 0.31, 0.012).slice(0, 3)], [...strap(0.5, 0.43, 0.012).slice(0, 3)]],
        0.006,
      )
    }
    if (tier === 3) {
      for (let j = 0; j < 7; j++) {
        const a = (j / 6) * 1.02
        const x = s * (0.129 + 0.164 * sin(a)),
          y = 1.426 + 0.168 * (1 - cos(a)),
          z = 0.193 - 0.119 * a * a
        g.oval(steel, x, y, z, 0.009, 0.023, 0.012, 4, 2, -s * a)
      }
    }
  }
}

// A different silhouette above the hand on each of the four village staves.
export function villageStaff(g, x, z, tier, metal) {
  const light = [
    [0x7fdef5, 0.09, 1.4],
    [0xff570f, 0.1, 2.1],
    [0x8eeeff, 0.14, 2.28],
    [0xc49bff, 0.12, 2.11],
  ][tier]
  g.oval(light, x, 2.084, z, 0.049, 0.112, 0.049, 7, 3)
  if (tier === 0 || tier === 1) {
    const bark = tier === 1 ? [0x391b13, 0.037, -1] : [0x674331, 0.046, -1]
    for (const s of [-1, 1]) {
      const trunk = (t) => {
        const a = s * (0.73 + 0.481 * t)
        const w = 0.011 + 0.136 * sin(t * PI * 0.89)
        return [
          x + sin(a) * w,
          1.824 + 0.415 * t + 0.081 * s * t * t,
          z + 0.035 * s * sin(t * PI),
          0.003 + 0.056 * (1 - t) ** 0.7,
        ]
      }
      g.cord(bark, path(13, trunk), 0.045, 9)
      g.cord(
        metal,
        path(39, (t) => {
          const [u, v, w, r] = trunk(0.478 * t)
          const a = t * tau * 4
          return [u + sin(a) * r, v, w + cos(a) * r]
        }),
        0.005,
        4,
      )
      if (tier === 1) {
        const flare = (u, v) => [
          x + s * (0.067 + 0.102 * sin(v * 4.54 + u * 0.36) + 0.131 * v),
          1.832 + 0.547 * v,
          z + 0.051 * (u - 0.5),
          0.72 + 0.57 * v,
        ]
        g.grid(light, 3, 14, flare)
        g.cord(
          metal,
          path(12, (t) => [...flare(1, t).slice(0, 3), 0.028 * (1 - t) + 0.003]),
        )
      }
    }
  } else if (tier === 2) {
    for (let i = 0; i < 7; i++) {
      const a = (tau * i) / 7
      const k = 0.242 + 0.142 * sin(3 * a)
      g.cord(
        steel,
        [
          [x, 1.847, z, 0.059],
          [x + 0.12 * sin(a), 1.982, z + 0.105 * cos(a), 0.043],
          [x + k * sin(a) * 0.67, 1.916 + k, z + 0.135 * cos(a), 0.001],
        ],
        0.05,
        4,
      )
      g.cord(
        light,
        [
          [x + 0.12 * sin(a), 1.969, z + 0.109 * cos(a), 0.03],
          [x + 0.151 * sin(a), 2.073, z + 0.135 * cos(a), 0.034],
          [x + 0.168 * sin(a), 2.082 + k * 0.61, z + 0.142 * cos(a), 0.001],
        ],
        0.037,
        4,
      )
    }
  } else {
    for (const s of [-1, 1]) {
      g.cord(
        black,
        path(24, (t) => [
          x + s * 0.224 * sin(2.85 * t),
          1.859 + 0.554 * t,
          z + 0.014 * cos(t * tau),
          0.002 + 0.059 * (1 - t) ** 0.64,
        ]),
        0.038,
        6,
      )
      g.cord(
        gold,
        path(24, (t) => [
          x + s * 0.197 * sin(2.85 * t),
          1.865 + 0.521 * t,
          z + 0.016 + 0.041 * (1 - t),
          0.004 + 0.005 * (1 - t),
        ]),
        0.007,
        5,
      )
    }
    g.oval(light, x, 2.389, z, 0.021, 0.081, 0.021, 5, 2)
  }
}

// Pin the upgrade to the same chest profile as the cowl. A raised
// bezel leaves the original school gem visible through its centre.
function brooch(g, rank) {
  g.bone = 'spine'
  const inset = (u, v, d = 0) => {
    const a = tau * u
    const lobe = 0.005 * sin(14 * a) * sin(PI * v)
    return [
      (0.036 + 0.034 * v + lobe) * sin(a),
      1.65 + (0.057 + 0.028 * v + lobe) * cos(a),
      0.254 - 0.027 * v + 0.006 * sin(PI * v) + d,
      0.84 + 0.15 * cos(14 * a),
    ]
  }
  g.grid(black, 70, 6, (u, v) => inset(u, v), true)
  for (const band of [0.03, 0.81]) {
    g.grid(gold, 70, 3, (u, v) => inset(u, band + 0.137 * v, 0.001 + 0.004 * sin(PI * v)), true)
  }
  for (const side of [-1, 1]) {
    g.grid(
      side === 1 ? bronze : steel,
      112,
      2,
      (u, v) =>
        inset(
          u,
          0.4 + side * 0.21 * sin(14 * tau * u) + 0.085 * v,
          0.003 + side * 0.0014 * cos(tau * 14 * u),
        ),
      true,
    )
    if (rank < 3) continue
    // A forged pin supports each side of the folded scarf.
    for (const dir of [-1, 1]) {
      g.cord(
        dir === 1 ? gold : bronze,
        path(22, (t) => [
          side * (0.059 + 0.176 * t),
          1.65 + 0.096 * t + 0.024 * dir * sin(t * PI),
          0.235 - 0.078 * t * t,
          0.002 + 0.004 * sin(PI * t),
        ]),
        0.006,
        5,
      )
    }
    for (let i = 0; i < 5; i++) {
      const t = 0.19 + i * 0.168
      const x = side * (0.059 + 0.176 * t),
        y = 1.65 + 0.096 * t,
        z = 0.235 - 0.078 * t * t
      g.oval(i % 2 ? bronze : gold, x, y, z, 0.019, 0.014, 0.009, 6, 3)
      g.oval(black, x, y, z + 0.007, 0.007, 0.009, 0.006, 5, 3)
    }
  }
}

// An overlapping lame per temper level. The articulating edges stop
// below the elbow and narrow towards the underside of the bracer.
function vambrace(g, s, rank) {
  g.bone = 'elbow' + s
  for (let i = 0; i < rank; i++) {
    const scale = (u, v, d = 0) => {
      const a = 3.33 * (u - 0.5)
      const flank = cos(a)
      const r = 0.086 + 0.006 * i + 0.007 * v + 0.009 * sin(PI * v) + 0.006 * cos(6 * a) * flank * flank + d
      return [
        s * (0.337 + r * flank),
        1.035 + i * 0.046 + 0.061 * v + 0.021 * (1 - flank) - 0.011 * flank ** 8,
        0.064 - i * 0.009 + 0.96 * r * sin(a),
        0.59 + 0.23 * v + 0.14 * cos(6 * a),
      ]
    }
    g.grid(i % 2 ? black : bronze, 24, 5, (u, v) => scale(u, v))
    g.grid(gold, 24, 2, (u, v) => scale(u, 0.061 + 0.124 * v, 0.002 + 0.002 * sin(PI * v)))
    for (const dir of [-1, 1]) {
      g.grid(steel, 18, 2, (u, v) => scale(u, 0.372 + 0.076 * v + dir * 0.154 * sin(PI * 6 * u), 0.004))
      g.oval(gold, ...scale(0.5 + dir * 0.323, 0.39, 0.003).slice(0, 3), 0.01, 0.01, 0.009, 6, 3)
    }
    const [x, y, z] = scale(0.5, 0.46)
    g.oval(gold, x, y, z, 0.014, 0.022, 0.025, 8, 4)
    g.oval([0xffc257, 0.22, 0.59], x + s * 0.012, y, z, 0.009, 0.014, 0.016, 6, 3)
  }
}

// A besagew covers the exposed front of the armpit as the caster
// lifts an arm. The boss, shallow flutes and lip share a curved profile.
function shoulderDisc(g, s, rank) {
  g.bone = 'arm' + s
  const mount = (a, r, d = 0) => {
    const x = 0.105 * r * sin(a)
    const y = 0.103 * r * cos(a)
    const fluting = sin(PI * r) ** 2 * cos(a * 12)
    return [
      s * (0.296 + x),
      1.523 + y,
      0.235 - 0.037 * r * r + 0.009 * fluting + 0.279 * y + d,
      0.72 + 0.18 * fluting + 0.1 * cos(a * 12),
    ]
  }
  g.oval(black, 0.296 * s, 1.525, 0.157, 0.104, 0.116, 0.072, 12, 6)
  g.grid(black, 48, 8, (u, v) => mount(tau * u, v), true)
  g.grid(bronze, 48, 4, (u, v) => mount(tau * u, 0.79 + 0.219 * v, 0.005 * sin(v * PI)), true)
  for (const band of [0.29, 0.804, 0.971]) {
    g.grid(gold, 48, 2, (u, v) => mount(tau * u, band + v * 0.034, 0.004 + 0.003 * sin(PI * v)), true)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    g.grid(
      i % 3 ? steel : gold,
      2,
      6,
      (u, v) => mount(a + 0.125 * (u - 0.5) * sin(v * PI), 0.283 + 0.51 * v, 0.004),
      false,
    )
    g.oval(gold, ...mount(a, 0.91, 0.006).slice(0, 3), 0.0047, 0.0047, 0.0047, 5, 3)
  }
  g.oval(gold, ...mount(0, 0).slice(0, 3), 0.03, 0.03, 0.021, 12, 5)
  if (rank >= 4) g.oval([0x954313, 0.08, 0.57], 0.296 * s, 1.523, 0.254, 0.019, 0.02, 0.01, 8, 3)
}

// Retain the palm and individually posed fingers under overlapping
// metal scales. These stop above the knuckles on the open casting hand.
function gauntlet(g, s) {
  g.bone = 'hand' + s
  for (let i = 0; i < 3; i++) {
    const edge = (u, v, d = 0) => {
      const a = (u - 0.42) * 2.647
      const r = 0.076 + 0.006 * sin(v * PI) - 0.002 * i + d
      return [
        s * (0.346 + r * cos(a)),
        1.035 - 0.034 * i - 0.041 * v + 0.011 * cos(a * 2),
        0.084 + r * sin(a),
        0.49 + 0.37 * v + 0.14 * cos(4 * a),
      ]
    }
    g.grid(i % 2 ? black : bronze, 14, 4, (u, v) => edge(u, v))
    g.grid(gold, 14, 2, (u, v) => edge(u, 0.76 + 0.16 * v, 0.004))
    g.oval(steel, ...edge(0.653, 0.42, 0.003).slice(0, 3), 0.007, 0.006, 0.007, 5, 3)
  }
}

// Upgrade components are one shared mesh per rank pair. This avoids
// caching the entire outfit again each time a player visits the smith.
export function forgeInlay(g, armor, weapon) {
  g.bone = 'hand1'
  for (let i = 0; i < weapon; i++) {
    const y = 1.197 + i * 0.073
    g.shell(
      gold,
      0.346,
      0.1,
      [
        [y, 0.038],
        [y + 0.008, 0.047],
        [y + 0.021, 0.055],
        [y + 0.037, 0.046],
        [y + 0.045, 0.039],
      ],
      16,
    )
    g.shell(
      black,
      0.346,
      0.1,
      [
        [y + 0.013, 0.054],
        [y + 0.022, 0.057],
        [y + 0.027, 0.054],
      ],
      16,
    )
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3 + 0.22 * i
      g.oval(
        j % 2 ? bronze : steel,
        0.346 + 0.054 * sin(a),
        y + 0.022,
        0.1 + 0.054 * cos(a),
        0.012,
        0.018,
        0.012,
        5,
        2,
      )
    }
  }
  if (armor) {
    brooch(g, armor)
    for (const s of [-1, 1]) {
      vambrace(g, s, armor)
      if (armor >= 3) shoulderDisc(g, s, armor)
      if (armor >= 4) gauntlet(g, s)
    }
  }
}

// A knight wears split faulds, the hunter a hooded mantle of barbed
// feathers and the wraith a ragged pair of jointed spectral pennants.
export function warMantle(g, kind, plate, trim, gem) {
  for (const s of [-1, 1]) {
    if (kind === 'knight') {
      lamellar(g, s, 2, plate, trim, gem)
      g.bone = 'leg' + s
      for (let j = 0; j < 5; j++) {
        const plateEdge = (u, v, d = 0) => {
          const a = u * 1.93 - 0.35
          const r = 0.172 - 0.007 * j + 0.01 * sin(PI * v) + d
          return [
            s * (0.147 + sin(a) * r),
            0.721 + 0.077 * j + 0.105 * v - 0.043 * cos(a) + 0.045 * (u - 0.5) ** 2,
            0.044 + 0.011 * j + r * cos(a),
            0.49 + 0.65 * v,
          ]
        }
        g.grid(plate, 9, 3, (u, v) => plateEdge(u, v))
        g.grid(trim, 9, 1, (u, v) => plateEdge(u, 0.035 + 0.095 * v, 0.003))
        for (const k of [0.1, 0.91])
          g.oval(bronze, ...plateEdge(k, 0.56, 0.002).slice(0, 3), 0.015, 0.016, 0.015, 6, 3)
      }
    } else if (kind === 'archer') {
      g.bone = 'arm' + s
      for (let j = 0; j < 16; j++) {
        const a = 0.25 * j - 0.26
        const flank = j % 2 === 0
        const feather = (u, v, d = 0) => {
          const w = (2 * u - 1) * (0.78 + 0.18 * cos(v * 31 + j)) * sin(v * PI) ** 0.53
          const r = 0.083 + 0.176 * v + 0.029 * sin(v * PI)
          return [
            s * (0.283 + r * sin(a) + 0.05 * w * cos(a)),
            1.718 + 0.047 * sin(v * PI) - v * v * (0.172 + 0.05 * cos(17 * j)) + (flank ? 0.043 : 0),
            r * cos(a) + 0.064 * v * cos(a) - 0.07 * v - 0.049 * w * sin(a) + d,
            0.48 + 0.41 * v + 0.29 * (1 - abs(w)),
          ]
        }
        g.grid(flank ? [0x49332b, 0.032, -3] : [0x1d1b1e, 0.032, -3], 4, 8, (u, v) => feather(u, v))
        g.cord(
          flank ? welt : charcoal,
          path(8, (t) => [...feather(0.5, t, 0.003).slice(0, 3), 0.006 * (1 - t) + 0.0004]),
          0.003,
          3,
        )
      }
    } else if (kind === 'wraith') {
      g.bone = 'fin' + s
      const spectral = [0x38222e, 0.044, -1]
      for (let i = 0; i < 4; i++) {
        const ribbon = (t) => [
          s * (0.233 + (0.806 - 0.111 * i) * t),
          1.575 + (0.388 + 0.131 * i) * sin(t * PI) - t * t * (1.053 - 0.302 * i),
          -0.17 - 0.411 * t - 0.136 * sin(t * PI) - 0.053 * i,
        ]
        g.cord(
          i === 3 ? trim : charcoal,
          path(16, (t) => [...ribbon(t), 0.046 * (1 - t) + 0.002]),
          0.043,
          5,
        )
        g.grid(spectral, 4, 16, (u, v) => {
          const [x, y, z] = ribbon(v)
          return [
            x - s * 0.092 * u * sin(v * PI),
            y - 0.113 * u * sin(v * PI),
            z + 0.043 * sin(u * PI),
            0.64 + 0.27 * sin(v * 13 + i),
          ]
        })
        if (i % 2 === 1)
          g.cord(
            gem,
            path(12, (t) => [...ribbon(0.46 + 0.49 * t), 0.002 + 0.008 * sin(t * PI)]),
            0.007,
            4,
          )
      }
    }
  }
}

// When a party member is only a few dozen pixels tall, keep a single mesh
// with readable armor, hair, cloth, and staff. It uses the same skeleton,
// so changing distance doesn't restart their gait or move a spell's origin.
export function marchingMage(g, lady, armor, weapon, cloth, gem, light, elf = false, dwarf = false) {
  const skin = [elf ? 0x4e4e53 : lady ? 0xd0967a : 0xb78064, 0.03, -2]
  const hair = [dwarf ? 0x8e4021 : elf ? 0xc1cfde : lady ? 0x62271b : 0x31201b, 0.03, -3]
  const plate = [leather, black, steel, steel, steel, black, steel, gold][armor]
  const trim = armor % 2 ? steel : bronze
  g.bone = 'head'
  g.oval(skin, 0, 1.97, 0.012, 0.144, 0.186, 0.157, 8, 6)
  g.oval(hair, 0, 2.053, -0.031, 0.178, 0.157, 0.194, 9, 5)
  if (lady || elf) {
    g.cord(
      hair,
      [
        [0, 2.04, -0.138, 0.061],
        [0, 1.657, -0.319, 0.046, 1, 'fin1'],
        [0.01, 1.223, -0.537, 0.022, 1, 'fin-1'],
      ],
      0.04,
      5,
    )
  } else {
    if (dwarf)
      g.cord(
        hair,
        [
          [0, 1.87, 0.123, 0.123],
          [0, 1.76, 0.184, 0.101],
          [0, 1.642, 0.244, 0.034],
        ],
        0.01,
        8,
      )
    g.oval(hair, 0, 1.852, 0.104, 0.114, 0.062, 0.062, 7, 4)
    for (const s of [-1, 1])
      g.cord(
        hair,
        [
          [0.128 * s, 1.98, 0.039, 0.026],
          [0.099 * s, 1.898, 0.087, 0.032],
          [0.034 * s, 1.847, 0.127, 0.035],
        ],
        0.032,
        5,
      )
  }
  if (elf)
    for (const s of [-1, 1])
      g.cord(
        skin,
        [
          [s * 0.113, 1.959, 0.01, 0.054],
          [s * 0.211, 2.025, -0.03, 0.026],
          [s * 0.319, 2.111, -0.108, 0.001],
        ],
        0.009,
        5,
      )
  g.oval(skin, 0, 1.951, 0.152, 0.025, 0.048, 0.045, 5, 4)
  g.oval([0x793f30, 0.034, -2], 0, 1.892, 0.157, 0.046, 0.01, 0.014, 5, 3)
  for (const s of [-1, 1]) {
    g.oval(charcoal, s * 0.056, 1.993, 0.158, 0.037, 0.014, 0.017, 5, 3, s * 0.12)
    if (armor >= 4)
      g.cord(
        trim,
        [
          [0, 2.086, 0.199, 0.024],
          [s * 0.166, 2.172, 0.076, 0.056],
          [s * 0.28, armor === 5 ? 2.447 : 2.33, -0.046, 0.003],
        ],
        0.026,
        4,
      )
  }
  g.bone = 'spine'
  g.shell(
    plate,
    0,
    0,
    [
      [1.093, 0.218, 0.153],
      [1.257, 0.227, 0.162],
      [1.632, 0.309, 0.235],
      [1.719, 0.273, 0.17],
    ],
    9,
  )
  g.shell(
    cloth,
    0,
    0,
    [
      [1.55, 0.19],
      [1.678, 0.311, 0.252],
      [1.813, 0.206, 0.187],
    ],
    10,
  )
  g.oval(gem, 0, 1.595, 0.234, 0.04, 0.077, 0.023, 4, 2)
  for (const s of [-1, 1]) {
    g.cord(
      trim,
      [
        [0, 1.363, 0.224, 0.011],
        [s * 0.165, 1.497, 0.203, 0.013],
        [s * 0.275, 1.622, 0.133, 0.016],
      ],
      0.012,
      4,
    )
  }
  g.oval(trim, 0, 1.184, 0.198, 0.071, 0.061, 0.026, 5, 3)
  g.shell(
    leather,
    0,
    0,
    [
      [1.124, 0.233, 0.185],
      [1.254, 0.239, 0.181],
    ],
    8,
  )
  g.bone = 'hips'
  g.grid(cloth, 16, 5, (u, v) => {
    const a = 0.1 + 0.39 * v + u * (tau - 0.2 - 0.78 * v),
      x = (0.206 + 0.232 * v) * sin(a)
    return [
      x,
      1.21 - 0.88 * v + 0.11 * v * v * cos(3 * a),
      (0.169 + 0.22 * v) * cos(a) - 0.043 * v,
      0.75 + 0.24 * cos(7 * a),
      ['hips', 'leg' + (x < 0 ? -1 : 1), v * 0.74],
    ]
  })
  for (const s of [-1, 1]) {
    g.bone = 'leg' + s
    g.shell(
      cloth,
      s * 0.147,
      0,
      [
        [0.5, 0.101],
        [0.69, 0.13],
        [1.12, 0.119],
      ],
      6,
    )
    g.bone = 'knee' + s
    g.shell(
      plate,
      s * 0.15,
      0,
      [
        [0.074, 0.089],
        [0.408, 0.119],
        [0.62, 0.091],
      ],
      6,
    )
    g.bone = 'foot' + s
    g.oval(leather, s * 0.149, 0.084, 0.063, 0.1, 0.087, 0.174, 6, 4)
    g.bone = 'arm' + s
    g.shell(
      cloth,
      s * 0.319,
      0,
      [
        [1.22, 0.093],
        [1.672, 0.122],
      ],
      6,
    )
    g.oval(plate, s * 0.331, 1.623, 0, 0.183, 0.16, 0.177, 8, 4)
    if (armor >= 3)
      g.cord(
        trim,
        [
          [s * 0.34, 1.574, 0, 0.082],
          [s * 0.457, 1.734, 0, 0.082],
          [s * (0.454 + armor * 0.027), 1.953, -0.051, 0.002],
        ],
        0.037,
        5,
      )
    g.bone = 'elbow' + s
    g.cord(
      plate,
      [
        [s * 0.337, 1.344, 0, 0.103],
        [s * 0.344, 1.007, 0.077, 0.074],
      ],
      0.08,
      6,
    )
    g.bone = 'hand' + s
    g.oval(leather, s * 0.346, 0.971, 0.088, 0.074, 0.096, 0.073, 6, 4)
  }
  g.bone = 'hand1'
  g.shell(
    leather,
    0.346,
    0.101,
    [
      [-0.081, 0.031],
      [1.73, 0.038],
      [1.898, 0.09],
    ],
    6,
  )
  const w = weapon === 0 ? 0.104 : weapon < 4 ? 0.183 : 0.268
  g.oval(light, 0.346, 2.119, 0.101, w * 0.54, 0.141, w * 0.48, 5, 3)
  for (const s of [-1, 1])
    g.cord(
      trim,
      [
        [0.346, 1.83, 0.1, 0.064],
        [0.346 + s * w, 2.097, 0.1, 0.033],
        [0.346 + s * 0.084, 2.297, 0.1, 0.001],
      ],
      0.029,
      4,
    )
}
