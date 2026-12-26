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
const lidMargin = (width) => 0.00055 + 0.00298 * width ** 0.62

function mageEye(g, side, p, distant, at) {
  const high = p.mage === 'woman'
  const half = p.darkElf ? 0.0289 : 0.0278
  const irisRadius = p.darkElf ? 0.01247 : 0.01206
  const aperture = (high ? 0.02195 : 0.0209) + (p.darkElf ? 0.00072 : 0)
  const lidHeight = p.playerFace ? 0.465 : 0.502
  const tilt = p.darkElf ? 0.0058 : high ? 0.0032 : 0.0016
  // Use one upper lid penumbra for both whites and irises. The darkest
  // contact falls under the lash roots and recedes below the pupil.
  const lidLight = (v) => {
    const t = Math.min(1, max(0, (v - 0.32) / 0.76))
    return 1 - 0.72 * t * t * (3 - 2 * t)
  }
  const eye = (u, v) => {
    const dx = (2 * u - 1) * half
    const x = side * (axis + dx)
    const width = sin(u * PI)
    // A rounder lower lid falls gently below the inner corner and rises
    // to the lateral canthus. The upper arc peaks closer to the nose.
    const inner = bell((u - 0.109) / 0.092)
    const hood = bell((u - 0.847) / 0.119)
    const line = 1.98484 + tilt * (u - 0.5) + 0.00041 * side * width - 0.00148 * inner
    // The lid wraps around a globe. Round both canthi instead of
    // joining two straight lines at a point. The overhanging outer
    // fold is a little heavier on the dwarf's broader brow.
    const upper =
      lidHeight * (1.113 - 0.226 * u - 0.451 * inner - (p.dwarf ? 0.181 : 0.085) * hood) * width ** 0.772
    const lower = 0.49 * (0.768 + 0.464 * u - 0.45 * inner) * width ** 0.689
    const y = line + aperture * (upper * v - lower * (1 - v))
    const z = max(dome(dx, y - center), at(x, y) + 0.00043)
    // The upper lid occludes skylight. Keep some warm light in the sclera
    // and tint the corner beside the tear duct separately.
    const sky = p.playerFace ? (0.8 + 0.17 * width) * lidLight(v) : 1 - 0.655 * v ** 1.85
    const shade = (0.211 + 0.648 * width) * sky * (1 - 0.215 * hood)
    const pink = 0.24 * bell((u - 0.055) / 0.218) + 0.119 * bell((u - 1) / 0.215)
    return [x, y, z, [shade * (1 + pink), shade * (1 - pink), shade * (1 - 0.51 * pink)]]
  }
  g.bone = 'lids'
  g.grid([0xdbd6c9, 0.03, -5], distant ? 12 : 24, distant ? 4 : 8, eye)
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
    const edge = p.playerFace ? (r - 0.32) * 9 : (r - 0.46) * 17
    const mask = Math.min(1, max(0, edge)) * (1 - 0.98 * r ** 7)
    const v = 0.5 + (dy - tilt * side * dx / (2 * half)) / aperture
    const shade = p.playerFace
      ? (p.darkElf ? 0.433 : 0.73) * (0.009 + mask * (0.507 + streak - 0.098 * cos(a))) * lidLight(v)
      : (p.darkElf ? 0.374 : 0.592) *
        (0.009 + mask * (0.515 + streak - 0.213 * cos(a))) *
        (1 - 0.58 * max(0, cos(a)))
    // A steeper corneal dome brings the key reflection inside the
    // visible lid opening while leaving the limbus below the rim.
    const film = p.playerFace ? 0.00079 + 0.00243 * (1 - r * r) : 0.00115 + 0.00148 * (1 - r * r)
    return [
      side * (axis - 0.00029) + dx,
      center + dy,
      dome(side * dx - 0.00029, dy) + film,
      [shade * (1 + (p.darkElf ? 0.17 : 1.27) * glow), shade, shade * (1 - 0.62 * glow)],
    ]
  })
  // Player eyes use the view-dependent cornea in surface-detail alone.
  // Keep the original painted glints for the other portrait rigs.
  if (!distant && !p.playerFace) {
    for (const [dx, dy, rad] of [
      [-0.0036, 0.003, 0.00169],
      [-0.0061, 0.0015, 0.00069],
    ]) {
      g.oval(
        [0xf3ebd5, 0.087, 0.89],
        side * axis + dx,
        center + dy,
        dome(dx * side, dy) + 0.00306,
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
  const lashColor = p.playerFace ? [p.darkElf ? 0x383335 : 0x462e26, 0.03, -3] : soot
  g.bone = 'lids'
  for (const upper of [false, true]) {
    // Close the visible gap between the cornea and the lashes. The moist
    // margin is thicker in the middle and tapers into each canthus. Its
    // inner edge follows the same samples as the white of the eye so
    // a sideways glance never reveals a hole through to the socket.
    const sections = p.mage ? (distant ? 12 : 24) : 16
    if (p.mage) {
      const lining = p.darkElf ? 0x997d80 : 0xb7786e
      g.grid([lining, 0.032, -5], sections, 1, (u, v) => {
        const [x, y, z] = eye(u, Number(upper))
        const width = sin(u * PI)
        return [x, y, z + lidMargin(width) * v, (upper ? 0.39 : 0.64) + v * 0.18]
      })
    }
    g.grid(skin, sections, p.mage && !distant ? 10 : 6, (u, v) => {
      const [x, y, z] = eye(u, Number(upper))
      const width = sin(u * PI)
      const spread = (0.0004 + (p.mage ? 0.022 : 0.017) * width ** 0.6) * (upper ? 1 : p.mage ? -0.91 : -0.62)
      const yy = y + spread * v
      // Ease into the surrounding skin at both margins. Follow the
      // globe through the tarsal plate, then dip into the orbital fold.
      const crease = bell((v - (upper ? 0.417 + 0.195 * u : 0.57 + 0.22 * u)) * 8.9) * width
      const surface = at(x, yy)
      const curvature = 1 - v * v * (3 - 2 * v)
      const creaseDepth = p.mage ? (upper ? 0.00131 : 0.00021) : upper ? 0.0015 : 0.00031
      const cushion = p.mage
        ? width * (upper ? 0.00166 * bell((v - 0.66) / 0.194) : 0.00057 * bell((v - 0.35) / 0.24))
        : 0
      const depth = p.mage
        ? surface +
          (z + lidMargin(width) - surface) * (1 - v) ** (upper ? 1.92 : 2.12) * (1 + 1.58 * v) -
          0.00048 * v +
          cushion
        : surface + (z + 0.0025 - at(x, y)) * curvature - 0.00067 * v + 0.00069 * width * sin(PI * v)
      const shade = p.mage
        ? max(0.19, (upper ? 0.409 : 0.684) + 0.257 * v - (0.311 + 0.101 * p.age) * crease)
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
      upper ? lashColor : [p.darkElf ? 0x948080 : 0xc79181, 0.03, -5],
      Array.from({ length: 18 }, (_, j) => {
        const [x, y, z] = eye(j / 17, Number(upper))
        const width = sin((PI * j) / 17)
        const thick = 0.00012 + (p.mage ? 0.0011 * (0.57 + (0.927 * j) / 17) : 0.00125) * width ** 0.71
        const lash = (p.mage ? (lady ? 1.2 : 0.95) : 0.73) * (p.playerFace ? 0.78 : 1)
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
      [p.darkElf ? 0xab9593 : 0xb28c81, 0.02, -5],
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
      const reach = 0.0023 + 0.001 * cos(4.3 * i + s) + 0.001 * u
      const curl = s * reach * (u - 0.28 + 0.12 * sin(1.7 * i))
      const root = z + lidMargin(sin(u * PI))
      g.cord(
        soot,
        [
          [x, y - 0.00032, root, 0.00026],
          [x + 0.35 * curl, y - 0.00135, root + 0.002, 0.00017],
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
        [x, y, z + (p.mage ? lidMargin(sin(u * PI)) : 0.0028), p.mage ? 0.00042 : 0.00054],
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
    p.darkElf ? 0x686b6b : p.dwarf ? 0x733e29 : p.brine ? 0x283137 : p.mage === 'woman' ? 0x623d30 : 0x4f3d37,
    0.03,
    -3,
  ]
  const line = (u, v) => {
    const x = s * ((p.darkElf ? 0.021 : 0.017) + 0.082 * u + 0.0017 * v)
    const y =
      (p.mage === 'man' ? 2.0041 : 2.0069) +
      (p.darkElf ? 0.0018 : 0) +
      (0.00825 + 0.00121 * s) * sin(u * PI * 0.809) +
      0.0012 * u * s -
      0.0106 * u ** 6
    const width = 0.00035 + 0.01053 * p.brow * (1 - u ** 2.24) * Math.min(1, 0.18 + 5.6 * u)
    return [x, y + (v - 0.35) * width]
  }
  g.bone = 'brow'
  g.grid(strand, 18, 4, (u, v) => {
    const [x, y] = line(u, v)
    return [
      x,
      y,
      at(x, y) + 0.00088 + 0.0007 * sin(v * PI),
      0.73 + 0.6 * v + 0.92 * (1 - sin(PI * v)) + 0.6 * (1 - u) ** 4,
    ]
  })
  const count = distant ? 12 : 56
  for (let i = 0; i < count; i++) {
    const u = (i + 0.25 + 0.2 * sin(i * 9.3)) / count
    const tone = 1.24 + 0.61 * cos(4.34 * i)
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
        return [xx, yy, at(xx, yy) + 0.0012 + 0.00066 * sin(t * PI), 0.00004 + 0.00033 * (1 - t), tone]
      }),
      0.00077,
      3,
    )
  }
  g.bone = 'head'
}
