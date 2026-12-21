// The limbus, tear duct, iris and upper lash line share an orbital axis.
// The iris moves with the pupils. Its upper edge tucks under a lid whose
// outer vertices stay fixed to the cheekbone as the inner ones blink.
const { PI, cos, sin, exp, max } = Math
const bell = (x) => exp(-x * x)
const tau = PI * 2
const pupil = [0x0d0b0a, 0.03, -6]
const glint = [0xfff1d8, 0.1, 1.16]
const soot = [0x261815, 0.03, -3]
const axis = 0.0522
const center = 1.9843
const dome = (x, y) => 0.1608 - 0.26 * x - 13.32 * (x * x + y * y)

function mageEye(g, side, p, distant) {
  const high = p.mage === 'woman'
  const eye = (u, v) => {
    const x = 0.026 + 0.055 * u
    const width = sin(u * PI)
    const span = (high ? 0.0174 : 0.01545) * (1.126 - 0.25 * u)
    const line = 1.9815 + (high ? 0.0039 : 0.0027) * u
    const y = line + span * (v - 0.43) * width ** 0.79 - 0.0016 * u ** 9
    const z = dome(x - axis, y - center)
    const shade = (0.25 + 0.34 * width) * (1 - 0.78 * v ** 2)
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
      const dx = 0.0107 * r * sin(a)
      const dy = 0.0105 * r * cos(a)
      const bands = 0.048 * sin(13 * a) + 0.036 * cos(9 * a + 3 * r)
      const glow = bell((r - 0.545 + bands) / 0.149)
      const streak = 0.22 * sin(19 * a + 0.43 * cos(3 * r)) + 0.17 * cos(11 * a - 2 * r) + 0.1 * sin(6 * a)
      const mask = Math.min(1, Math.max(0, (r - 0.407) * 16)) * (1 - 0.93 * r ** 7)
      const shade = (0.022 + mask * max(0.015, 0.58 + streak - 0.39 * cos(a))) * (1 - 0.49 * max(0, cos(a)))
      return [
        side * axis + dx,
        center + dy,
        dome(side * dx, dy) + 0.00085 + 0.0019 * (1 - r * r),
        [shade * (1 + 1.24 * glow), shade, shade * (1 - 0.48 * glow)],
      ]
    },
    true,
  )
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
      0.46 + w * 0.41 - 0.21 * v * v,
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
      const spread = (0.0004 + 0.017 * width ** 0.6) * (upper ? 1 : p.mage ? -0.73 : -0.62)
      const yy = y + spread * v
      // Ease into the surrounding skin at both margins. Follow the
      // globe through the tarsal plate, then dip into the orbital fold.
      const crease = bell((v - (upper ? 0.53 : 0.75)) * 9.6) * width
      const surface = at(x, yy)
      const curvature = 1 - v * v * (3 - 2 * v)
      const depth =
        surface + (z + 0.0025 - at(x, y)) * curvature - 0.00067 * v + 0.00069 * width * sin(PI * v)
      const shade = (upper ? 0.32 : 0.84) + 0.21 * v - (0.08 + 0.12 * p.age) * crease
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
    const f = s * len * (u + 0.19 * sin(i * 7.33))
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
  const strand = [p.mage === 'woman' ? 0x543225 : 0x37251b, 0.03, -3]
  const line = (u, v) => {
    const x = s * (0.0185 + 0.079 * u + 0.002 * v)
    const y =
      (p.mage === 'man' ? 2.002 : 2.004) + 0.013 * sin(u * PI * 0.838) + 0.0017 * u * s - 0.008 * u ** 4
    const width = 0.0006 + 0.012 * p.brow * (1 - u ** 1.65) * Math.min(1, 0.21 + 14 * u)
    return [x, y + (v - 0.35) * width]
  }
  g.bone = 'brow'
  g.grid(strand, 18, 4, (u, v) => {
    const [x, y] = line(u, v)
    return [x, y, at(x, y) + 0.00088 + 0.0007 * sin(v * PI), 1.14 + 0.52 * v]
  })
  const count = distant ? 12 : 56
  for (let i = 0; i < count; i++) {
    const u = (i + 0.25 + 0.2 * sin(i * 9.3)) / count
    const tone = 1.27 + 0.54 * cos(4.34 * i)
    const [x, y] = line(u, 0.12 + 0.31 * sin(i * 5.91))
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
