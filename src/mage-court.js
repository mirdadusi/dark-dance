// The same head geometry fits every staff, robe and order. The face, braid
// and engraved pins share the body rig, so they turn with the neck and cast.
import { sculpt } from './features.js'
const { PI, cos, sin, sqrt, abs, exp, max } = Math
const tau = 2 * PI
const woman = {
  mage: 'woman',
  skin: 0xcd9880,
  hair: 0x442018,
  iris: 0x588f85,
  jaw: 0.88,
  brow: 0.86,
  age: 0.25,
  nose: 0.92,
}
const man = {
  mage: 'man',
  skin: 0xb8856d,
  hair: 0x261714,
  iris: 0x7394a1,
  jaw: 1.116,
  brow: 1.36,
  age: 0.51,
  nose: 1.08,
}
const gilt = [0xe3b664, 0.53],
  oldGold = [0x81502c, 0.46]
const crystal = [0x4fcdd7, 0.18, 1.42]
const strand = (color) => [color, 0.032, -8]
const points = (count, f) => Array.from({ length: count + 1 }, (_, i) => f(i / count, i))

// Interpolate center lines and width independently. Swept locks have a
// thicker root, a broad turn at the temple and a narrow, lifted tip.
function lock(g, color, path, n = 13, sides = 6) {
  const end = path.length - 1
  g.cord(
    strand(color),
    points(n, (u) => {
      const i = Math.min(end - 1, Math.floor(u * end)),
        f = u * end - i
      return path[i].map((b, j) => {
        const a = path[max(0, i - 1)][j],
          c = path[i + 1][j],
          d = path[Math.min(end, i + 2)][j]
        return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
      })
    }),
    0.005,
    sides,
  )
}

function coiffure(g, lady, close) {
  const dark = lady ? 0x3f1e18 : 0x2c211d
  const middle = lady ? 0x592920 : 0x3e302b
  const highlight = lady ? 0x854531 : 0x776a5d
  const scalp = (a, v, lift = 0) => {
    const front = cos(a)
    const brow = 1.858 + 0.232 * ((1 + front) / 2) ** 2.4 - 0.021 * max(0, front) ** 36
    const theta = Math.asin((brow - 2) / 0.189) + v * (PI / 2 - Math.asin((brow - 2) / 0.189))
    const fold = 0.0016 * cos(29 * a - 4.3 * v) + 0.0026 * sin(13 * a + v * 3.8)
    const r = (0.157 + lift + fold) * cos(theta)
    return [
      r * sin(a) - 0.012 * v * v,
      2 + (0.196 + 0.33 * lift) * sin(theta),
      -0.02 + r * cos(a) * 1.2 - v * v * 0.02,
      0.52 + v * 0.48 + 70 * fold,
    ]
  }
  g.grid(strand(dark), close ? 64 : 32, 16, (u, v) => scalp(u * tau, v), true)
  // Brushed side strands flow backward from the part towards the nape.
  const count = close ? 36 : 18
  for (const s of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const k = i / count,
        a = k * 2.9
      const root = scalp(s * a, 0.02)
      const grey = !lady && k > 0.33 && k < 0.6 && i % 3
      const color = grey ? (i % 2 ? highlight : 0x4d4641) : i % 5 === 3 ? middle : dark
      const r = (close ? 0.018 : 0.025) * (1 - 0.28 * k)
      const curl = 0.027 * cos(i * 6.85 + s)
      lock(
        g,
        color,
        [
          [...root.slice(0, 3), 0.002],
          [s * (0.155 * sin(a * 0.85 + 0.14)), root[1] + 0.036, root[2] * 0.98, 0.62 * r],
          [s * (0.16 * sin(1.48 + k * 1.56)), 2.09 - k * 0.155, 0.021 - 0.23 * k, r],
          [s * (0.144 - k * 0.102), 2.016 - 0.12 * k, -0.112 - 0.093 * k, r * 1.08],
          [s * ((lady ? 0.072 : 0.126) - k * 0.079), 1.909 - 0.09 * k + curl, -0.2 - 0.026 * k, 0.001],
        ],
        close ? 18 : 10,
        close ? 6 : 5,
      )
    }
  }
  // Sweep the forelock away from the face. Stagger the arc and the tips to
  // break the straight line of the hairline, especially in profile.
  const top = close ? 51 : 22
  for (let i = 0; i < top; i++) {
    const k = i / (top - 1),
      x = 2 * k - 1,
      t = sin(k * PI)
    const rise = lady ? 0.006 * cos(k * 8 + 0.5) : 0.013 * sin(k * 5 + 0.61)
    const wave = sin(k * 21.73 + 0.33)
    const r = (0.014 + t * 0.005) * (close ? 0.74 : 1.06) * (1 + 0.31 * cos(8.7 * i))
    const shift = 0.006 * cos(i * 16.9)
    const color = i % 5 === 1 ? (lady ? highlight : middle) : i % 3 === 1 ? middle : dark
    lock(
      g,
      color,
      [
        [0.13 * x, 2.051 - 0.042 * x * x + 0.012 * sin(k * 7) + 0.008 * wave, 0.119 - 0.082 * x * x, 0.002],
        [
          0.154 * x - 0.006,
          2.068 + 0.016 * t + rise * 0.61 + 0.008 * wave + 0.004 * sin(i * 8),
          0.157 - 0.092 * x * x + 0.003 * cos(k * 17),
          0.88 * r,
        ],
        [0.155 * x + 0.018 * t, 2.078 + 0.106 * t + rise + 0.011 * wave + shift, 0.087 - 0.064 * x * x, r],
        [0.164 * x, 2.076 + 0.119 * t + 0.009 * wave + shift, -0.054 + 0.022 * x, 1.03 * r],
        [0.143 * x, 2.024 + 0.109 * t, -0.118 - 0.037 * t, 1.15 * r],
        [0.086 * x, 1.936 + 0.044 * t, -0.216, 0.96 * r],
        [0.073 * x - 0.018, 1.831 - 0.029 * t, -0.208 - 0.037 * t, 0.0007],
      ],
      close ? 21 : 13,
    )
  }
  // Fine, tapered baby hairs only break the hard edge of the hairline.
  const wisps = close ? 57 : 18
  for (let i = 0; i < wisps; i++) {
    const u = i / wisps,
      x = -0.111 + 0.222 * u,
      rise = sin(PI * u)
    const lift = 0.006 * sin(i * 45.9) + 0.005 * cos(i * 11)
    const y = 2.026 + 0.024 * rise + lift
    const z = 0.078 + 0.069 * rise
    const drift = 0.012 * sin(i * 17) + 0.008
    lock(
      g,
      i % 4 === 0 ? middle : dark,
      [
        [x, y, z, 0.00022],
        [x - 0.003, y + 0.011, z + 0.002, 0.00087],
        [x + drift, y + 0.019, z + 0.006, 0.0016],
        [x + 0.005, y + 0.039, z - 0.004, 0.003],
        [x, y + 0.071, z - 0.036, 0.0004],
      ],
      9,
      3,
    )
  }
  // Loose strands rise from the receding line and turn back into the crown.
  if (!lady) {
    for (let i = 0; i < 14; i++) {
      const t = i / 14
      lock(
        g,
        i % 4 === 0 ? 0x4d3e32 : 0x392c23,
        [
          [-0.102 + 0.052 * t, 2.053 + 0.019 * t, 0.108 + 0.03 * t, 0.001],
          [-0.108 + 0.064 * t, 2.088 + 0.025 * t, 0.144 + 0.021 * t, 0.009],
          [-0.068 + 0.081 * t, 2.158 + 0.023 * t, 0.122 + 0.011 * t, 0.011],
          [-0.021 + 0.068 * t, 2.196 + 0.006 * t, 0.048 - 0.027 * t, 0.012],
          [0.016 + 0.086 * t, 2.179 - 0.017 * t, -0.052, 0.008],
          [0.071 + 0.031 * t, 2.125, -0.102, 0.0004],
        ],
        20,
      )
    }
  }
  if (lady) {
    for (const s of [-1, 1]) {
      // Stagger the curls in depth. The last bend drapes over the scarf,
      // keeping the lock continuous as the head shifts over the shoulders.
      for (let i = 0; i < (close ? 27 : 5); i++) {
        const flyaway = i > 4
        const d = flyaway ? 0.024 * sin(13 * i) : (i - 2) * 0.0069
        const bend = 0.012 * cos(4.14 * i + s)
        const width = flyaway ? 0.071 + 0.054 * cos(i * 5) : 1
        const tip = 1.703 + 0.025 * s + d + 0.046 * sin(i * 7.7)
        lock(
          g,
          i % 5 === 3 ? highlight : i % 3 ? middle : dark,
          [
            [0.106 * s, 2.107, 0.092, 0.007 * width],
            [(0.131 + d) * s, 2.032, 0.102, 0.012 * width],
            [(0.131 + d) * s, 1.951, 0.071 + d, 0.009 * width],
            [(0.121 + d + bend) * s, 1.898 + bend, 0.138 + d, 0.008 * width],
            [(0.153 + d) * s, 1.823 + bend, 0.238, 0.006 * width],
            [(0.146 + d - bend) * s, 1.773, 0.268 + bend, 0.004 * width],
            [(0.115 + d - bend) * s, tip, 0.291 + d, 0.00012],
          ],
          flyaway ? 14 : 21,
          flyaway ? 3 : 6,
        )
      }
    }
  }
  if (!close) return
  for (let i = 0; i < 69; i++) {
    const t = i / 68
    const x = 2 * t - 1
    const lift = sin(PI * t)
    const wave = cos(33.7 * i)
    const y = 2.028 + 0.025 * lift + 0.009 * wave
    lock(
      g,
      i % 4 === 1 ? highlight : middle,
      [
        [0.117 * x, y, 0.126 - 0.069 * x * x, 0.00015],
        [0.127 * x - 0.005, y + 0.011, 0.134 - 0.073 * x * x, 0.00081],
        [0.132 * x - 0.004, y + 0.029, 0.158 - 0.079 * x * x, 0.00123],
        [0.167 * x, 2.087 + 0.112 * lift + 0.016 * wave, 0.093 - 0.052 * x * x, 0.00073],
        [0.151 * x + 0.015, 2.075 + 0.126 * lift + 0.011 * wave, -0.05, 0.00062],
        [0.112 * x, 1.983 + lift * 0.106, -0.152, 0.00011],
      ],
      18,
      3,
    )
  }
  // Fine, irregular filaments interrupt the swept, continuous silhouettes
  // of the larger locks in profile. Only the mirror loads these strands.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 54; i++) {
      const a = 0.19 + i * 0.0441
      const tilt = 0.143 + 0.083 * cos(i * 6.71)
      const lift = 0.017 + 0.016 * sin(13.13 * i)
      g.cord(
        strand(i % 4 === 1 ? highlight : middle),
        points(11, (f) => {
          const angle = side * (a + f * (0.86 + tilt))
          const h = 0.031 + 0.64 * f + 0.081 * sin(12 * i)
          const [x, y, z] = scalp(angle, h, lift * sin(PI * f))
          return [x, y + lift * sin(PI * f), z, 0.00012 + 0.00056 * sin(PI * f)]
        }),
        0.00065,
        3,
      )
    }
  }
}

// Follow the plane of the jaw. Short stubble is shaded directly on the
// skin, with longer hair growing just over the edge of the chin.
function beard(g, at, close) {
  g.bone = 'jaw'
  const line = (u, f, d = 0) => {
    const t = 2 * u - 1,
      r = abs(t)
    const top = 1.859 + 0.086 * r ** 2.98 - 0.004 * cos(7 * t) + 0.017 * exp(-110 * t * t)
    const y = top + (1.793 + 0.038 * r * r - top) * f
    const x = 0.126 * t * (1 - 0.48 * f * f)
    const z = at(x, y) + 0.0007 + f * f * 0.037 + d
    return [x, y - f * f * 0.013, z, 0.8 - 0.32 * f]
  }
  g.grid(strand(0x453731), close ? 62 : 34, 12, (u, v) => line(u, v))
  for (const side of [-1, 1]) {
    const count = close ? 87 : 22
    const u = (i) => 0.5 + (0.5 * side * (i + 0.2)) / count
    for (let i = 0; i < count; i++) {
      const color = i % 7 === 1 ? 0x544639 : i % 3 === 2 ? 0x4b372c : 0x372926
      g.cord(
        strand(color),
        points(close ? 11 : 7, (f) => {
          const [x, y, z] = line(u(i), f, 0.00085)
          const r = (close ? 0.00195 : 0.0046) * sin(f * PI) ** 0.4
          return [
            x - 0.0032 * sin(9 * f + cos(i * 5)) - 0.0017 * sin(i * 19.3),
            y - 0.009 * f * f * cos(i * 7.9) + 0.009 * (1 - f) * cos(8.7 * i),
            z,
            0.00025 + r,
            0.87 + 0.12 * sin(i * 12),
          ]
        }),
        0.005,
        4,
      )
    }
    g.bone = 'head'
    const strands = close ? 46 : 18
    for (let i = 0; i < strands; i++) {
      const a = i / strands
      const w = close ? 0.48 : 1
      const root = 0.0005 + 0.006 * (0.5 + 0.5 * sin(i * 12.22))
      const lift = 0.0032 * cos(21.3 * i + side)
      lock(
        g,
        i % 9 === 6 ? 0x66544a : i % 3 ? 0x392621 : 0x281c19,
        [
          [side * root, 1.923 - 0.018 * a + 0.002 * sin(8 * i), 0.172, 0.00011],
          [side * 0.012, 1.916 - 0.015 * a + 0.003 * cos(9 * i), 0.173 + lift, 0.0021 * w],
          [side * 0.039, 1.911 - 0.017 * a + 0.004 * sin(5 * i), 0.162 + lift, 0.0029 * w],
          [side * 0.055, 1.898 - 0.017 * a + lift, 0.149 + lift, 0.0031 * w],
          [side * (0.073 - 0.019 * a), 1.861 - 0.006 * a + 0.009 * cos(7 * i), 0.134 + lift, 0.00017],
        ],
        12,
        4,
      )
    }
    g.bone = 'jaw'
  }
  g.bone = 'head'
}

// The plait shares a two-joint spring chain with the small tassel and
// metal bands, and the root is rigidly attached to the nape.
function plait(g) {
  function braid(u, a, r, w) {
    const weight =
      u < 0.43 ? ['head', 'fin1', Math.min(1, u / 0.29)] : ['fin1', 'fin-1', Math.min(1, (u - 0.43) / 0.37)]
    return [
      0.044 * sin(5.1 * u) + cos(a) * r,
      1.985 - u * 0.782,
      -0.198 - 0.34 * u + 0.004 * sin(tau * u) + sin(a) * r,
      w,
      1,
      weight,
    ]
  }
  for (let j = 0; j < 3; j++) {
    const color = [0x6a2818, 0x4b1d1b, 0x954027][j]
    g.cord(
      strand(color),
      points(57, (u) => {
        const a = tau * (4 * u + j / 3)
        return braid(u, a, (0.036 - 0.019 * u) * (1 + 0.18 * cos(3 * a)), 0.035 - 0.023 * u)
      }),
      0.024,
      8,
    )
  }
  for (const center of [0.114, 0.598, 0.9]) {
    const r = 0.077 - center * 0.045
    for (const offset of [-0.015, 0, 0.015]) {
      g.grid(
        offset ? gilt : oldGold,
        16,
        1,
        (u, v) => {
          const [x, y, z, , , weight] = braid(
            center + offset + 0.017 * v,
            u * tau,
            r + (offset ? 0.005 : 0),
            0,
          )
          return [x, y, z, 1, weight]
        },
        true,
      )
    }
  }
  g.bone = 'fin-1'
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10
    lock(
      g,
      i % 3 ? 0x68241a : 0x90301f,
      [
        [-0.042 + 0.013 * cos(a), 1.237, -0.518 + 0.01 * sin(a), 0.014],
        [-0.045 + 0.023 * cos(a), 1.151, -0.569 + 0.023 * sin(a), 0.019],
        [-0.03 + 0.033 * cos(a), 1.054, -0.612 + 0.029 * sin(a), 0.009],
        [0.014 + 0.018 * cos(a), 1.005 + 0.037 * sin(a), -0.628 + 0.032 * sin(a), 0.0005],
      ],
      8,
      5,
    )
  }
  g.bone = 'head'
}

function adorn(g, lady) {
  const metal = lady ? gilt : [0xa29d87, 0.52]
  for (const s of [-1, 1]) {
    // A restrained geometric ear cuff and faceted drop catch the key light.
    if (!lady && s === 1) continue
    const tip = 1.862
    g.cord(
      metal,
      points(15, (t) => [s * (0.146 + 0.008 * sin(t * tau)), 1.921 + 0.014 * cos(t * tau), 0.036]),
      0.0027,
      5,
    )
    if (!lady) continue
    g.cord(
      gilt,
      [
        [s * 0.146, 1.913, 0.036],
        [s * 0.15, 1.894, 0.052],
      ],
      0.002,
      5,
    )
    g.oval(metal, s * 0.15, tip + 0.019, 0.052, 0.011, 0.026, 0.009, 5, 3)
    g.oval(crystal, s * 0.15, tip + 0.018, 0.059, 0.006, 0.018, 0.005, 5, 3)
    if (lady) {
      for (const delta of [0, 0.013]) {
        g.cord(
          delta ? oldGold : gilt,
          points(21, (t) => {
            const a = t * 1.82
            return [
              s * 0.164 * sin(a),
              2.049 + delta + 0.031 * sin(t * PI * 1.7),
              0.174 * cos(a),
              0.003 + 0.001 * cos(t * PI * 8),
            ]
          }),
          0.004,
          6,
        )
      }
      for (let i = 0; i < 5; i++) {
        const t = (i + 0.7) / 10,
          a = t * 1.82
        g.oval(
          metal,
          s * 0.166 * sin(a),
          2.057 + 0.031 * sin(t * PI * 1.7),
          0.175 * cos(a),
          0.005,
          0.008,
          0.005,
          6,
          3,
        )
      }
    }
  }
  if (lady) {
    g.oval(oldGold, 0, 2.053, 0.173, 0.024, 0.033, 0.009, 4, 3)
    g.oval(gilt, 0, 2.054, 0.18, 0.019, 0.028, 0.007, 4, 3)
    g.oval(crystal, 0, 2.054, 0.185, 0.011, 0.019, 0.007, 4, 3)
  }
}

export function mageHead(g, lady, close) {
  const p = lady ? woman : man
  g.bone = 'spine'
  g.shell([p.skin, 0.03, -2], 0, 0, [
    [1.63, 0.12],
    [1.84, 0.092],
    [1.95, 0.09],
  ])
  const at = sculpt(g, p, !close)
  if (!lady) beard(g, at, close)
  if (close) {
    // Freckles and one healed cut below the temple echo the weathered
    // palette of the Vale. They follow the surface of each sculpt.
    for (let i = 0; i < 54; i++) {
      const t = sin(i * 873.68),
        s = i % 2 ? 1 : -1
      const x = s * (0.068 + t * 0.041),
        y = 1.945 + 0.013 * cos(i * 57.68)
      const width = 0.00043 + (0.00071 * (1 + sin(i * 4.68))) / 2
      g.oval([lady ? 0x966049 : 0x8c5841, 0.03, -2], x, y, at(x, y), width, width * 0.93, 0.0011, 5, 3)
    }
    if (!lady) {
      for (const [d, c] of [
        [0, 0x704132],
        [0.002, 0xb97f5d],
      ]) {
        g.cord(
          [c, 0.04, -2],
          points(18, (f) => {
            const x = 0.098 - 0.024 * f + d + 0.0012 * sin(f * 9),
              y = 1.979 - 0.062 * f
            return [x, y, at(x, y) + 0.00088, 0.00036 + 0.0011 * sin(PI * f)]
          }),
          0.001,
          4,
        )
      }
    }
  }
  coiffure(g, lady, close)
  if (lady) plait(g)
  adorn(g, lady)
}
