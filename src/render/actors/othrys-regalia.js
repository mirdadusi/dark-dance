// The returned wardens share their original skeleton. Emboss the mask
// around the existing eye cavity, leaving the jaw and slit unobstructed.
const { sin, cos, PI } = Math
const iron = [0x312c29, 0.61]
const silver = [0xcebe95, 0.53]
const dark = [0x191416, 0.19]
const line = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))

function socket(g, side, forge, { trim, plate }) {
  // Three fluted flanges end at the hinge beside the horn.
  const ledge = (u, v) => {
    const arc = sin(PI * u)
    const rise = 0.016 * arc + 0.0026
    const scallop = sin(5 * PI * v)
    return [
      side * (0.014 + 0.152 * u),
      1.985 + 0.071 * u + 0.014 * arc + v * rise,
      0.272 - 0.093 * u * u + 0.004 * arc * scallop - v * 0.004,
      0.83 + 0.154 * arc + 0.18 * scallop,
    ]
  }
  g.grid(forge ? plate : trim, 18, 8, ledge)
  for (const edge of [0, 1]) {
    g.cord(
      edge ? trim : iron,
      line(18, (u) => [...ledge(u, edge).slice(0, 3), 0.001 + 0.0021 * sin(PI * u)]),
      0.003,
      5,
    )
  }
  for (const u of [0.17, 0.38, 0.63, 0.86]) {
    const [x, y, z] = ledge(u, 0.54)
    g.oval(dark, x, y, z, 0.0058, 0.0058, 0.004, 6, 3)
    g.oval(silver, x, y, z + 0.003, 0.004, 0.004, 0.003, 6, 3)
  }
  // Firelight along the lower margin and a narrow, wet highlight.
  const rim = (t) => 0.075 + t * 0.854
  g.cord(
    iron,
    line(14, (t) => {
      const u = rim(t)
      return [
        side * (0.024 + 0.117 * u),
        1.971 + 0.036 * u - 0.027 * sin(PI * u) ** 0.65,
        0.247 - 0.049 * u * u,
        0.0007 + 0.0038 * sin(t * PI),
      ]
    }),
    0.003,
    5,
  )
  g.oval([0xffdfbc, 0.04, 0.88], side * 0.081 - 0.006, 1.989, 0.252, 0.0021, 0.0029, 0.0016, 6, 3)
  const pin = (t) => [side * (0.192 - 0.034 * t), 1.941 - 0.046 * t, 0.108 + 0.039 * t]
  for (const t of [0, 0.68]) {
    const [x, y, z] = pin(t)
    g.oval(iron, x, y, z, 0.02, 0.021, 0.017, 8, 4)
    g.oval(silver, x + side * 0.008, y, z + 0.013, 0.011, 0.012, 0.01, 7, 4)
  }
}

// A stepped bezel and inset channel pick up the forge light along
// each forward-facing plate of Kharon's crown.
function crown(g, { trim, gem }) {
  for (let i = -3; i <= 3; i++) {
    const a = (i * 2 * PI) / 13
    const h = 0.22 + 0.12 * cos(a) ** 2 + 0.11 * cos(5 * a)
    const facet = (t, u, lift = 0) => {
      const r = 0.224 + 0.041 * t + 0.057 * (1 - t) + lift
      const w = u * 0.027 * (0.39 + 0.61 * sin(PI * t)) * (1 - t)
      return [
        r * sin(a) + w * cos(a),
        2.178 + h * t,
        r * cos(a) - w * sin(a),
        0.013 * (1 - t) * (0.31 + sin(PI * t)),
      ]
    }
    g.cord(
      iron,
      line(9, (t) => facet(t, 0)),
      0.016,
      6,
    )
    for (const u of [-1, 1]) {
      g.cord(
        trim,
        line(9, (t) => {
          const [x, y, z, r] = facet(t, u, 0.003)
          return [x, y, z, r * 0.31 + 0.00032]
        }),
        0.003,
        4,
      )
    }
    const [x, y, z] = facet(0.254, 0, 0.009)
    g.oval([gem[0], 0.07, 0.54], x, y, z, 0.008, 0.025, 0.008, 5, 3)
  }
}

export function starFittings(g, forge, palette) {
  g.bone = 'head'
  if (!forge) crown(g, palette)
  for (const s of [-1, 1]) socket(g, s, forge, palette)
  // Brass knuckles above the existing articulated grip. Keep all four
  // on the wrist bone with their plate strips, including in recovery.
  for (const s of [-1, 1]) {
    g.bone = 'hand' + s
    for (let i = 0; i < 4; i++) {
      const radius = 0.079 - 0.002 * i
      const ring = (u, d) => [
        s * (0.346 + (radius + d) * cos(u)),
        1.0 - 0.033 * i + 0.008 * sin(u),
        0.095 + (radius + d) * sin(u),
      ]
      g.cord(
        palette.trim,
        line(10, (t) => [...ring(2.49 * t - 0.24, 0), 0.002 + 0.002 * sin(PI * t)]),
        0.004,
        4,
      )
      g.oval(iron, ...ring(1.22, 0), 0.018, 0.013, 0.008, 6, 3)
      g.oval(silver, ...ring(1.22, 0.008), 0.008, 0.008, 0.005, 5, 3)
    }
  }
}
