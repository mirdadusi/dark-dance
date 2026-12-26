// The same profiles drive the armor, welt, groove and stitching. Small
// offsets from each profile keep the inlaid details in place across tiers.
const { PI, sin, cos, sqrt } = Math
const tau = PI * 2
const iron = [0x232124, 0.41]
const brass = [0xa17542, 0.44]
const leather = [0x291e17, 0.034, -1]
const stitch = [0xb69b77, 0.025]
const path = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))

export function* cuirass(g, tier, plate, trim) {
  g.bone = 'spine'
  for (let i = 0; i < 3; i++) {
    yield
    const layer = (a, v, offset = 0) => {
      const front = Math.max(0, cos(a))
      const hem = 0.058 * front ** 4 + 0.018 * front ** 26
      const center = Math.pow(front, 72)
      // A compact ring samples one crest per flute. Keep the valleys
      // shallow enough that the braid and rivet seats clear those chords.
      const ridge = 0.0036 * cos(16 * a) * front ** 2 * sin(v * PI) ** 2
      const r = 0.009 * sin(PI * v) + 0.002 * center + ridge + offset
      const x = (0.232 + 0.018 * i + r) * sin(a)
      const y = 1.293 + 0.111 * i + 0.165 * v - hem
      const z = (0.174 + 0.019 * i + r + 0.007 * center) * cos(a)
      const shade = 0.42 + 0.51 * sin(v * PI) + 0.17 * center + 0.22 * cos(a * 16) * front ** 2
      return [x, y, z, shade]
    }
    const rolled = (u, v) => layer(tau * u, 0.083 * v, 0.003 + 0.003 * sin(PI * v))
    g.grid(plate, 48, 8, (u, v) => layer(tau * u, v), true)
    g.grid(tier ? iron : leather, 48, 2, rolled, true)
    g.grid(tier ? trim : leather, 48, 1, (u, v) => layer(tau * u, 0.024 + 0.028 * v, 0.007), true)
    g.grid(tier ? iron : stitch, 48, 1, (u, v) => layer(u * tau, 0.195 + 0.014 * v, 0.0019), true)
    // Paired rivets and engraved laurel across the front of each lame.
    for (const s of [-1, 1]) {
      const sweep = tier === 5 || tier === 7 ? 0.145 : 0.082
      for (let j = 0; j < 4; j++) {
        const a = 0.205 + 0.285 * j
        const [x, y, z] = layer(s * a, 0.14, 0.003)
        g.oval(tier === 0 ? brass : trim, x, y, z, 0.0072, 0.0072, 0.0072, 6, 3)
        // Dark undercut around the rivet head and a raised brass seat.
        // Following the bend gives the fasteners a flush contact shadow.
        g.grid(
          tier ? iron : leather,
          8,
          2,
          (u, v) =>
            layer(
              s * (a + (0.024 + 0.029 * v) * sin(tau * u)),
              0.14 + (0.034 + 0.035 * v) * cos(tau * u),
              0.0014 + 0.0029 * (1 - v),
            ),
          true,
        )
        if (!tier) continue
        for (const dir of [-1, 1]) {
          const leaf = (u, v) => {
            const w = sin(u * PI)
            return layer(
              s * (a + 0.028 + 0.204 * u),
              0.228 + u * 0.14 + (sweep * w + 0.028 * w * (2 * v - 1)) * dir,
              0.0038,
            )
          }
          g.grid(j % 2 ? brass : trim, 9, 2, leaf)
          if (tier < 6 && i < 2) {
            // Chase a second cut across the first for a braided knot.
            g.grid(j % 2 ? trim : brass, 13, 2, (u, v) =>
              layer(
                s * (a + 0.028 + 0.204 * u),
                0.228 + 0.14 * u + dir * (0.72 * sweep * sin(u * tau) + 0.014 * (2 * v - 1)),
                0.0032 + 0.00155 * dir * cos(u * PI),
              ),
            )
          }
        }
      }
      if (tier === 0) {
        for (let j = 0; j < 25; j++) {
          const a = 0.047 * j
          g.grid(stitch, 2, 1, (u, v) =>
            layer(s * (a + 0.026 * u), 0.125 + 0.023 * v, 0.0018 + 0.001 * sin(u * PI)),
          )
        }
      }
    }
  }
}

export function celestialPlate(g, lunar, plate, trim) {
  const sun = !lunar
  // Hammered oval breastplate with paired emblems for the two relics.
  const relief = (a, r, d = 0) => {
    const rim = 0.004 * cos(a * 26) * sin(PI * r) ** 2
    return [
      0.259 * r * sin(a),
      1.502 + 0.244 * r * cos(a),
      0.112 + 0.145 * sqrt(Math.max(0, 1 - r * r)) + rim + d,
      0.9 - 0.59 * r ** 5 + 0.14 * cos(a * 26),
    ]
  }
  g.grid(plate, 66, 11, (u, v) => relief(tau * u, v), true)
  for (const [r, material, w] of [
    [0.57, iron, 0.072],
    [0.59, trim, 0.022],
    [0.797, trim, 0.011],
  ]) {
    g.grid(material, 66, 2, (u, v) => relief(tau * u, r + v * w, 0.003 + 0.002 * sin(v * PI)), true)
  }
  for (let i = 0; i < 26; i++) {
    const angle = (tau * i) / 26
    const h = (i % 2 ? 0.24 : 0.185) * (sun ? 1 : 0.75)
    for (const side of [-1, 1]) {
      g.grid(i % 2 ? trim : brass, 2, 8, (u, v) =>
        relief(
          angle + side * 0.078 * (1 - v) * (sun ? 1 : sin(v * PI)) + 0.017 * sin(PI * v) * u,
          0.633 + h * v,
          0.005 + 0.001 * sin(u * PI),
        ),
      )
    }
    // Paired arcs scallop the bezel around the celestial relic. Relief
    // rises at midspan so each arch picks up the key light separately.
    for (const side of [-1, 1]) {
      g.grid(i % 2 === 0 ? trim : brass, 7, 2, (u, v) => {
        const sweep = sin(u * PI)
        return relief(
          angle + (u * tau) / 26,
          0.551 + side * 0.033 * sweep + 0.014 * (v - 0.5),
          0.0056 + 0.0017 * sweep + 0.001 * sin(v * PI),
        )
      })
    }
    const [x, y, z] = relief(angle, 0.53, 0.003)
    g.oval(i % 2 ? brass : trim, x, y, z, 0.005, 0.005, 0.006, 5, 3)
  }
  if (lunar) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * 1.35 + 0.63
      const b = a + 0.127
      g.cord(
        trim,
        path(12, (t) => relief(a + (b - a) * t, 0.344 + 0.032 * sin(PI * t), 0.004).slice(0, 3)),
        0.0016,
        3,
      )
    }
  }
}

// A curved skirt of interlocking steel links covers the gap between the
// plates and the top of each boot. Blend into both thighs while striding.
export function hauberk(g, trim) {
  const chain = [0x675e51, 0.53, -10, 'mail']
  g.bone = 'hips'
  const panel = (u, v, d = 0) => {
    const t = u * 2 - 1
    const width = 0.152 + 0.031 * v
    const x = t * width
    const depth = 0.178 + 0.053 * v - 0.043 * t * t + 0.007 * cos(6 * t) * v + d
    const y = 1.147 - 0.45 * v + 0.081 * t * t * v
    return [
      x,
      y,
      depth,
      0.43 + 0.31 * cos(4.7 * v - 0.031) + 0.18 * cos(t * 4.8),
      ['hips', 'leg-1', v * (1 - t) * 0.342, 'leg1', v * (1 + t) * 0.342],
    ]
  }
  g.grid(chain, 18, 8, (u, v) => panel(u, v))
  for (const a of [0.92, 0.975]) g.grid(trim, 18, 1, (u, v) => panel(u, a + v * 0.025, 0.004))
  for (const s of [-1, 1]) {
    g.bone = 'arm' + s
    g.shell(
      chain,
      s * 0.322,
      0,
      [
        [1.31, 0.091],
        [1.347, 0.109],
        [1.415, 0.12],
        [1.508, 0.138],
        [1.566, 0.132],
      ],
      18,
    )
    g.shell(
      trim,
      s * 0.322,
      0,
      [
        [1.332, 0.106],
        [1.346, 0.112],
      ],
      18,
    )
    // Raised bosses pin the rim of the vambrace into the mail.
    g.bone = 'elbow' + s
    for (let i = 0; i < 5; i++) {
      const a = i * 0.552 - 0.99
      const z = 0.129 * cos(a) + 0.008
      g.oval(trim, s * (0.337 + 0.106 * sin(a)), 1.26, z, 0.011, 0.011, 0.01, 5, 3)
    }
  }
}
