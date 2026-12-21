import { Vector3 } from 'three'
// Sweep the ear back off the cheekbone. The helix curls towards the
// viewer around a recessed concha and a hollow behind the silver ear cuff.
const { PI, cos, sin, abs, pow } = Math
const tau = 2 * PI
const copper = [0xc5894f, 0.55]
const gold = [0xffd388, 0.54]
const amber = [0xffbd66, 0.088, 0.69]
const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i))

export function elvenFeatures(g, p, at, distant) {
  const skin = [p.skin, 0.03, -2]
  g.bone = 'head'
  for (const s of [-1, 1]) {
    const reach = p.age > 0.85 ? 0.254 : 0.274
    const ear = (t, a) => {
      const u = 1 - t
      const w = 0.042 * pow(u, 1.32) * (0.92 + 0.17 * sin(PI * t))
      const inner = cos(a)
      const helix = pow(abs(sin(a)), 4)
      const ridge = 0.004 * cos(3 * a) * sin(PI * t)
      const x = 0.122 * (1 - t) + reach * t + 0.009 * sin(PI * t) - 0.008 * sin(a) * u
      const y = 1.958 + 0.068 * t + 0.064 * t * t + w * sin(a) + 0.008 * sin(PI * t)
      const z = 0.018 - 0.077 * t - 0.052 * t * t + u * (inner * 0.021 + 0.023 * helix - 0.012) + ridge
      const tone = 0.48 + 0.51 * helix + 0.13 * sin(a) - 0.28 * sin(PI * t)
      return [s * x, y, z, [tone * 1.04, tone, tone]]
    }
    g.grid(skin, distant ? 8 : 12, distant ? 6 : 11, (u, t) => ear(t, tau * u), true)
    for (const upper of [-1, 1]) {
      g.cord(
        skin,
        line(distant ? 6 : 11, (t) => {
          const [x, y, z] = ear(t, upper * 1.13)
          return [x, y, z + 0.004 * (1 - t), 0.00013 + 0.0061 * (1 - t), 0.59 + 0.24 * upper + 0.15 * t]
        }),
        0.01,
        4,
      )
    }
    const root = ear(0.26, -0.77)
    for (const sign of [-1, 1]) {
      // The clasp forks along the upper and lower folds, converging
      // towards the point. Its seams remain visible from behind.
      g.cord(
        copper,
        line(7, (t) => {
          const [x, y, z] = ear(0.16 + 0.651 * t, sign * (1.053 - 0.35 * t))
          return [x, y, z + 0.005, 0.00013 + 0.00327 * (1 - t)]
        }),
        0.01,
        4,
      )
    }
    for (const t of [0.29, 0.384]) {
      g.cord(
        gold,
        line(13, (u) => {
          const a = tau * u
          const [x, y, z] = ear(t, a)
          return [x, y + 0.004 * sin(a), z + 0.009 * cos(a), 0.00169]
        }),
        0.003,
        4,
      )
    }
    const [x, y, z] = root
    g.oval(gold, x, y, z + 0.011, 0.008, 0.014, 0.006, 6, 3)
    g.oval(amber, x, y, z + 0.018, 0.004, 0.008, 0.003, 5, 3)
    g.cord(
      gold,
      [
        [x, y, z + 0.015],
        [x + s * 0.004, y - 0.045, z + 0.019],
      ],
      0.0018,
      4,
    )
    g.oval(copper, x + s * 0.004, y - 0.065, z + 0.018, 0.013, 0.024, 0.009, 5, 3)
    g.oval(amber, x + s * 0.004, y - 0.065, z + 0.027, 0.007, 0.015, 0.006, 5, 3)
    // A dotted arc follows the cheekbone, anchored in the face mesh.
    for (let i = 0; i < 8; i++) {
      const u = i / 7,
        x = s * (0.033 + 0.065 * u)
      const y = 1.956 + 0.018 * u ** 2 - 0.003 * sin(PI * u)
      const r = [0.001, 0.00194, 0.00138, 0.00073][i % 4]
      g.oval(i % 4 === 1 ? amber : gold, x, y, at(x, y) + 0.00085, r, r * (i === 5 ? 1.87 : 1), 0.0014, 5, 3)
    }
  }
}

// Sweep independent locks from the parting, across the skull and down
// either side of the cloak. Width and depth taper separately. A guide
// strand never leaves the lock as the two braid joints move underneath.
const veil = [0x6a6b71, 0.036, -8],
  silver = [0xadb3bc, 0.03, -8],
  frost = [0xd3dce2, 0.03, -8]
const aqua = [0x86edff, 0.079, 0.76]
const { min, max } = Math
const shade = (i) => (i % 5 === 1 ? veil : i % 4 === 2 ? frost : silver)

// Catmull-Rom interpolation of position, width and binding along a lock.
function sample(path, t) {
  const u = t * (path.length - 1)
  const i = min(path.length - 2, Math.floor(u))
  const f = u - i
  return path[i].map((b, j) => {
    const a = path[max(0, i - 1)][j],
      c = path[i + 1][j],
      d = path[min(path.length - 1, i + 2)][j]
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
  })
}
function tress(g, s, mat, path, n, radius, phase, detail) {
  const core = line(n, (t) => sample(path, t))
  let previous = new Vector3(0, 0, 1)
  const axes = core.map((p, i) => {
    const dir = new Vector3(...core[min(i + 1, n)]).sub(new Vector3(...core[max(i - 1, 0)])).normalize()
    const right = dir.clone().cross(previous).normalize()
    previous = right.clone().cross(dir).normalize()
    return [right, previous]
  })
  const section = (i, u, d = 0) => {
    const [x, y, z, w, stretch] = core[i]
    const wave = sin((11 * i) / n + phase)
    const a = tau * u + 0.51 * wave
    const width = max(0.00001, w * radius + d)
    const k = min(1, max(0, stretch))
    const skin =
      stretch < 0
        ? ['head', 'spine', min(1, -stretch)]
        : k < 0.5
        ? ['head', 'fin1', 2 * k]
        : ['fin1', 'fin-1', 2 * k - 1]
    const [right, up] = axes[i]
    const du = cos(a) * width,
      dv = 0.71 * width * sin(a)
    return [
      s * (x + du * right.x + dv * up.x),
      y + du * right.y + dv * up.y,
      z + du * right.z + dv * up.z,
      0.59 + 0.17 * cos(3 * a + phase) + 0.11 * wave + 0.085 * sin(phase * 2.71),
      skin,
    ]
  }
  g.grid(mat, detail ? 7 : 4, n, (u, v, j, i) => section(i, u), true)
  if (detail)
    for (let j = 0; j < 2; j++) {
      const u = 0.19 + 0.42 * j + 0.097 * sin(phase)
      g.cord(
        j ? frost : veil,
        line(n, (t, i) => {
          const [x, y, z, b, skin] = section(
            i,
            u + 0.079 * sin(t * 14 + phase),
            0.0045 * sin(t * PI) * sin(t * 9 + phase),
          )
          return [x, y, z, 0.000071 + 0.00054 * sin(t * PI), b, skin]
        }),
        0.0004,
        3,
      )
    }
}

export function elvenHair(g, lady, close) {
  g.bone = 'head'
  const part = lady ? -0.021 : 0.018
  const crown = (s, t, u, offset = 0) => {
    const a = t * PI
    const front = max(0, cos(a))
    const tilt =
      (0.444 + 0.19 * sin(3.21 * a + s * 0.4)) * abs(sin(a)) ** 0.74 * sin(u * PI) +
      0.063 * sin(t * 16 + u * 6) * sin(PI * u) * sin(a)
    const start =
      1.919 +
      0.069 * cos(a) +
      0.109 * front ** 0.74 -
      0.014 * front ** 11 +
      0.009 * sin(5.2 * a) * front +
      0.0061 * s * sin(3.9 * a) * front +
      0.0013 * cos(37 * a)
    const h = Math.asin((start - 2) / 0.204)
    const b = h + (PI / 2 - h) * u
    const r = cos(b) * (0.149 + 0.029 * sin(PI * u) + offset)
    return [
      s * r * sin(a + tilt) + part * u * u,
      2 + (0.211 + offset) * sin(b) + 0.017 * sin(PI * u),
      -0.012 + (0.181 + 0.026 * sin(PI * u) + offset) * cos(b) * cos(a + tilt) - 0.053 * u * u,
    ]
  }
  for (const s of [-1, 1]) {
    g.bone = 'head'
    g.grid(veil, close ? 39 : 19, close ? 17 : 9, (u, t) => crown(s, u, t))
    // Broad ribbons lifted off a curved scalp. A fine veil of wisps
    // starts in skin, follows a lock and fans out just past the temple.
    const layers = close ? 31 : 16
    for (let i = 0; i < layers; i++) {
      const origin = (i + 0.26 * sin(i * 5.7 + 0.33 * s)) / layers
      const lift = 0.004 + 0.003 * sin(i * 4.44)
      const lock = (u, t, d = 0) => {
        const arc =
          (lady ? 0.049 : 0.096) * sin(PI * t) * sin(PI * origin) + 0.012 * sin(t * 9.1 + i) * sin(PI * t)
        const top = sin(PI * t)
        const width = ((0.42 + 0.47 * top) * (2 * u - 1)) / layers
        const base = origin + width + arc
        const strand = sin(u * PI)
        const r = (0.009 * strand + lift + 0.0021 * cos(23 * u)) * top ** 0.81 + d
        const [x, y, z] = crown(s, base, t, r)
        return [
          x,
          y,
          z,
          (0.074 + 0.926 * min(1, t * 4.2)) *
            (0.49 + 0.27 * strand + 0.12 * top + 0.11 * cos(i * 7.1) + 0.13 * cos(13 * u + 2 * t)),
        ]
      }
      g.grid(i % 3 === 0 ? frost : silver, close ? 5 : 3, close ? 19 : 11, (u, v) => lock(u, v))
      if (close) {
        for (let j = 0; j < 2; j++) {
          const u = 0.27 + 0.22 * j + 0.043 * sin(i * 8.5)
          g.cord(
            i % 2 ? frost : veil,
            line(11, (t) => {
              const [x, y, z, k] = lock(u, t * 0.72, 0.004 * sin(t * PI) * sin(t * 8.16 + i))
              return [
                x,
                y - (0.011 + 0.01 * sin(i * 7)) * (1 - t) ** 5,
                z + 0.002 * t,
                0.000067 + 0.00047 * sin(t * PI),
                k,
              ]
            }),
            0.0003,
            3,
          )
        }
      }
    }
    if (close) {
      // Sparse shorter growth breaks up the edge of the swept hairline.
      // Keep these rooted against the forehead when the head turns.
      for (let i = 0; i < 53; i++) {
        const a = (i + 0.47 * cos(i * 37.2 + s)) / 182
        const reach = 0.151 + 0.069 * cos(i * 41.41)
        g.cord(
          i % 4 === 1 ? silver : veil,
          line(8, (t) => {
            const fan = a + 0.011 * cos(i * 11) * sin(PI * t)
            const [x, y, z] = crown(s, fan, reach * t, 0.0048 * sin(PI * t))
            return [
              x,
              y - (1 - t) ** 2 * (0.009 + 0.0071 * sin(7.21 * i)),
              z + 0.009 * (1 - t),
              0.00004 + 0.00073 * sin(PI * t),
              0.39 + 0.37 * t,
            ]
          }),
          0.0004,
          3,
        )
      }
    }
    const bundles = close ? 15 : 11
    for (let i = 0; i < bundles; i++) {
      const v = i / bundles
      const wave = sin(i * 4.838)
      const j = cos(i * 8.554)
      const h = lady ? 0.645 : 0.516
      const shift = sin(PI * v)

      // The part opens in a V. The first locks sweep over one temple,
      // throwing the lower wave towards a shoulder behind the ear.
      tress(
        g,
        s,
        shade(i + s),
        [
          [0.107 - 0.092 * v, 2.091, -0.063 - 0.065 * v, 0.41, 0],
          [0.144 - 0.121 * v, 2.035 + 0.019 * j, -0.086 - 0.128 * v, 1.046, 0],
          [0.168 - 0.152 * v, 1.921 + 0.021 * wave, -0.088 - 0.127 * v - 0.043 * shift, 1.16, 0.093],
          [0.179 - 0.162 * v + 0.013 * j, 1.739 + 0.02 * wave, -0.244 - 0.08 * shift, 0.981, 0.29],
          [0.236 - 0.25 * v + 0.02 * wave, 1.579, -0.38 - 0.086 * shift, 0.926, 0.49],
          [0.201 - 0.2 * v + 0.03 * j, 1.395 + 0.03 * j, -0.461 - 0.071 * shift, 0.61, 0.72],
          [0.218 - 0.194 * v + 0.03 * wave, 1.804 - h + 0.14 * j, -0.616 - 0.029 * j, 0.009, 0.97],
        ],
        close ? 22 : 16,
        0.024 + 0.004 * wave,
        i * 1.57,
        close,
      )
    }
    const count = close ? 16 : 6
    for (let i = 0; i < count; i++) {
      const u = i / count
      const wave = sin(i * 4.49 + s * 0.75)
      const drape = sin(i * 1.75 + s * 1.44)
      const z = 0.107 - 0.08 * u
      const x = 0.145 + 0.021 * u
      const spill = s === -1 ? 0.009 : -0.008
      const end = (lady ? 1.343 : 1.488) + 0.084 * wave + 0.046 * s
      const fringe = (lady && s < 0 ? 0.024 : 0.008) * (1 - u)
      tress(
        g,
        s,
        shade(i + 1),
        [
          [0.073 + 0.011 * wave, 2.134 + 0.016 * drape, 0.038 - 0.053 * u, 0.16, 0],
          [0.101 + 0.016 * u + 0.009 * wave, 2.102 - 0.014 * drape, 0.102 - 0.059 * u, 0.78, 0],
          [x - 0.013 + 0.009 * wave - fringe, 2.054 - 0.014 * drape, z + 0.019 + 0.65 * fringe, 1.04, 0],
          [
            x - 0.008 + 0.007 * wave - 0.65 * fringe,
            2.012 - 0.013 * drape,
            z + 0.021 + 0.49 * fringe,
            1.02,
            0,
          ],
          [x - 0.016 + 0.009 * drape, 1.948 + 0.017 * wave, z + 0.032 + 0.009 * wave, 0.94, 0],
          [
            x - 0.009 + 0.029 * u + spill + 0.019 * drape,
            1.864 + 0.021 * wave,
            z + 0.074 + 0.069 * u + 0.016 * wave,
            0.81,
            -0.12,
          ],
          [
            x + 0.014 + 0.019 * wave,
            1.783 + 0.017 * drape,
            z + 0.184 + 0.067 * u + 0.017 * drape,
            0.79,
            -0.261,
          ],
          [
            x + 0.028 + 0.021 * drape + spill,
            1.762 + (end - 1.762) * 0.43,
            z + 0.249 + 0.073 * u + 0.013 * wave,
            0.67,
            -0.368,
          ],
          [x + 0.019 + 0.028 * wave, end, z + 0.278 + 0.019 * wave + 0.05 * u, 0.003, -0.514],
        ],
        close ? 34 : 16,
        i % 4 === 0 ? 0.00096 : 0.0058 + 0.0016 * wave,
        i * 4.31,
        close,
      )
    }
    // Two bands of beaten bronze meet at a small cabochon.
    g.bone = 'diadem'
    const wire = (t, off) => [
      s * (0.158 * sin(PI * 0.48 * t)),
      2.045 + 0.032 * t + 0.009 * sin(2 * PI * t) + off * t,
      0.187 * cos(1.465 * t),
    ]
    for (const d of [0, 0.013])
      g.cord(
        gold,
        line(21, (t) => wire(t, d)),
        0.00183,
        4,
      )
    for (let j = 0; j < 6; j++) {
      const [x, y, z] = wire(0.091 + 0.119 * j, 0.006)
      g.oval(j % 2 ? copper : gold, x, y, z, 0.004, 0.004, 0.004, 6, 3)
    }
  }
  g.oval(copper, 0, 2.045, 0.187, 0.013, 0.024, 0.006, 6, 3)
  g.oval(gold, 0, 2.045, 0.191, 0.011, 0.021, 0.005, 6, 3)
  g.oval(aqua, 0, 2.045, 0.196, 0.007, 0.015, 0.004, 6, 3)
}
