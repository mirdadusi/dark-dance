// The reaper's mirrored fronds and the king's old gilded roots are
// layered over their original skulls. All surfaces stay on the same
// skeleton, with tarnished metal, enamel, bone and a wet mouth lining.
const { PI, sin, cos } = Math
const line = (n, fn) => Array.from({ length: n + 1 }, (_, j) => fn(j / n))
const iron = [0x27343c, 0.46]
const shell = [0x928e73, 0.04, -4]
const enamel = [0x247675, 0.31]
const flesh = [0x642e32, 0.03, -7]

// A curled rib rolls away from the brow and forms a cup around
// the temple. The two sides share a spline but have distinct flutes.
function frond(g, s, { trim, gem }) {
  const leaf = (u, v, d = 0) => {
    const w = Math.sin(u * PI)
    const blade = 0.32 + 0.68 * w ** 0.59
    const groove = 0.032 * Math.sin(PI * 6 * u)
    return [
      s * (0.018 + 0.153 * u + 0.109 * v * blade + 0.019 * sin(5 * u)),
      2.083 - 0.049 * u + v * (0.39 - 0.201 * u) * blade,
      0.244 - 0.082 * u - 0.092 * v + v * groove + 0.024 * w + d,
      0.77 + 0.12 * cos(12 * PI * u) + 0.11 * Math.sin(PI * v),
    ]
  }
  g.grid([0x2d6877, 0.43], 36, 12, (u, v) => leaf(u, v))
  for (const h of [0.11, 0.75, 0.927])
    g.grid(h === 0.75 ? enamel : trim, 30, 1, (u, v) => leaf(u, h + 0.063 * v, 0.005))
  for (let i = 0; i < 7; i++) {
    const u = i / 6
    g.cord(
      trim,
      line(9, (t) => [...leaf(u, t, 0.004).slice(0, 3), 0.007 - 0.005 * t]),
      0.004,
      5,
    )
    const [x, y, z] = leaf(u, 1, 0.005)
    g.oval([gem[0], 0.07, 0.39], x, y, z, 0.0042, 0.007, 0.0042, 6, 3)
  }
  // Coiling silver wire follows the rim of the cheek guard, contouring
  // the skull and terminating in a dark mother-of-pearl inlay.
  g.cord(
    trim,
    line(31, (t) => {
      const a = t * 2.9 * PI
      const r = 0.052 * (1 - t)
      return [
        s * (0.147 + cos(a) * r),
        1.914 + sin(a) * r,
        0.193 - 0.77 * r * cos(a),
        0.002 + 0.003 * (1 - t),
      ]
    }),
    0.005,
    5,
  )
  g.oval(enamel, 0.15 * s, 1.914, 0.196, 0.016, 0.018, 0.012, 8, 4)
  g.oval(gem, 0.15 * s, 1.914, 0.204, 0.009, 0.011, 0.008, 7, 3)
}

function roots(g, s, { trim, plate, gem }) {
  // Split the triangular voids between the crown points with two
  // interlaced rows. Striping within the bright rims reveals the depth.
  for (let i = 0; i < 4; i++) {
    const head = (i * 2 * PI) / 13,
      span = (2 * PI) / 13
    const rise = 0.22 + 0.12 * cos(head) ** 2 + 0.11 * cos(5 * head)
    const trace = (t, lobe) => {
      const arch = 0.103 * sin(PI * t)
      const a = head + span * (0.5 + 0.47 * lobe * sin(PI * t))
      const r = 0.227 + 0.039 * t + 0.01 * cos(PI * t)
      return [s * r * sin(a), 2.114 + t * 0.17 + arch, r * cos(a)]
    }
    for (const sign of [-1, 1]) {
      g.cord(
        iron,
        line(13, (t) => [...trace(t, sign), 0.009 - 0.005 * t]),
        0.01,
        5,
      )
      g.cord(
        trim,
        line(13, (t) => {
          const [x, y, z] = trace(t, sign)
          return [x + 0.004 * s, y, z + 0.004, 0.004 - 0.002 * t]
        }),
        0.004,
        4,
      )
    }
    const a = head + 0.5 * span
    g.oval([gem[0], 0.04, 0.42], s * 0.254 * sin(a), 2.265, 0.254 * cos(a), 0.012, 0.025, 0.012, 5, 4)
    g.cord(
      plate,
      line(8, (t) => [
        s * (0.229 + 0.034 * t) * sin(head),
        2.161 + 0.94 * rise * t,
        (0.282 - 0.01 * t) * cos(head),
        0.012 - 0.01 * t,
      ]),
      0.01,
      4,
    )
  }
  for (let i = 0; i < 3; i++) {
    const gill = (t, v, d = 0) => {
      const a = 0.27 + 0.78 * t
      const w = sin(PI * t)
      const r = 0.162 + 0.027 * i + 0.023 * w + 0.018 * v
      return [
        s * r * sin(a),
        1.937 + 0.036 * t - 0.031 * i - 0.068 * v * w,
        0.127 + 0.124 * cos(a) - 0.028 * i + d,
        0.65 + 0.29 * w,
      ]
    }
    g.grid(plate, 14, 4, (u, v) => gill(u, v))
    g.grid(trim, 14, 1, (u, v) => gill(u, 0.8 + 0.18 * v, 0.005))
  }
}

export function orchardFittings(g, grove, palette) {
  g.bone = 'head'
  for (const s of [-1, 1]) {
    if (grove) frond(g, s, palette)
    else roots(g, s, palette)
    // The ligament is split between the opening lower mandible and
    // the temple. A slight irregularity prevents mirror-perfect gums.
    for (let i = 0; i < 4; i++) {
      const radius = 0.093 + 0.008 * i
      g.cord(
        flesh,
        line(7, (t) => [
          s * (radius - 0.012 * sin(PI * t)),
          1.921 - 0.101 * t,
          0.208 - 0.012 * i + 0.011 * sin(PI * t),
          0.004 + 0.005 * (2 * t - 1) ** 2,
          0.58 + 0.21 * cos(i + t),
          ['head', 'jaw', t],
        ]),
        0.008,
        4,
      )
    }
  }
  g.bone = 'jaw'
  g.oval(flesh, 0, 1.839, 0.184, 0.076, 0.022, 0.065, 14, 8)
  for (const s of [-1, 1]) {
    g.cord(
      [0x8e4845, 0.03, -7],
      line(11, (t) => [
        s * (0.004 + 0.014 * sin(PI * t)),
        1.852 + 0.003 * sin(PI * t),
        0.153 + 0.082 * t,
        0.003 + 0.004 * sin(PI * t),
      ]),
      0.004,
      5,
    )
    // Teeth emerge through a fascia following the mandible.
    g.cord(
      shell,
      line(11, (t) => [
        s * (0.026 + 0.091 * t),
        1.803 + 0.009 * cos(t * 3 * PI),
        0.273 - 0.082 * t * t,
        0.005 + 0.004 * t,
      ]),
      0.005,
      4,
    )
  }
  g.bone = 'hand1'
  if (!grove) {
    // A fluted ferrule seats the old fork directly in its shaft.
    g.shell(
      iron,
      0.346,
      0.1,
      [
        [2.057, 0.037],
        [2.114, 0.061],
        [2.21, 0.047],
        [2.284, 0.078],
      ],
      13,
    )
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      g.cord(
        palette.trim,
        line(5, (t) => [0.346 + 0.058 * sin(a + t), 2.102 + 0.147 * t, 0.1 + 0.058 * cos(a + t), 0.005]),
        0.005,
        4,
      )
    }
  }
}
