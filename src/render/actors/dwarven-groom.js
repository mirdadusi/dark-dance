// The same eye, lip and brow rig drives all three lineages. The high cheeks,
// broad mandible and heavy brow sit in bind space before the neck is scaled.
export function dwarfHead(lady) {
  return {
    mage: lady ? 'woman' : 'man',
    dwarf: true,
    skin: lady ? 0xd79c7c : 0xb77a58,
    hair: lady ? 0x75371e : 0x76361d,
    iris: lady ? 0x66b2b7 : 0x89bdce,
    jaw: lady ? 1.028 : 1.192,
    brow: lady ? 0.93 : 1.226,
    age: lady ? 0.51 : 0.86,
    nose: lady ? 0.973 : 1.163,
  }
}

const { abs, sin, cos, PI } = Math
const copper = [0xbf713c, 0.56]
const edge = [0xf8c982, 0.54]
const garnet = [0x963b20, 0.09, 0.62]
const wire = (color) => [color, 0.03, -8]
const trace = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))
const umber = [0x542d21, 0x78422e, 0xa6643f, 0x653722, 0x8d5031]
const silver = [0x6a5246, 0xc0ad99, 0xe3cdba, 0x9f8773, 0xccb39b]

// Three flattened crossings make one braid. The lower ferrules are flared,
// with chased edges either side of a red enamel boss.
function braid(g, path, width, colors, close, turns) {
  for (let j = 0; j < 3; j++) {
    g.cord(
      wire(colors[j]),
      trace(close ? 52 : 26, (t) => {
        const [x, y, z] = path(t)
        const phase = 2 * PI * (turns * t + j / 3)
        const r = width * (1 - 0.41 * t)
        return [
          x + r * sin(phase),
          y,
          z + 0.43 * r * sin(phase * 2),
          r * (0.73 + 0.16 * cos(phase * 2)),
          0.74 + 0.23 * sin(phase * 2),
        ]
      }),
      width,
      close ? 7 : 4,
    )
  }
  const [x, y, z] = path(0.94)
  for (const d of [-1, 0, 1]) {
    const r = width * (d ? 1.26 : 1.17)
    g.shell(
      d ? edge : copper,
      x,
      z,
      [
        [y + (d - 0.5) * width * 0.61, r],
        [y + (d + 0.5) * width * 0.61, r],
      ],
      10,
    )
  }
  g.oval(garnet, x, y, z + 1.14 * width, 0.5 * width, 0.77 * width, 0.23 * width, 6, 4)
}

function beard(g, at, close, colors) {
  // A convex foundation, tapering into two tied braids. Strands root in
  // the actual sculpt and travel over the jaw so it can open during speech.
  g.bone = 'jaw'
  const contour = (t, v, d = 0) => {
    const x = t * 0.134
    const top = 1.867 + 0.093 * abs(t) ** 2.4 + 0.006 * cos(t * 17)
    const bottom = 1.649 + 0.074 * t * t - 0.014 * cos(t * 11)
    const z = at(x, top)
    const bell = sin(PI * v)
    return [
      x * (1 + 0.11 * bell - 0.58 * v * v) + 0.0071 * bell * sin(12 * t + 7 * v),
      top + (bottom - top) * v,
      z * (1 - v) + v * (0.249 - 0.047 * t * t) + (0.042 + 0.005 * sin(16 * t + 7 * v)) * bell + d,
      0.57 + 0.37 * bell,
    ]
  }
  g.grid(wire(colors[0]), close ? 48 : 20, 11, (u, v) => contour(u * 2 - 1, v))
  g.oval(wire(colors[0]), 0, 1.783, 0.106, 0.114, 0.104, 0.051, 18, 8)
  // Shallow, overlapping locks form the volume. Stray guard hairs share
  // their curved path and peel away over the jaw in the close model.
  const flow = (t, a, curl, lift) => {
    const v = 0.004 + 0.991 * t
    const [x, y, z, shade] = contour(a, v, lift)
    const swell = sin(PI * t)
    return [
      x + swell * (0.0066 * sin(13.4 * a + t * 9.6) + curl * 0.0031 * cos(13 * t + a)),
      y + 0.011 * t * cos(16 * a + curl * 0.45) + 0.0038 * curl * (1 - t),
      z + 0.004 * swell * sin(5 * t + 21 * a + curl * 0.47),
      shade * (0.8 + 0.16 * curl + 0.15 * sin(24 * a + t * 5)),
    ]
  }
  // A short, tapered tuft below the lip meets the long foundation and
  // covers the jaw hinge when the mouth opens during a spell.
  if (close)
    for (let i = 0; i < 17; i++) {
      const u = i / 8 - 1
      const x = 0.024 * u,
        y = 1.871 + 0.0015 * sin(i * 3.1)
      const z = at(x, y)
      g.cord(
        wire(colors[i % 5]),
        trace(8, (v) => {
          const curve = sin(v * PI)
          return [
            x * (1 - 0.31 * v) + 0.0021 * curve * cos(i * 4.22),
            y - 0.047 * v + 0.009 * v * u * u,
            z * (1 - v) + v * 0.203 + 0.004 * curve,
            0.00006 + 0.00275 * curve ** 0.41,
            0.45 + 0.31 * v,
          ]
        }),
        0.001,
        3,
      )
    }
  const locks = close ? 39 : 28
  for (let i = 0; i < locks; i++) {
    const middle = (2 * (i + 0.5)) / locks - 1
    const curl = sin(i * 7.9)
    g.grid(wire(colors[i % 5]), 4, close ? 15 : 8, (u, t) => {
      const ridge = sin(PI * u)
      const width = (0.92 + 0.71 * sin(PI * t)) / locks
      const lift = 0.0007 + (0.0033 + 0.0038 * ridge) * sin(PI * t)
      const [x, y, z, shade] = flow(t, middle + width * (2 * u - 1), curl, lift)
      return [x, y - 0.008 * t * ridge, z, shade * (0.51 + 0.58 * ridge)]
    })
  }
  if (close) {
    for (let i = 0; i < 128; i++) {
      const a = (i + 0.5 + 0.28 * sin(i * 12.21)) / 64 - 1
      const curl = sin(i * 2.9)
      g.cord(
        wire(colors[(i + 2) % 5]),
        trace(12, (t) => {
          const arc = sin(PI * t)
          const [x, y, z, shade] = flow(t, a, curl, 0.0009 + arc * (0.008 + 0.0041 * sin(i * 18.37)))
          return [
            x + 0.0027 * sin(i * 17 + 12 * t),
            y + 0.009 * sin(7 * i + t),
            z,
            0.00014 + 0.00069 * arc,
            shade * 1.39,
          ]
        }),
        0.001,
        3,
      )
    }
  }
  for (const s of [-1, 1]) {
    braid(
      g,
      (t) => [
        s * (0.116 - 0.079 * t + 0.007 * sin(t * 4.6)),
        1.854 - 0.241 * t,
        0.153 + 0.095 * t + 0.025 * sin(PI * t),
      ],
      0.018,
      colors,
      close,
      3,
    )
    g.bone = 'head'
    // The mustache lifts away from the mobile lip and curves back into
    // the beard at the corners of the mouth.
    // A soft undercoat connects sparse projecting guard hairs to the
    // philtrum. The upper edge follows the skull while the jaw speaks.
    g.grid(wire(colors[0]), close ? 16 : 9, close ? 8 : 4, (u, v) => {
      const x = s * (0.001 + u * 0.043 + v * (0.002 + u * 0.045))
      const y = 1.913 - 0.015 * u * u - (0.019 + 0.047 * u * u) * v
      const root = at(s * (0.001 + u * 0.043), 1.913 - 0.015 * u * u)
      const z = root * (1 - v) + v * (0.177 - 0.004 * u) + 0.011 * sin(PI * v)
      return [x, y, z, 0.62 + 0.22 * sin(PI * v) + 0.23 * cos(41 * u)]
    })
    const n = close ? 44 : 11
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      const y0 = 1.913 - 0.018 * t * t + 0.0031 * sin(i * 32.6)
      const x0 = s * (0.001 + 0.041 * t)
      const z0 = at(x0, y0) + 0.0023 * cos(i * 24)
      g.cord(
        wire(colors[i % 5]),
        trace(close ? 11 : 6, (v) => [
          x0 * (1 - v) + s * (0.006 + 0.092 * t + 0.007 * sin(4 * t) + 0.0035 * sin(6 * v + 2 * i)) * v,
          y0 - (0.021 + 0.046 * t * t + 0.0086 * sin(21.83 * i)) * v ** 1.47 - 0.006 * sin(v * PI),
          z0 * (1 - v) + (0.182 + 0.006 * cos(43 * i)) * v + 0.012 * sin(PI * v),
          0.00016 + (close ? 0.00146 + 0.00067 * cos(i * 2.7) : 0.008) * sin(PI * v) ** 0.36,
          0.58 + 0.29 * sin(PI * v) + 0.09 * cos(4.23 * i),
        ]),
        0.002,
        4,
      )
    }
    g.bone = 'jaw'
  }
}

export function dwarfGroom(g, lady, close, at, elder = false) {
  const colors = elder ? silver : umber
  if (!lady) beard(g, at, close, colors)
  g.bone = 'head'
  for (const s of [-1, 1]) {
    g.bone = 'head'
    // The upper braid is swept from the temple towards the occiput.
    braid(
      g,
      (t) => {
        const a = 0.57 + 1.94 * t
        return [s * 0.167 * sin(a), 2.081 - 0.16 * t + 0.042 * sin(PI * t), 0.191 * cos(a)]
      },
      0.014,
      colors,
      close,
      3,
    )
    if (lady) {
      braid(
        g,
        (t) => [s * (0.131 + 0.031 * sin(t * PI) + 0.015 * t), 2.048 - 0.332 * t, 0.098 + 0.049 * t * t],
        0.017,
        colors,
        close,
        4,
      )
      g.oval(edge, 0.17 * s, 1.892, 0.027, 0.014, 0.024, 0.016, 8, 6)
      g.oval(garnet, 0.17 * s, 1.87, 0.032, 0.011, 0.021, 0.01, 6, 4)
    }
    if (!elder) g.bone = 'diadem'
    // A forged copper circlet sits proud of the hairline, with a single
    // drop that clears the brows when the expression bones move.
    for (const d of [-1, 1]) {
      g.cord(
        d > 0 ? edge : copper,
        trace(18, (t) => {
          const a = t * 1.67
          return [
            s * 0.174 * sin(a),
            2.054 + 0.013 * d + 0.031 * sin(4 * t),
            0.194 * cos(a),
            0.004 + 0.004 * t,
          ]
        }),
        0.004,
        6,
      )
    }
    for (let j = 1; j <= 7; j++) {
      const t = j / 9
      g.oval(
        j % 2 ? edge : copper,
        s * 0.174 * sin(1.67 * t),
        2.054 + 0.031 * sin(4 * t),
        0.194 * cos(1.67 * t),
        0.007,
        0.014,
        0.007,
        5,
        4,
        s * 0.51,
      )
    }
  }
  g.oval(edge, 0, 2.053, 0.195, 0.024, 0.032, 0.009, 4, 4)
  g.oval(garnet, 0, 2.053, 0.201, 0.015, 0.022, 0.008, 5, 4)
}
