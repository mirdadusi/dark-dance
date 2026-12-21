// The limbus, tear duct, iris and upper lash line share an orbital axis.
// The iris moves with the pupils. Its upper edge tucks under a lid whose
// outer vertices stay fixed to the cheekbone as the inner ones blink.
const { PI, cos, sin, exp, max } = Math
const bell = (x) => exp(-x * x)
const tau = PI * 2
const pupil = [0x0d0b0a, 0.03, -6]
const glint = [0xfff1d8, 0.1, 1.16]
const soot = [0x261815, 0.03, -3]
const axis = 0.051
const center = 1.98548

// A curved sclera sits inside the orbital rim. Let the corners follow the
// individual skull, leaving the central dome free to track the gaze.
// The orbital aperture recedes at the temple, but both corneas face
// forward. Blend between these slopes outside the pupil.
const dome = (x, y) => 0.1576 - (0.313 - 0.286 * bell(x / 0.013)) * x - 13.5 * (x * x + y * y)
const lidMargin = (width) => 0.00055 + 0.00307 * width ** 0.62

function mageEye(g, side, p, distant, at) {
  const high = p.mage === 'woman'
  const half = p.darkElf ? 0.0289 : 0.0278
  const irisRadius = p.darkElf ? 0.01229 : 0.01178
  const aperture = (high ? 0.02014 : 0.01907) + (p.darkElf ? 0.00072 : 0)
  const eye = (u, v) => {
    const dx = (2 * u - 1) * half
    const x = side * (axis + dx)
    const width = sin(u * PI)
    const tilt = p.darkElf ? 0.0068 : high ? 0.0043 : 0.0021
    // A rounder lower lid falls gently below the inner corner and rises
    // to the lateral canthus. The upper arc peaks closer to the nose.
    const inner = bell((u - 0.109) / 0.092)
    const hood = bell((u - 0.847) / 0.119)
    const line = 1.98499 + tilt * (u - 0.5) + 0.00025 * side * width - 0.00075 * inner
    // The lid wraps around a globe. Round both canthi instead of
    // joining two straight lines at a point. The overhanging outer
    // fold is a little heavier on the dwarf's broader brow.
    const upper =
      0.523 * (1.137 - 0.274 * u - 0.407 * inner - (p.dwarf ? 0.282 : 0.173) * hood) * width ** 0.689
    const lower = 0.477 * (0.767 + 0.466 * u - 0.45 * inner) * width ** 0.73
    const y = line + aperture * (upper * v - lower * (1 - v))
    const z = max(dome(dx, y - center), at(x, y) + 0.00043)
    // The upper lid occludes skylight. Keep some warm light in the sclera
    // and tint the corner beside the tear duct separately.
    const shade = (0.137 + 0.486 * width) * (1 - 0.79 * v ** 1.43) * (1 - 0.31 * hood)
    const pink = 0.39 * bell((u - 0.055) / 0.218) + 0.189 * bell((u - 1) / 0.215)
    return [x, y, z, [shade * (1 + pink), shade * (1 - pink), shade * (1 - 0.51 * pink)]]
  }
  g.bone = 'lids'
  g.grid([0xc3bcb0, 0.03, -5], distant ? 12 : 24, distant ? 4 : 8, eye)
  const [x, y, z] = eye(0.047, 0.46)
  g.oval(
    [p.darkElf ? 0x7d5952 : 0x9e5e52, 0.03, -5],
    x,
    y,
    z + 0.0007,
    0.0035,
    0.002,
    0.0015,
    7,
    4,
    0.2 * side,
  )
  g.bone = 'pupils'
  // Keep the angular endpoints separate so the iris fibres interpolate
  // across a single sector on both sides of the seam. The upper limbus
  // passes behind the eyelid. A darker pupil grades into the collarette.
  g.grid([p.iris, 0.03, -6, 'iris'], distant ? 20 : 48, distant ? 8 : 14, (u, r) => {
    const a = u * tau
    const dx = irisRadius * r * sin(a)
    const dy = irisRadius * r * cos(a)
    const bands = 0.054 * sin(13 * a) + 0.027 * cos(9 * a + 3 * r)
    const glow = bell((r - 0.526 + bands) / 0.125)
    const streak = 0.115 * sin(19 * a + 0.43 * cos(3 * r)) + 0.09 * cos(11 * a - 2 * r) + 0.061 * sin(6 * a)
    const mask = Math.min(1, max(0, (r - 0.412) * 16)) * (1 - 0.98 * r ** 7)
    const shade =
      (p.darkElf ? 0.764 : 0.938) *
      (0.009 + mask * (0.457 + streak - 0.213 * cos(a))) *
      (1 - 0.58 * max(0, cos(a)))
    return [
      side * axis + dx,
      center + dy,
      dome(side * dx, dy) + 0.00115 + 0.00148 * (1 - r * r),
      [shade * (1 + (p.darkElf ? 0.17 : 1.27) * glow), shade, shade * (1 - 0.62 * glow)],
    ]
  })
  // Two small corneal reflections move with the pupils. The material also
  // contributes a view-dependent highlight from the strongest world light.
  // Stay below the 0.9 school dye threshold to keep reflected light neutral.
  if (!distant) {
    for (const [dx, dy, rad] of [
      [-0.0031, 0.0024, 0.00119],
      [-0.0052, 0.0019, 0.00051],
    ]) {
      g.oval(
        [0xf3ebd5, 0.087, 0.68],
        side * axis + dx,
        center + dy,
        dome(dx * side, dy) + 0.00273,
        rad,
        rad * 0.69,
        0.00056,
        6,
        3,
      )
    }
  }
  return eye
}

function townEye(g, side, p) {
  const eye = (u, v) => {
    const x = 0.024 + 0.061 * u
    const w = sin(u * PI)
    return [
      side * x,
      1.9845 + 0.002 * u + w ** 0.92 * (v - 0.46) * 0.0176 * (1.11 - u * 0.23 - p.age * 0.087),
      0.159 - 0.019 * u + 0.017 * w,
      0.46 + w * 0.41 - 0.32 * v * v,
    ]
  }
  g.bone = 'lids'
  g.grid([0xc3b9ab, 0.03, -5], 16, 4, eye)
  g.bone = 'pupils'
  const x = 0.054 * side
  g.oval(pupil, x, 1.986, 0.165, 0.0108, 0.0096, 0.003, 12, 6)
  g.oval([p.iris, 0.1, 0.13], x, 1.986, 0.167, 0.0096, 0.009, 0.003, 12, 6)
  g.oval(pupil, x, 1.986, 0.17, 0.005, 0.005, 0.002, 10, 4)
  g.oval(glint, x - 0.0038, 1.991, 0.172, 0.0022, 0.0023, 0.001, 6, 3)
  return eye
}

export function paintEyes(g, s, p, skin, distant, at, profile) {
  const eye = p.mage ? mageEye(g, s, p, distant, at) : townEye(g, s, p)
  const lady = p.mage === 'woman'
  g.bone = 'lids'
  for (const upper of [false, true]) {
    g.grid(skin, p.mage && !distant ? 28 : 16, p.mage && !distant ? 10 : 6, (u, v) => {
      const [x, y, z] = eye(u, Number(upper))
      const width = sin(u * PI)
      const spread = (0.0004 + (p.mage ? 0.018 : 0.017) * width ** 0.6) * (upper ? 1 : p.mage ? -0.91 : -0.62)
      const yy = y + spread * v
      // Ease into the surrounding skin at both margins. Follow the
      // globe through the tarsal plate, then dip into the orbital fold.
      const crease = bell((v - (upper ? 0.417 + 0.195 * u : 0.57 + 0.22 * u)) * 8.9) * width
      const surface = at(x, yy)
      const curvature = 1 - v * v * (3 - 2 * v)
      const creaseDepth = p.mage ? (upper ? 0.00172 : 0.00026) : upper ? 0.0015 : 0.00031
      const cushion = p.mage
        ? width * (upper ? 0.00183 * bell((v - 0.66) / 0.194) : 0.00057 * bell((v - 0.35) / 0.24))
        : 0
      const depth = p.mage
        ? surface +
          (z + lidMargin(width) - surface) * (1 - v) ** (upper ? 1.49 : 2.28) * (1 + 0.77 * v) -
          0.00048 * v +
          cushion
        : surface + (z + 0.0025 - at(x, y)) * curvature - 0.00067 * v + 0.00069 * width * sin(PI * v)
      const shade = p.mage
        ? max(0.19, (upper ? 0.46 : 0.769) + 0.257 * v - (0.243 + 0.124 * p.age) * crease)
        : (upper ? 0.32 : 0.84) + 0.21 * v - (0.08 + 0.12 * p.age) * crease
      // Fade the tarsal plate back into the real orbital pigmentation
      // at its attachment instead of leaving a sharp ring on the face.
      const tone = [shade * (p.mage && upper ? 1.16 : 1.04), shade * 0.98, shade]
      if (p.mage && v > 0) {
        const orbit = profile(p, x, yy)[1]
        const seam = v * v * (3 - 2 * v)
        for (let i = 0; i < 3; i++) tone[i] += (orbit[i] - tone[i]) * seam
      }
      return [x, yy, depth - creaseDepth * crease, tone, ['lids', 'head', v]]
    })
    g.cord(
      upper ? soot : [p.darkElf ? 0x795654 : 0xc68575, 0.03, -5],
      Array.from({ length: 18 }, (_, j) => {
        const [x, y, z] = eye(j / 17, Number(upper))
        const width = sin((PI * j) / 17)
        const thick = 0.00012 + (p.mage ? 0.00091 * (0.57 + (0.927 * j) / 17) : 0.00125) * width ** 0.71
        const lash = p.mage ? (lady ? 1.19 : 0.94) : 0.73
        return [x, y, z + (p.mage ? lidMargin(width) + 0.00009 : 0.0028), thick * (upper ? lash : 0.53)]
      }),
      0.0016,
      4,
    )
  }
  if (p.mage && !distant) {
    // The thin film pooled above the lower rim picks up a moving key
    // reflection. Use a wet surface and a tapered strand at each end.
    g.cord(
      [p.darkElf ? 0x8c7471 : 0xb48c82, 0.02, -5],
      Array.from({ length: 22 }, (_, i) => {
        const u = 0.063 + 0.886 * (i / 21)
        const [x, y, z] = eye(u, 0)
        const width = sin(u * PI)
        return [x, y + 0.00058, z + lidMargin(width) + 0.00023, 0.0005 * width ** 0.42]
      }),
      0.0005,
      5,
    )
    for (let i = 0; i < 11; i++) {
      const u = 0.22 + 0.063 * (i + 0.31 * sin(i * 7.24 + s))
      const [x, y, z] = eye(u, 0)
      const reach = 0.0031 + 0.0012 * cos(4.3 * i + s) + 0.001 * u
      const curl = s * reach * (u - 0.28 + 0.12 * sin(1.7 * i))
      const root = z + lidMargin(sin(u * PI))
      g.cord(
        soot,
        [
          [x, y - 0.00045, root, 0.00038],
          [x + 0.35 * curl, y - 0.00135, root + 0.002, 0.00026],
          [x + curl, y - 0.73 * reach, root + reach, 0.00004],
        ],
        0.0003,
        3,
      )
    }
  }
  const lashes = p.mage && !distant ? 25 : 10
  for (let i = 0; i < lashes; i++) {
    const u = 0.124 + (0.84 * (i + 0.4 * sin(4.63 * i))) / lashes
    const [x, y, z] = eye(u, 1)
    const len = (0.0033 + 0.0065 * u + 0.0019 * cos(2.77 * i + s)) * (lady ? 1 : 0.75)
    const f = s * len * (u * 0.74 + 0.19 * sin(i * 7.33))
    g.cord(
      soot,
      [
        [x, y, z + (p.mage ? lidMargin(sin(u * PI)) : 0.0028), p.mage ? 0.00051 : 0.00054],
        [x + 0.29 * f, y + 0.0003, z + 0.0047, 0.00034],
        [x + f, y + (0.23 + 0.39 * u) * len, z + 0.003 + len, 0.00006],
      ],
      0.0005,
      3,
    )
  }
}

export function paintBrow(g, s, p, at, distant) {
  const strand = [
    p.darkElf ? 0x86837c : p.dwarf ? 0x733e29 : p.brine ? 0x283137 : p.mage === 'woman' ? 0x593427 : 0x48342c,
    0.03,
    -3,
  ]
  const line = (u, v) => {
    const x = s * ((p.darkElf ? 0.021 : 0.017) + 0.082 * u + 0.0017 * v)
    const y =
      (p.mage === 'man' ? 2.002 : 2.005) +
      (p.darkElf ? 0.0018 : 0) +
      (0.0105 + 0.00114 * s) * sin(u * PI * 0.76) +
      0.0012 * u * s -
      0.0112 * u ** 4
    const width = 0.00048 + 0.0112 * p.brow * (1 - u ** 1.92) * Math.min(1, 0.067 + 5.2 * u)
    return [x, y + (v - 0.35) * width]
  }
  g.bone = 'brow'
  g.grid(strand, 18, 4, (u, v) => {
    const [x, y] = line(u, v)
    return [
      x,
      y,
      at(x, y) + 0.00088 + 0.0007 * sin(v * PI),
      0.78 + 0.87 * v + 1.68 * (1 - sin(PI * v)) + 0.88 * (1 - u) ** 4,
    ]
  })
  const count = distant ? 12 : 56
  for (let i = 0; i < count; i++) {
    const u = (i + 0.25 + 0.2 * sin(i * 9.3)) / count
    const tone = 1.43 + 0.76 * cos(4.34 * i)
    const [x, y] = line(u, 0.05 + 0.41 * sin(i * 5.91))
    const [tx, ty] = line(
      Math.min(1, u + 0.081 + 0.044 * u + 0.04 * cos(i * 71)),
      0.49 + 0.54 * cos(i * 1.57) + 0.26 * (1 - u),
    )
    g.cord(
      strand,
      Array.from({ length: 4 }, (_, j) => {
        const t = j / 3
        const xx = x + t * (tx - x),
          yy = y + t * (ty - y) + 0.0018 * sin(PI * t)
        return [xx, yy, at(xx, yy) + 0.0012 + 0.00082 * sin(t * PI), 0.00005 + 0.00043 * (1 - t), tone]
      }),
      0.00077,
      3,
    )
  }
  g.bone = 'head'
}
