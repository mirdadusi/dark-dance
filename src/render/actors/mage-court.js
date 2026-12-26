import { dwarfHead, dwarfGroom } from './dwarven-groom.js'
import { elvenHair } from './dark-elf.js'
// The same head geometry fits every staff, robe and order. The face, braid
// and engraved pins share the body rig, so they turn with the neck and cast.
import { stageSculpt } from './features.js'
const { PI, cos, sin, abs, exp, max } = Math
const tau = 2 * PI
const woman = {
  mage: 'woman',
  skin: 0xc9967d,
  hair: 0x442018,
  iris: 0x5c8876,
  jaw: 0.968,
  brow: 0.86,
  age: 0.42,
  nose: 0.88,
}
const man = {
  mage: 'man',
  skin: 0xb38a75,
  hair: 0x261714,
  iris: 0x839fb2,
  jaw: 1.046,
  brow: 1.12,
  age: 0.64,
  nose: 1.035,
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

// Separate fine fibres from the temple at uneven intervals. A ribbon
// with tapered ends gives a narrower silhouette than another tube.
// Its lower end transfers into the shoulder as the wearer turns.
function flyaways(g, p) {
  g.bone = 'head'
  const pale = p.darkElf
  const long = p.mage === 'woman' || pale
  const color = pale ? 0xcbd1d7 : p.dwarf ? 0x9c5030 : long ? 0x783c28 : 0x50342a
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const phase = i * 4.192 + s * 0.49
      const curl = cos(phase)
      const reach = long ? 0.235 + 0.125 * sin(phase * 1.841) + 0.029 * s : 0.106 + 0.03 * curl
      // At mirror distance most of the old loose strands were narrower
      // than half a pixel. Bundle them into fewer tapering locks.
      const width = 0.00057 + 0.000134 * cos(i * 27.42)
      const root = 0.108 + 0.016 * curl
      g.grid(strand(i % 3 ? color : p.hair), 1, 16, (u, v) => {
        const lift = sin(PI * v)
        const bend = 0.012 * sin(6.7 * v + phase) + 0.006 * cos(12 * v + 4 * phase)
        const x = root + 0.036 * v + bend * lift + 0.003 * cos(phase * 5) + 0.022 * lift * curl
        const y = 2.103 - 0.032 * curl - reach * v
        const z =
          0.101 + 0.018 * cos(1.71 * phase) + 0.024 * lift + 0.073 * lift * (1 - v) + max(0, 1.928 - y) * 0.81
        const d = (2 * u - 1) * width * (0.2 + lift ** 0.41)
        const attach = Math.min(0.73, max(0, 1.91 - y) * 3.1)
        return [s * (x + d), y, z + d * curl, 0.57 + 0.25 * lift + 0.12 * curl, ['head', 'spine', attach]]
      })
    }
  }
}

function* coiffure(g, lady, close, dwarf) {
  const dark = dwarf ? 0x542a1c : lady ? 0x301916 : 0x251d1a
  const middle = dwarf ? 0x80462d : lady ? 0x572f23 : 0x3c2d25
  const highlight = dwarf ? 0xb26942 : lady ? 0x805034 : 0x755f51
  // Follow the skull from a receding hairline over the temples to the
  // crown. A swept crest exposes the ears and converges at the nape.
  const scalp = (a, v, lift = 0) => {
    const front = max(0, cos(a))
    const cheek = max(0, 1 - abs(cos(a) - 0.407) * 3.8)
    const edge =
      1.893 +
      0.102 * (0.5 + 0.5 * cos(a)) +
      (lady ? 0.106 : 0.101) * front ** 0.72 -
      0.012 * front ** 30 +
      0.026 * abs(sin(a)) ** 22 -
      0.068 * cheek +
      0.0048 * sin(a * 9.3) +
      0.0019 * sin(a * 22) +
      0.0012 * sin(a * 37)
    const root = Math.asin((edge - 2) / 0.199)
    const h = root + (PI / 2 - root) * v
    const swell = sin(PI * v) ** 0.81
    const crest = front ** 1.1 * (0.73 + 0.27 * cos(a * 3 + 1.6))
    const comb = a - (lady ? 0.43 : 0.73) * swell + 0.056 * sin(5 * a + 7 * v) * swell
    const waves = 0.0015 * cos(28 * a - 3 * v) + 0.0012 * sin(13 * a + 5 * v) + 0.0016 * sin(a * 47 + 11 * v)
    const r = cos(h) * (0.152 + waves + lift + 0.009 * swell + 0.009 * swell * crest)
    const blend = Math.min(1, v * 7)
    return [
      r * sin(comb) - 0.026 * v ** 2,
      2 + (0.197 + 0.024 * crest * swell + lift * 0.76) * sin(h) + waves * swell,
      -0.004 + (1.182 + 0.071 * front) * r * cos(comb) - 0.081 * v * v - 0.013 * (1 - blend) * front,
      0.46 + 0.48 * blend + 32 * waves,
    ]
  }
  yield* g.stageGrid(strand(dark), close ? 92 : 46, close ? 22 : 14, (u, v) => scalp(u * tau, v, -0.0009), true)
  // Parallel bundles curve over the scalp. Thin, irregular strands and
  // short wisps grow out of the same bundle, with individually tapered tips.
  const count = close ? 81 : 43
  for (let i = 0; i < count; i++) {
    if (i && i % 8 === 0) yield
    const a = (tau * (i + 0.22 * sin(91.4 * i))) / count
    const grey = !lady && abs(cos(a)) < 0.32 && i % 4 === 0
    const color = grey ? 0x675e55 : i % 3 === 0 ? middle : dark
    const radius = (close ? 0.0058 : 0.012) * (1 + 0.31 * sin(17.16 * i))
    const rise = 0.003 + 0.004 * sin(47.7 * i)
    // Taper swept ribbons against the skull. Bundles overlap as they
    // converge at the parting, exposing narrow shaded margins between
    // lifted hairs instead of the round highlights on a circular tube.
    g.grid(strand(color), close && !dwarf ? 5 : 4, close ? 21 : 13, (u, t) => {
      const ridge = sin(u * PI)
      const spread = (close ? 0.056 : 0.093) * (0.16 + 0.84 * sin(t * PI) ** 0.26)
      const angle = a + spread * (2 * u - 1) + 0.031 * sin(7 * t + 13.19 * i) + 0.013 * sin(13 * t + i)
      const height = (rise + 0.0037 * ridge + 0.00034 * cos(u * 18)) * sin(PI * t)
      const [x, y, z, shade] = scalp(angle, t, height)
      return [x, y, z, shade * (0.31 + 0.47 * ridge + 0.16 * cos(u * 11 + 3 * t) + 0.18 * sin(PI * t))]
    })
    if (!close) continue
    for (let j = 0; j < 2; j++) {
      const delta = 0.026 * sin(i * 364.48 + j * 2)
      const strandLength = 0.58 + 0.35 * cos(i * 13.53 + j)
      g.cord(
        strand(i % 5 === 1 ? highlight : middle),
        points(13, (t) => {
          const f = 0.002 + t * strandLength
          const height =
            rise * sin(PI * f) + radius * (0.061 + 0.701 * sin(PI * f) ** 0.58) + 0.0011 * sin(t * PI)
          const [x, y, z] = scalp(a + delta + 0.033 * sin(t * 4.9 + j + i), f, height)
          return [x, y, z, 0.0001 + 0.00041 * sin(t * PI), 0.78 + 0.51 * sin(t * PI)]
        }),
        0.001,
        3,
      )
    }
  }
  const wisps = close ? 158 : 26
  for (let i = 0; i < wisps; i++) {
    if (i % 32 === 0) yield
    const a = ((i + 0.22 * sin(71.3 * i)) / wisps - 0.5) * 2.93
    const bend = 0.045 * sin(17.93 * i) + 0.013
    const length = 0.079 + 0.153 * (0.5 + 0.5 * sin(i * 7.51))
    g.cord(
      strand(i % 5 === 1 ? middle : dark),
      points(7, (t) => {
        const [x, y, z] = scalp(
          a + bend * t,
          t * length,
          0.00063 + (0.007 + 0.004 * sin(6.6 * i)) * sin(PI * t),
        )
        return [
          x,
          y - 0.011 * (1 - t) * (0.61 + 0.44 * cos(17.7 * i)),
          z + 0.0097 * (1 - t) * cos(a),
          0.00004 + 0.000372 * sin(PI * t) + 0.00013 * t,
          0.71 + 0.33 * t,
        ]
      }),
      0.001,
      3,
    )
  }
  yield
  if (close) {
    // Fine locks rooted in the temple descend in front of the ear.
    for (const side of [-1, 1])
      for (let i = 0; i < 15; i++) {
        const u = i / 14
        const curl = 0.0022 * sin(i * 2.7)
        const length = (lady ? 0.049 : 0.109) + 0.025 * cos(7 * i) + 0.011 * u
        g.cord(
          strand(i % 4 === 0 ? middle : dark),
          points(10, (t) => [
            side * (0.136 + 0.002 * sin(PI * t) + 0.0033 * cos(i * 27) - 0.009 * t),
            2.051 - 0.043 * u - length * t,
            0.056 + 0.021 * u + 0.008 * sin(PI * t + u) + curl,
            (0.0035 + 0.0019 * cos(8 * i)) * (1 - t ** 1.8) + 0.00013,
            0.64 + 0.23 * cos(i * 18),
          ]),
          0.002,
          3,
        )
      }
  }
  if (lady) {
    for (const s of [-1, 1]) {
      if (close) {
        // Shorter strands fall out of the tied hair, curling softly
        // over one temple before catching in the longer sidelock.
        for (let j = 0; j < 31; j++) {
          const u = j / 30,
            length = 0.09 + 0.044 * cos(j * 4.2) + 0.018 * s
          const slope = 0.023 * sin(j * 9.15)
          g.cord(
            strand(j % 4 ? middle : dark),
            points(13, (t) => [
              s * (0.064 + 0.057 * u + 0.042 * t + slope * sin(PI * t) + 0.01 * cos(5.1 * t + j)),
              2.118 - 0.027 * u - length * t,
              0.153 - 0.031 * u + 0.017 * cos(5.45 * t + j) + 0.024 * sin(PI * t),
              0.00007 + (0.00034 + 0.000248 * cos(42.32 * j)) * (1 - t ** 1.8),
              0.74 + 0.26 * sin(j * 2.7),
            ]),
            0.00038,
            3,
          )
        }
      }
      // Stagger the curls in depth. The last bend drapes over the scarf,
      // keeping the lock continuous as the head shifts over the shoulders.
      for (let i = 0; i < (close ? 27 : 5); i++) {
        const flyaway = i > 4
        const d = flyaway ? 0.0215 * sin(13 * i + s) : (i - 2) * 0.0054
        const bend = 0.012 * cos(4.14 * i + s) + (s === 1 ? 0.014 : -0.009)
        const width = flyaway ? 0.051 + 0.027 * cos(i * 5) : 0.486 + 0.134 * sin(i * 4.52)
        const tip = 1.703 + 0.025 * s + d + 0.046 * sin(i * 7.7)
        lock(
          g,
          i % 5 === 3 ? highlight : i % 3 ? middle : dark,
          [
            [0.106 * s, 2.107, 0.092, 0.007 * width],
            [(0.126 + d) * s, 2.032, 0.102, 0.012 * width],
            [(0.118 + d + 0.007 * s) * s, 1.961 + bend, 0.132 - 0.61 * d, 0.009 * width],
            [(0.138 + d + bend) * s, 1.893 + bend, 0.168 - 0.27 * d, 0.008 * width],
            [(0.144 + d + 0.013 * s) * s, 1.838 - bend, 0.229 + 0.35 * d, 0.0058 * width],
            [(0.133 + d - 0.5 * bend) * s, 1.775, 0.274 + bend, 0.004 * width],
            [(0.141 + d + 0.81 * bend) * s, tip, 0.292 + d, 0.00012],
          ],
          flyaway ? 15 : close ? 25 : 19,
          flyaway ? 3 : 6,
        )
      }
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
    const top = 1.864 + 0.091 * r ** 2.67 - 0.004 * sin(11 * t) + 0.011 * exp(-52 * t * t) + 0.008 * (1 - r)
    const y = top + (1.796 + 0.045 * r * r - top) * f
    const x = 0.126 * t * (1 - 0.42 * f * f)
    const z = at(x, y) + 0.0003 + f * f * 0.025 + d
    return [x, y - f * f * 0.008, z, 0.53 - 0.32 * f]
  }
  g.grid(strand(0x453731), close ? 62 : 34, 12, (u, v) => line(u, v))
  for (const side of [-1, 1]) {
    const count = close ? 87 : 22
    const u = (i) => 0.5 + (0.5 * side * (i + 0.2)) / count
    for (let i = 0; i < count; i++) {
      const color = i % 7 === 1 ? 0x554943 : i % 3 === 2 ? 0x402c24 : 0x251d1a
      g.cord(
        strand(color),
        points(close ? 11 : 7, (f) => {
          const [x, y, z] = line(u(i), f, 0.00085)
          const r = (close ? 0.00098 : 0.0039) * sin(f * PI) ** 0.4
          return [
            x - 0.0061 * sin(5.2 * f + cos(i * 5)) + f * 0.002 * cos(i * 4.12) - 0.0017 * sin(i * 19.3),
            y - 0.006 * f * f * cos(i * 7.9) + 0.009 * (1 - f) * cos(8.7 * i) - 0.0087 * f * sin(i * 31.29),
            z,
            0.00013 + r,
            0.87 + 0.12 * sin(i * 12),
          ]
        }),
        0.005,
        4,
      )
    }
    g.bone = 'head'
    const strands = close ? 46 : 18
    // A dense layer under the upper lip joins the early beard growth.
    g.grid(strand(0x302320), 22, 6, (u, v) => {
      const x = side * (0.0015 + 0.052 * u + 0.008 * v)
      const y = 1.912 - 0.016 * u ** 1.5 - (0.019 + 0.007 * u) * v
      return [x, y, at(x, y) + 0.0004 + 0.0038 * sin(PI * u) * sin(PI * v), 0.55 - 0.18 * v]
    })
    for (let i = 0; i < strands; i++) {
      const a = i / strands
      const root = 0.00055 + 0.049 * a
      const reach = 0.005 + 0.005 * sin(i * 14.1 + side) + 0.016 * a
      const hair = 0.00054 + 0.00039 * (0.5 + 0.5 * cos(i * 27.4))
      g.cord(
        strand(i % 9 === 6 ? 0x695343 : i % 3 ? 0x402c24 : 0x30211b),
        points(12, (t) => {
          const x = side * (root + reach * t + 0.002 * sin(6 * t + i))
          const y =
            1.912 -
            0.019 * a ** 1.48 -
            t * (0.018 + 0.018 * a + 0.003 * sin(7.21 * i)) +
            0.0021 * cos(i * 9.71)
          const dz = 0.0003 + (0.005 + 0.002 * sin(4 * i)) * t + 0.006 * sin(PI * t)
          return [
            x,
            y,
            at(x, y) + dz,
            (0.00011 + hair * sin(PI * t) ** 0.48) * (close ? 1 : 2.9),
            0.67 + 0.26 * cos(i * 4.4),
          ]
        }),
        0.001,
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
    g.bone = 'head'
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
      g.bone = 'diadem'
      for (const delta of [0, 0.013]) {
        g.cord(
          delta ? oldGold : gilt,
          points(21, (t) => {
            const a = t * 2.21
            return [
              s * 0.174 * sin(a),
              2.049 + delta + 0.031 * sin(t * PI * 1.7),
              0.191 * cos(a),
              0.003 + 0.001 * cos(t * PI * 8),
            ]
          }),
          0.004,
          6,
        )
      }
      for (let i = 0; i < 5; i++) {
        const t = (i + 0.7) / 10,
          a = t * 2.21
        g.oval(
          metal,
          s * 0.176 * sin(a),
          2.057 + 0.031 * sin(t * PI * 1.7),
          0.193 * cos(a),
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
    g.oval(oldGold, 0, 2.053, 0.186, 0.024, 0.033, 0.009, 4, 3)
    g.oval(gilt, 0, 2.054, 0.194, 0.019, 0.028, 0.007, 4, 3)
    g.oval(crystal, 0, 2.054, 0.202, 0.011, 0.019, 0.007, 4, 3)
  }
}

export function* stageMageHead(g, lady, close, elf = false, dwarf = false) {
  const human = lady ? woman : man
  const p = dwarf
    ? dwarfHead(lady)
    : elf
    ? {
        mage: human.mage,
        darkElf: true,
        skin: lady ? 0x84898d : 0x7d8387,
        hair: 0x75797c,
        iris: lady ? 0xffca7c : 0xedb568,
        jaw: lady ? 0.903 : 1.031,
        age: lady ? 0.19 : 0.33,
        brow: lady ? 0.841 : 0.947,
        nose: lady ? 0.801 : 0.911,
      }
    : human
  g.bone = 'spine'
  g.shell([p.skin, 0.03, -2], 0, 0, [
    [1.63, 0.12, 0.082, 0, -0.024, 0.58],
    [1.76, 0.084, 0.073, 0, -0.018, 0.48],
    [1.834, 0.075, 0.078, 0, -0.005, 0.25],
    [1.95, 0.086, 0.076, 0, 0, 0.49],
  ])
  const at = yield* stageSculpt(g, { ...p, playerFace: true }, !close)
  yield
  if (close) {
    flyaways(g, p)
    yield
  }
  if (dwarf) {
    yield* coiffure(g, lady, close, true)
    yield
    if (lady) plait(g)
    return dwarfGroom(g, lady, close, at)
  }
  if (elf) return elvenHair(g, lady, close)
  if (!lady) beard(g, at, close)
  yield
  if (close) {
    // Freckles and one healed cut below the temple echo the weathered
    // palette of the Vale. They follow the surface of each sculpt.
    for (let i = 0; i < 54; i++) {
      const t = sin(i * 873.68),
        s = i % 2 ? 1 : -1
      const x = s * (0.068 + t * 0.041),
        y = 1.945 + 0.013 * cos(i * 57.68)
      const width = 0.00031 + (0.00052 * (1 + sin(i * 4.68))) / 2
      g.oval([lady ? 0xb77b5d : 0x996953, 0.03, -2], x, y, at(x, y), width, width * 0.93, 0.0011, 5, 3)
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
            return [x, y, at(x, y) + 0.00088, 0.00025 + 0.00077 * sin(PI * f)]
          }),
          0.001,
          4,
        )
      }
    }
  }
  yield* coiffure(g, lady, close)
  yield
  if (lady) plait(g)
  adorn(g, lady)
}
