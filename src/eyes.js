// The limbus, tear duct, iris and upper lash line share an orbital axis.
// The iris moves with the pupils. Its upper edge tucks under a lid whose
// outer vertices stay fixed to the cheekbone as the inner ones blink.
const { PI, cos, sin, exp, max } = Math
const bell = (x) => exp(-x * x)
const tau = PI * 2
const pupil = [0x0d0b0a, 0.03, -6]
const glint = [0xfff1d8, 0.1, 1.16]
const soot = [0x261815, 0.03, -3]
const axis = 0.05
const center = 1.9836
const dome = (x, y) => 0.1544 - 0.31 * x - 13.32 * (x * x + y * y)

function mageEye(g, side, p, distant) {
  const high = p.mage === 'woman'
  const eye = (u, v) => {
    const x = p.darkElf ? 0.022 + 0.057 * u : 0.025 + 0.0495 * u
    const width = sin(u * PI)
    const span = (p.darkElf ? (high ? 0.0193 : 0.0179) : high ? 0.0164 : 0.0152) * (1.126 - 0.25 * u)
    const line = 1.9802 + (p.darkElf ? 0.0066 : high ? 0.0052 : 0.0038) * u + 0.00067 * side * width
    const y = line + span * (v - 0.445) * width ** 0.79 - 0.0016 * u ** 9
    const z = dome(x - axis, y - center)
    const shade = (p.darkElf ? 0.111 + 0.405 * width : 0.108 + 0.36 * width) * (1 - 0.93 * v ** 1.8)
    const pink = 0.25 * (bell((u - 0.09) / 0.18) + bell((u - 1) / 0.22))
    return [side * x, y, z, [shade * (1 + pink), shade * (1 - pink), shade * (1 - 0.46 * pink)]]
  }
  g.bone = 'lids'
  g.grid([0xc3bcb0, 0.03, -5], distant ? 12 : 24, distant ? 4 : 8, eye)
  const [x, y, z] = eye(0.043, 0.46)
  g.oval([0x995443, 0.03, -5], x, y, z + 0.0008, 0.0032, 0.0023, 0.0018, 7, 4, 0.2 * side)
  g.bone = 'pupils'
  // Concentric rings trace the pupil, amber collarette, radial stromal
  // fibres and the dark pigment around the outer rim under the clear dome.
  const steps = distant ? 20 : 54
  g.grid(
    [p.iris, 0.03, -6, 'iris'],
    steps,
    distant ? 8 : 16,
    (u, r) => {
      const a = u * tau
      const dx = (p.darkElf ? 0.01096 : 0.00961) * r * sin(a)
      const dy = (p.darkElf ? 0.01155 : 0.01008) * r * cos(a)
      const bands = 0.048 * sin(13 * a) + 0.036 * cos(9 * a + 3 * r)
      const glow = bell((r - 0.545 + bands) / 0.149)
      const streak = 0.22 * sin(19 * a + 0.43 * cos(3 * r)) + 0.17 * cos(11 * a - 2 * r) + 0.1 * sin(6 * a)
      const mask = Math.min(1, Math.max(0, (r - 0.407) * 16)) * (1 - 0.93 * r ** 7)
      const shade =
        (p.darkElf ? 1.14 : 1) *
        (0.01 + mask * max(0.015, 0.312 + streak - 0.241 * cos(a))) *
        (1 - 0.66 * max(0, cos(a)))
      return [
        side * axis + dx,
        center + dy,
        dome(side * dx, dy) + 0.00085 + 0.0019 * (1 - r * r),
        [shade * (1 + (p.darkElf ? 0.16 : 1.24) * glow), shade, shade * (1 - 0.48 * glow)],
      ]
    },
    true,
  )
  // Small highlights follow the cornea as the pupil shifts in its socket.
  if (!distant) {
    for (const [dx, dy, rad] of [
      [0.0031, 0.0031, p.darkElf ? 0.00155 : 0.00124],
      [0.005, 0.0028, 0.00043],
    ]) {
      g.oval(
        [0xc3d7e5, 0.087, 0.49],
        side * axis + dx,
        center + dy,
        dome(dx * side, dy) + 0.00287,
        rad,
        rad,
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

export function paintEyes(g, s, p, skin, distant, at) {
  const eye = p.mage ? mageEye(g, s, p, distant) : townEye(g, s, p)
  const lady = p.mage === 'woman'
  g.bone = 'lids'
  for (const upper of [false, true]) {
    g.grid(skin, p.mage && !distant ? 28 : 16, p.mage && !distant ? 10 : 6, (u, v) => {
      const [x, y, z] = eye(u, Number(upper))
      const width = sin(u * PI)
      const spread = (0.0004 + (p.mage ? 0.016 : 0.017) * width ** 0.6) * (upper ? 1 : p.mage ? -0.73 : -0.62)
      const yy = y + spread * v
      // Ease into the surrounding skin at both margins. Follow the
      // globe through the tarsal plate, then dip into the orbital fold.
      const crease = bell((v - (upper ? 0.53 : 0.75)) * 9.6) * width
      const surface = at(x, yy)
      const curvature = 1 - v * v * (3 - 2 * v)
      const depth = p.mage
        ? surface + (z + 0.00236 - surface) * (1 - v) ** 1.62 * (1 + 0.31 * v) - 0.00081 * v
        : surface + (z + 0.0025 - at(x, y)) * curvature - 0.00067 * v + 0.00069 * width * sin(PI * v)
      const shade = p.mage
        ? Math.max(0.095, (upper ? 0.123 : 0.327) + 0.38 * v - (0.22 + 0.19 * p.age) * crease)
        : (upper ? 0.32 : 0.84) + 0.21 * v - (0.08 + 0.12 * p.age) * crease
      return [
        x,
        yy,
        depth - (upper ? 0.0015 : 0.00031) * crease,
        [shade * 1.04, shade * 0.98, shade],
        ['lids', 'head', v],
      ]
    })
    g.cord(
      upper ? soot : [0xb47565, 0.03, -5],
      Array.from({ length: 18 }, (_, j) => {
        const [x, y, z] = eye(j / 17, Number(upper))
        const thick = 0.00017 + 0.00125 * sin((PI * j) / 17) ** 0.71
        return [x, y, z + 0.0028, thick * (upper ? (lady ? 1 : 0.73) : 0.53)]
      }),
      0.0016,
      4,
    )
  }
  const lashes = p.mage && !distant ? 25 : 10
  for (let i = 0; i < lashes; i++) {
    const u = 0.18 + (0.775 * (i + 0.33 * sin(63.13 * i))) / lashes
    const [x, y, z] = eye(u, 1)
    const len = (0.004 + 0.005 * u + 0.0017 * cos(2.77 * i + s)) * (lady ? 1 : 0.75)
    const f = s * len * (u * 0.74 + 0.19 * sin(i * 7.33))
    g.cord(
      soot,
      [
        [x, y, z + 0.0028, 0.00054],
        [x + 0.29 * f, y + 0.0003, z + 0.0047, 0.00046],
        [x + f, y + (0.23 + 0.39 * u) * len, z + 0.003 + len, 0.00006],
      ],
      0.0005,
      3,
    )
  }
}

export function paintBrow(g, s, p, at, distant) {
  const strand = [
    p.darkElf ? 0x646262 : p.brine ? 0x283137 : p.mage === 'woman' ? 0x42251c : 0x302018,
    0.03,
    -3,
  ]
  const line = (u, v) => {
    const x = s * ((p.darkElf ? 0.021 : 0.016) + 0.081 * u + 0.002 * v)
    const y =
      (p.darkElf ? (p.mage === 'man' ? 2.0045 : 2.009) : p.mage === 'man' ? 1.999 : 2.003) +
      (0.012 + 0.0017 * s) * sin(u * PI * 0.79) +
      0.003 * u * s -
      0.006 * u ** 4
    const width = 0.00054 + 0.0126 * p.brow * (1 - u ** 1.65) * Math.min(1, 0.082 + 7 * u)
    return [x, y + (v - 0.35) * width]
  }
  g.bone = 'brow'
  g.grid(strand, 18, 4, (u, v) => {
    const [x, y] = line(u, v)
    return [x, y, at(x, y) + 0.00088 + 0.0007 * sin(v * PI), 1.28 + 0.98 * v]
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
        return [xx, yy, at(xx, yy) + 0.0012 + 0.00082 * sin(t * PI), 0.00007 + 0.00057 * (1 - t), tone]
      }),
      0.00077,
      3,
    )
  }
  g.bone = 'head'
}
