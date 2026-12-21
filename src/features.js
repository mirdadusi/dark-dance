// Anatomy for close-up dialogue. All details are part of the one skinned
// mesh, so an expression doesn't require a new set of materials or textures.
const { abs, sin, cos, exp, PI, sqrt, pow, min, max } = Math
const bell = (x) => exp(-x * x)
const saturate = (x) => min(1, max(0, x))
const soot = [0x261815, 0.03, -3]
const pupil = [0x0d0b0a, 0.03, -6]
const glint = [0xfff1d8, 0.1, 1.16]
const shadow = [0x311411, 0.04]
const tau = PI * 2

// Radii and centre of each profile ring. The head isn't a solid of
// revolution: the jaw is set forward and narrows into the chin.
const profile = [
  [1.781, 0.018, 0.022, 0.054],
  [1.799, 0.052, 0.065, 0.063],
  [1.819, 0.079, 0.094, 0.056],
  [1.843, 0.099, 0.113, 0.039],
  [1.863, 0.109, 0.118, 0.037],
  [1.89, 0.116, 0.124, 0.036],
  [1.919, 0.123, 0.125, 0.032],
  [1.949, 0.133, 0.137, 0.025],
  [1.968, 0.139, 0.144, 0.02],
  [1.99, 0.138, 0.145, 0.02],
  [2.019, 0.138, 0.149, 0.02],
  [2.055, 0.137, 0.151, 0.012],
  [2.095, 0.128, 0.145, 0.002],
  [2.126, 0.108, 0.122, -0.009],
  [2.15, 0.079, 0.095, -0.007],
  [2.166, 0.041, 0.046, -0.007],
  [2.172, 0.003, 0.003, 0],
]
function ring(y) {
  let i = 0
  while (i < profile.length - 2 && profile[i + 1][0] < y) i++
  const a = profile[i],
    b = profile[i + 1]
  const t = saturate((y - a[0]) / (b[0] - a[0]))
  // Hermite interpolation with tangents measured in head space. A straight
  // interpolation leaves visible horizontal ridges at the cheek and jaw.
  const prev = profile[max(i - 1, 0)]
  const next = profile[min(i + 2, profile.length - 1)]
  const curve = (j) => {
    const delta = b[0] - a[0]
    const left = ((b[j] - prev[j]) * delta) / (b[0] - prev[0])
    const right = ((next[j] - a[j]) * delta) / (next[0] - a[0])
    return a[j] + (b[j] - a[j]) * t * t * (3 - 2 * t) + t * (1 - t) * (left * (1 - t) - right * t)
  }
  return [curve(1), curve(2), curve(3)]
}
function cheeks({ jaw, age, brow, nose, mage }, x, y) {
  const r = abs(x)
  // Eye sockets, cheek bones and nasolabial folds.
  const orbit = bell((r - 0.055) / 0.038) * bell((y - 1.986) / 0.019)
  const arch = bell((r - 0.046) / 0.057) * bell((y - 2.015 - r * 0.13) / 0.015)
  const cheek = bell((r - 0.071) / 0.049) * bell((y - 1.949) / 0.031)
  const saddle = bell((r - 0.042 + (y - 1.927) * 0.54) / 0.005) * bell((y - 1.915) / 0.03)
  const crease = bell((r - 0.053) / 0.033) * bell((y - 1.964 + r * 0.065) / 0.005)
  const lip = bell(r / 0.046) * bell((y - 1.892) / 0.017)
  const chin = bell(r / 0.046) * bell((y - 1.839) / 0.02)
  const forehead = bell(r / 0.074) * bell((y - 2.055) / 0.021) * cos(373 * y + cos(74 * r) * 0.35)
  // The lower eyelid bulges above a shallow trough. Short creases gather
  // near the root of the nose, continuing down from the forehead.
  const senior = saturate((age - 0.54) * 1.76)
  const pouch = bell((r - 0.055) / 0.029) * bell((y - 1.97 - 0.034 * r) / 0.006)
  const frown = bell((r - 0.012 - 0.19 * (y - 2.027)) / 0.0035) * bell((y - 2.026) / 0.022)
  const jowl = bell((r - 0.064 + 0.19 * (y - 1.888)) / 0.006) * bell((y - 1.885) / 0.027)
  const hollow = bell((r - 0.087) / 0.028) * bell((y - 1.919) / 0.022)
  // Bridge, bulb and wings of the nose form a continuous contour.
  const ridge = bell(x / ((mage ? 0.023 : 0.0155) * nose)) * bell((y - 1.972) / 0.048)
  const tip = bell(x / (mage ? 0.021 : 0.018)) * bell((y - 1.943) / (mage ? 0.016 : 0.012))
  const wings = bell((r - 0.02) / 0.011) * bell((y - 1.937) / 0.011)
  const nostril = bell((r - 0.014) / 0.008) * bell((y - 1.932) / 0.004)
  const maxilla = bell((r - 0.01) / 0.008) * bell((y - 1.915) / 0.014)
  const z =
    senior * (0.0047 * pouch - 0.003 * frown - 0.0038 * jowl - 0.008 * hollow) +
    0.011 * cheek -
    0.009 * orbit +
    0.006 * brow * arch -
    (0.002 + 0.006 * age) * saddle -
    0.003 * crease * age -
    0.00135 * age * forehead +
    nose * ((mage ? 0.029 : 0.038) * ridge + (mage ? 0.021 : 0.03) * tip + 0.017 * wings - 0.003 * nostril) +
    0.0035 * maxilla -
    0.0034 * lip -
    0.004 * bell((y - 1.865 - r * 0.2) / 0.008) * bell(r / 0.039) +
    0.012 * chin * jaw
  const light =
    0.97 -
    senior * (0.19 * frown + 0.19 * jowl + 0.105 * hollow - 0.073 * pouch + 0.078 * forehead) +
    0.08 * cheek -
    0.34 * orbit -
    age * (0.17 * crease + 0.045 * forehead) -
    0.13 * saddle -
    0.64 * nostril -
    0.36 * lip +
    0.067 * arch
  if (mage) {
    // Tint the hollow beneath the cheekbone, orbital rim and temples. The
    // beard line follows the jaw rather than projecting out of the cheeks.
    const sockets = bell((r - 0.056) / 0.044) * bell((y - 1.996) / 0.023)
    const outer = bell((r - 0.104) / 0.037)
    const hollows = outer * bell((y - 1.907 - r * 0.21) / 0.026)
    const beard = mage === 'man' ? saturate((1.861 + 0.119 * (r / 0.134) ** 2.8 - y) * 41 + 0.54) : 0
    const moustache = mage === 'man' ? bell((y - 1.913 + 6.3 * r * r) / 0.011) * bell(r / 0.065) : 0
    const stubble = (1 - 0.7 * moustache) * (1 - beard * (0.81 + 0.09 * sin(3183 * x) * sin(2186 * y)))
    const b = 0.161 * cheek + 0.108 * tip + 0.076 * wings + 0.22 * lip
    const warm = 0.092 * bell((y - 2.043) / 0.057) * outer
    const shade =
      light -
      0.24 * sockets -
      0.16 * frown -
      0.088 * crease -
      0.05 * forehead -
      0.08 * hollows -
      warm -
      0.19 * bell((r - 0.017) / 0.01) * bell((y - 1.998) / 0.025)
    return [
      z -
        0.006 * hollows -
        0.003 * cheek -
        0.0015 * frown -
        0.0007 * forehead +
        0.0016 * pouch -
        0.001 * crease +
        0.003 * arch +
        0.003 * tip +
        0.005 * bell(r / 0.037) * bell((y - 1.905) / 0.026) -
        0.0017 * bell(x / 0.005) * bell((y - 1.912) / 0.013),
      [
        shade * stubble,
        shade * (1 - b) * stubble,
        shade * (1 - 0.54 * b + 0.065 * sockets + beard * 0.2) * stubble,
      ],
    ]
  }
  const blush = 0.12 * cheek + 0.135 * tip + 0.09 * wings + 0.21 * lip
  return [z, [light, light * (1 - blush), light * (1 - blush * 0.61)]]
}
export function sculpt(g, p, distant = false) {
  const { skin: base, hair, iris, age, brow, jaw, nose } = p
  const skin = [base, 0.03, p.mage ? -2.14 : -2]
  const strand = [hair, 0.03, -3]
  const profileWidth = (y) => 1 + (jaw - 1) * saturate((1.955 - y) * 8)
  const at = (x, y) => {
    const [rx, rz, z] = ring(y)
    const q = x / (rx * profileWidth(y))
    const c = sqrt(max(0, 1 - q * q))
    return z + rz * c + cheeks(p, x, y)[0] * c * saturate(2 * c)
  }
  g.bone = 'head'
  g.grid(
    skin,
    distant ? 34 : p.mage ? 112 : 78,
    distant ? 38 : p.mage ? 124 : 89,
    (u, v) => {
      // Concentrate samples around the lips, eyes and nose.
      const beta = (u - 0.5) * tau
      const a = beta - 0.626 * sin(beta)
      const y = 1.781 + 0.391 * v
      const [rx, rz, z] = ring(y)
      const x = rx * sin(a) * profileWidth(y)
      const face = cos(a) > 0
      const [shift, shade] = face ? cheeks(p, x, y) : [0, 0.74]
      const weight = saturate((1.894 - y) / 0.034) * saturate((cos(a) + 0.11) * 1.5)
      return [
        x,
        y,
        z + rz * cos(a) + shift * saturate(2 * cos(a)) * saturate(cos(a)),
        shade,
        ['head', 'jaw', weight],
      ]
    },
    true,
  )
  for (const s of [-1, 1]) {
    // Ears with a raised helix and an inset concha.
    g.oval(skin, s * 0.136, 1.965, 0.009, 0.021, 0.048, 0.024, 10, 7, -0.23 * s)
    g.oval([0x763a30, 0.03, -2], s * 0.143, 1.965, 0.029, 0.012, 0.024, 0.004, 8, 5, -0.21 * s)
    g.cord(
      skin,
      Array.from({ length: 15 }, (_, j) => {
        const a = -0.76 * PI + (j / 14) * 1.71 * PI
        return [
          s * (0.14 + 0.017 * sin(a) + 0.009 * cos(a)),
          1.965 + 0.039 * cos(a),
          0.024 + 0.003 * sin(a),
          0.006,
        ]
      }),
      0.006,
      5,
    )
    g.oval(
      shadow,
      s * 0.015,
      1.932,
      at(s * 0.015, 1.932) + (p.mage ? 0.00125 : 0.003),
      0.006 * nose,
      0.0027,
      0.003,
      8,
      4,
      -0.23 * s,
    )

    // The limbus, tear duct, iris and upper lash line close around the
    // same eye axis. The brow is free to rise as the speaker gestures.
    const eye = (u, v) => {
      const x = p.mage ? 0.026 + 0.055 * u : 0.024 + 0.061 * u
      const w = sin(u * PI)
      if (p.mage) {
        const rise = p.mage === 'woman' ? 0.0035 : 0.0018
        const height = p.mage === 'woman' ? 0.0162 : 0.0146
        return [
          s * x,
          1.9822 + rise * u + w ** 0.86 * (v - 0.45) * height * (1.14 - 0.23 * u),
          0.157 - 0.016 * u + (0.013 - 0.006 * (v - 0.49) ** 2) * w,
          max(0.06, 0.24 + w * 0.48 - 0.37 * v * v),
        ]
      }
      return [
        s * x,
        1.9845 + 0.002 * u + w ** 0.92 * (v - 0.46) * 0.0176 * (1.11 - u * 0.23 - age * 0.087),
        0.159 - 0.019 * u + 0.017 * w,
        0.46 + w * 0.41 - 0.21 * v * v,
      ]
    }
    g.bone = 'lids'
    g.grid([0xc3b9ab, 0.03, -5], p.mage ? 20 : 16, p.mage ? 6 : 4, eye)
    if (p.mage) {
      const [x, y, z] = eye(0.06, 0.46)
      g.oval([0x985e53, 0.03, -5], x, y, z + 0.0012, 0.0042, 0.0019, 0.0022, 7, 4)
    }
    g.bone = 'pupils'
    const x = 0.054 * s
    if (p.mage) {
      // Slightly hooded eyes. The top of each iris rests under the eyelid.
      const offset = p.mage === 'woman' ? 0.00071 : 0.00028
      g.oval(pupil, x, 1.985, 0.162, 0.0112, 0.0075 + offset, 0.0025, 16, 8)
      g.grid(
        [iris, 0.03, -6],
        distant ? 21 : 66,
        distant ? 5 : 10,
        (u, v) => {
          const a = u * tau
          const r = 0.0036 + v * 0.0065
          const fibre = 0.21 * sin(a * 31) + 0.16 * sin(a * 19 + 1.7 * v)
          const amber = bell((v - 0.23 + 0.09 * sin(a * 27)) / 0.16)
          const shade = max(0.06, 0.64 + fibre - 0.33 * cos(a)) * (1 - 0.92 * v ** 4)
          return [
            x + r * sin(a),
            1.9845 + (0.7 + offset * 100) * r * cos(a),
            0.1656 - v * v * 0.0026 - s * r * sin(a) * 0.17,
            [shade * (1 + amber * 1.8), shade, shade * (1 - amber * 0.48)],
          ]
        },
        true,
      )
      g.oval(pupil, x, 1.9845, 0.1657, 0.00425, 0.004, 0.001, 14, 6)
      g.oval(glint, x + 0.0032, 1.987, 0.167, 0.00118, 0.001, 0.00071, 8, 4)
    } else {
      g.oval(pupil, x, 1.986, 0.165, 0.0108, 0.0096, 0.003, 12, 6)
      g.oval([iris, 0.1, 0.13], x, 1.986, 0.167, 0.0096, 0.009, 0.003, 12, 6)
      g.oval(pupil, x, 1.986, 0.17, 0.005, 0.005, 0.002, 10, 4)
      g.oval(glint, x - 0.0038, 1.991, 0.172, 0.0022, 0.0023, 0.001, 6, 3)
    }
    g.bone = 'lids'
    for (let side of [0, 1]) {
      g.grid(skin, 16, 6, (u, v) => {
        const [x, y, z] = eye(u, side)
        const spread = (0.0035 + 0.016 * sin(u * PI)) * (side ? 1 : p.mage ? -0.71 : -0.62)
        const yy = y + spread * v
        return [
          x,
          yy,
          z + 0.003 + (at(x, yy) - z - 0.0043) * v + (side ? 0.0018 : 0.0014) * sin(v * PI * 1.33),
          (p.mage ? (side ? 0.29 : 0.6) : 0.62) + 0.21 * v - (0.16 + 0.15 * age) * bell((v - 0.59) * 7),
          ['lids', 'head', v],
        ]
      })
      g.cord(
        side ? soot : [0x784c38, 0.03, -2],
        Array.from({ length: 14 }, (_, j) => {
          const [x, y, z] = eye(j / 13, side)
          return [
            x,
            y,
            z + 0.004,
            (0.00045 + 0.0013 * sin((PI * j) / 13)) * (side ? (p.mage ? 1.05 : 1) : 0.55),
          ]
        }),
        0.0018,
        4,
      )
    }
    // A fan of tapered lashes follows the upper lid when blinking.
    for (let i = 0; i < 11; i++) {
      const u = 0.29 + 0.06 * i
      const [x, y, z] = eye(u, 1)
      const len = 0.003 + 0.004 * u + 0.001 * cos(7 * i)
      g.cord(
        soot,
        [
          [x, y, z + 0.004, 0.00064],
          [x + s * 0.003 * u, y + 0.0003, z + 0.006, 0.00055],
          [x + s * len * u, y + len * 0.48, z + 0.004 + len, 0.00008],
        ],
        0.0006,
        3,
      )
    }
    g.bone = 'brow'
    for (let row = 0; row < 3; row++) {
      g.cord(
        strand,
        Array.from({ length: 11 }, (_, j) => {
          const t = j / 10,
            x = s * (0.019 + t * 0.079 + row * 0.0017)
          const y =
            (p.mage === 'man' ? 2.001 : p.mage ? 2.004 : 2.008) +
            sin(t * PI * 0.84) * ((p.mage ? 0.013 : 0.011) + 0.0016 * s) +
            (p.mage ? 0.0012 : 0.0028) * row -
            0.007 * t * t * t +
            0.0014 * sin(12 * t + row)
          return [
            x,
            y,
            at(x, y) + 0.0018,
            0.00036 + 0.003 * brow * (1 - t * t) * (0.13 + 0.87 * sin(t * PI) ** 0.48),
            0.47 + 0.14 * row,
          ]
        }),
        0.004,
        5,
      )
    }
    g.bone = 'head'
    if (p.mage) {
      // Skin folds meet the outer canthus and soften towards the temple.
      for (let i = 0; i < (p.mage === 'man' ? 2 : 0); i++) {
        g.cord(
          skin,
          Array.from({ length: 10 }, (_, j) => {
            const t = j / 9
            const x = s * (0.083 + 0.013 * t)
            const y = 1.986 - 0.004 * i + (0.013 - 0.012 * i) * t
            return [x, y, at(x, y) - 0.00012, 0.00007 + 0.00026 * sin(t * PI), 0.47 + 0.41 * t]
          }),
          0.00054,
          4,
        )
      }
      g.bone = 'brow'
      for (let i = 0; i < (distant ? 13 : 37); i++) {
        const t = i / (distant ? 13 : 37)
        const x = s * (0.019 + 0.073 * t)
        const y = (p.mage === 'man' ? 2.001 : 2.004) + 0.013 * sin(t * PI * 0.86) + 0.002 * cos(31 * i)
        g.cord(
          strand,
          Array.from({ length: 5 }, (_, j) => {
            const f = j / 4
            const xx = x + s * (0.004 + 0.008 * t) * f
            const yy = y + (0.004 - 0.009 * t + 0.002 * sin(i * 7)) * f
            return [xx, yy, at(xx, yy) + 0.0022, 0.00013 + 0.00065 * (1 - f), 0.79 + 0.31 * sin(i * 4)]
          }),
          0.001,
          3,
        )
      }
      g.bone = 'head'
    }
    if (p.elder) {
      // Sparse age spots cluster over the cheekbone and vary by face.
      for (let j = 0; j < 20; j++) {
        const a = sin(54.9 * j + 23 * age + s),
          b = cos(158.57 * j + s + age * 38)
        const x = s * (0.084 + 0.028 * a),
          y = 1.949 + 0.019 * b - 0.012 * a
        const r = 0.00063 + 0.00155 * (0.5 + 0.5 * cos(j * 2.9))
        g.oval([0x78462e, 0.03, -2], x, y, at(x, y) + 0.0001, r, r * 0.79, 0.00074, 4, 2)
      }
    }
    if (!p.mage && age > 0.42) {
      for (let i = 0; i < 3; i++) {
        g.cord(
          skin,
          Array.from({ length: 7 }, (_, j) => {
            const u = j / 6,
              x = s * (0.083 + u * 0.026)
            const y = 1.986 + u * 0.008 - (i + 1) * (0.012 * u + 0.0015)
            return [x, y, at(x, y), 0.0004 + 0.0006 * sin(PI * u), 0.6]
          }),
          0.0012,
          3,
        )
      }
    }
  }
  // A small band of enamel stays tucked just inside the upper lip.
  g.grid([0xc3ac86, 0.04, -4], 16, 2, (u, v) => {
    const x = 2 * u - 1
    return [
      x * 0.034,
      1.892 - 0.0032 * (1 - x * x) * v,
      0.1632 - 0.013 * x * x,
      0.58 - 0.042 * cos(u * PI * 12),
    ]
  })
  // The lips part over a dark oral cavity. Weight both corners to the
  // cheeks so speech opens at the centre, without stretching the corners.
  const lipLine = (t) =>
    1.892 + 0.00072 * t - 0.0011 * bell(t / 0.16) + 0.0013 * bell((abs(t) - 0.27) / 0.17) - 0.0015 * t * t
  g.grid(shadow, 22, 4, (u, v) => {
    const t = 2 * u - 1,
      w = 1 - t * t
    return [
      t * 0.042,
      lipLine(t) + 0.0015 - 0.004 * w * v,
      0.1625 - 0.012 * t * t + 0.0014 * v,
      0.58,
      ['head', 'jaw', v * w],
    ]
  })
  for (const upper of [true, false]) {
    const lip = upper ? [0x90483e, 0.033, -7] : [0xb56559, 0.033, -7]
    g.grid(lip, p.mage ? 40 : 32, p.mage ? 8 : 6, (u, v) => {
      const t = u * 2 - 1,
        w = 1 - t * t
      const x = (p.mage ? 0.049 : 0.046) * t
      const seam = lipLine(t)
      const fullness = upper ? 0.0078 + 0.002 * bell((abs(t) - 0.27) / 0.17) : 0.0105
      const y = seam + (upper ? 1 : -1) * w * (0.00085 + fullness * v * (p.mage === 'woman' ? 1.13 : 1))
      const z = 0.168 - 0.018 * t * t + 0.00039 * cos(86 * t + 0.32 * v)
      const jaw = upper ? 0 : w * (1 - 0.41 * v)
      return [
        x,
        y,
        z + (at(x, y) - z) * v + w * 0.0031 * sin(PI * v),
        0.74 + 0.25 * sin(v * PI) + 0.088 * cos(86 * t + 0.32 * v),
        ['head', 'jaw', jaw],
      ]
    })
  }
  g.bone = 'head'
  return at
}
