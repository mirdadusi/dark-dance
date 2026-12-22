// These actors use an individual cut of clothing and a functional tool per trade.
// Scales apply to the body only; the facial rig is specified in bind space.
import { dwarfGroom } from './dwarven-groom.js'
export const people = {
  yrsa: {
    mage: 'woman',
    cloth: 0x254556,
    lining: 0x72321e,
    skin: 0xb37451,
    hair: 0x241513,
    iris: 0x668d84,
    stone: 0x8efdff,
    height: 0.987,
    width: 0.962,
    age: 0.51,
    jaw: 0.91,
    brow: 0.99,
    nose: 0.91,
    cut: 'chronicler',
    dress: 'chronicler',
    hat: 'weaver',
  },
  torven: {
    mage: 'man',
    cloth: 0x462429,
    lining: 0x243849,
    skin: 0xaf7351,
    hair: 0xc3b4a1,
    iris: 0x91acbc,
    stone: 0xffc478,
    height: 0.794,
    width: 1.074,
    age: 1.21,
    jaw: 1.16,
    brow: 1.18,
    nose: 1.12,
    cut: 'weaver',
    dress: 'astronomer',
    dwarf: true,
    elder: true,
  },
  elderTide: {
    cloth: 0x124252,
    lining: 0x1d6b79,
    stone: 0x7affec,
    hair: 0xd9d8bd,
    skin: 0xab7054,
    iris: 0x59c4c9,
    jaw: 0.946,
    nose: 1.04,
    brow: 1.03,
    age: 1.11,
    height: 0.977,
    width: 0.94,
    cut: 'weaver',
    dress: 'sister',
    elder: true,
  },
  elderCoal: {
    cloth: 0x552737,
    lining: 0x3a2024,
    stone: 0xff9a32,
    hair: 0xbab3a4,
    skin: 0x9b573b,
    iris: 0xc2a14e,
    jaw: 1.127,
    nose: 1.2,
    brow: 1.18,
    age: 1.23,
    height: 1.037,
    width: 1.126,
    cut: 'astronomer',
    dress: 'astronomer',
    elder: true,
  },
  sister: {
    cloth: 0x143d4e,
    lining: 0x859891,
    skin: 0xc98d72,
    hair: 0x39211d,
    iris: 0x9ca86e,
    stone: 0x7ddddd,
    height: 0.985,
    width: 0.905,
    age: 0.21,
    jaw: 0.85,
    brow: 0.81,
    nose: 0.94,
  },
  astronomer: {
    mage: 'man',
    cloth: 0x262445,
    lining: 0x372740,
    skin: 0xab7357,
    hair: 0x978e7e,
    iris: 0x819fb4,
    stone: 0x798def,
    height: 1.021,
    width: 0.97,
    age: 0.96,
    jaw: 1.06,
    brow: 1.1,
    nose: 1.2,
  },
  innkeeper: {
    cloth: 0x812d22,
    lining: 0x50342b,
    skin: 0xd1926e,
    hair: 0x682f18,
    iris: 0x7a512f,
    stone: 0xe7953c,
    height: 0.957,
    width: 1.1,
    age: 0.62,
    jaw: 1.14,
    brow: 1.18,
    nose: 1.08,
  },
  chronicler: {
    cloth: 0x295a4c,
    lining: 0x3f3829,
    skin: 0x966145,
    hair: 0x171113,
    iris: 0x916230,
    stone: 0x8be4c8,
    height: 1.003,
    width: 0.93,
    age: 0.31,
    jaw: 0.88,
    brow: 0.93,
    nose: 0.92,
  },
  weaver: {
    cloth: 0x59344b,
    lining: 0x904933,
    skin: 0xe1ad90,
    hair: 0xaba299,
    iris: 0x739588,
    stone: 0xe1a57e,
    height: 0.963,
    width: 1.02,
    age: 0.77,
    jaw: 0.95,
    brow: 0.91,
    nose: 0.98,
  },
  armorer: {
    mage: 'man',
    cloth: 0x382f2f,
    lining: 0x43241c,
    skin: 0x824c39,
    hair: 0x1f181a,
    iris: 0x987044,
    stone: 0xff7840,
    height: 1.039,
    width: 1.087,
    age: 0.45,
    jaw: 1.13,
    brow: 1.3,
    nose: 1.15,
  },
}

// The street cast share sewing patterns with the indoor trades. Mix the
// cuts, hair and working tools independently so each person is recognizable.
Object.assign(people, {
  linn: {
    ...people.innkeeper,
    cloth: 0x855322,
    lining: 0x202c36,
    stone: 0xd1a764,
    hair: 0x8e8477,
    skin: 0x9e6650,
    iris: 0x9c937b,
    age: 1.16,
    brow: 1.18,
    width: 1.08,
    height: 1.01,
    cut: 'innkeeper',
    hat: 'sister',
    dress: 'armorer',
    tool: 'bell',
  },
  maera: {
    ...people.weaver,
    cloth: 0x123641,
    lining: 0x385663,
    stone: 0x4ab6b7,
    hair: 0x652e1c,
    skin: 0xc98b69,
    iris: 0x74a7a4,
    age: 0.63,
    jaw: 0.93,
    width: 0.94,
    height: 0.99,
    cut: 'weaver',
    hat: '',
    dress: 'chronicler',
    tool: 'sister',
  },
  perrin: {
    ...people.innkeeper,
    cloth: 0x344762,
    lining: 0x693720,
    hair: 0x675042,
    skin: 0xb47554,
    age: 0.53,
    height: 0.985,
    width: 0.99,
    cut: 'innkeeper',
    hat: 'chronicler',
    dress: 'sister',
    tool: 'bell',
  },
  odo: {
    ...people.armorer,
    cloth: 0x493723,
    lining: 0x874432,
    skin: 0x9e6644,
    hair: 0x9e907f,
    age: 0.78,
    cut: 'armorer',
    hat: 'innkeeper',
    dress: 'armorer',
    tool: 'chronicler',
  },
  iven: {
    ...people.innkeeper,
    cloth: 0x184653,
    lining: 0x825226,
    skin: 0xb87949,
    hair: 0x33231f,
    stone: 0x8be4c8,
    age: 0.52,
    height: 0.979,
    width: 1.03,
    cut: 'innkeeper',
    hat: 'armorer',
    dress: 'armorer',
    tool: 'astronomer',
  },
  nima: {
    ...people.chronicler,
    cloth: 0x933c25,
    lining: 0x362133,
    skin: 0x955335,
    hair: 0x241413,
    stone: 0xffc248,
    age: 0.33,
    height: 0.953,
    width: 0.92,
    cut: 'chronicler',
    hat: 'sister',
    dress: 'weaver',
    tool: 'pitcher',
  },
  sada: {
    ...people.weaver,
    cloth: 0x312254,
    lining: 0xc98b57,
    skin: 0x7d8388,
    hair: 0xd2d5d9,
    mage: 'woman',
    darkElf: true,
    iris: 0xffbf63,
    stone: 0x79dce9,
    age: 0.99,
    height: 0.902,
    width: 0.953,
    cut: 'weaver',
    hat: 'chronicler',
    dress: 'astronomer',
    tool: 'chronicler',
  },
  aven: {
    ...people.chronicler,
    cloth: 0x563116,
    lining: 0xb0814d,
    skin: 0xb57b59,
    age: 0.46,
    width: 0.96,
    cut: 'chronicler',
    hat: '',
    dress: 'weaver',
    tool: 'sister',
  },
  tess: {
    ...people.weaver,
    cloth: 0x183f5e,
    lining: 0x275f68,
    stone: 0x5ef1d4,
    skin: 0x89553e,
    hair: 0x3e241e,
    age: 0.43,
    brow: 1.04,
    cut: 'weaver',
    hat: 'innkeeper',
    dress: 'innkeeper',
    tool: 'weaver',
  },
  merrit: {
    ...people.sister,
    cloth: 0x464145,
    lining: 0x303141,
    hair: 0x7d3925,
    age: 0.16,
    jaw: 0.92,
    height: 0.955,
    cut: 'sister',
    hat: 'weaver',
    dress: 'chronicler',
    tool: 'chronicler',
  },
  ansel: {
    ...people.astronomer,
    cloth: 0x2d5947,
    lining: 0x3c2b21,
    hair: 0xaea49f,
    skin: 0x915e40,
    age: 0.69,
    jaw: 1.08,
    brow: 1.08,
    cut: 'astronomer',
    hat: '',
    dress: 'innkeeper',
    tool: 'astronomer',
  },
  fenn: {
    ...people.innkeeper,
    cloth: 0x593427,
    lining: 0x472722,
    skin: 0xce8965,
    hair: 0x633222,
    age: 0.36,
    nose: 0.92,
    cut: 'innkeeper',
    hat: 'armorer',
    dress: 'armorer',
    tool: 'armorer',
  },
})

// Work clothes use interchangeable cuts and the same facial rig as the
// conversational portrait. Dyes, age, silhouette and tools identify a person.
for (const [id, base, cut, hat, tool, cloth, lining, skin, hair, age, height, width] of [
  [
    'miren',
    'chronicler',
    'weaver',
    'innkeeper',
    'apples',
    0x953c2d,
    0x444531,
    0xb66e46,
    0x302427,
    0.31,
    0.95,
    0.95,
  ],
  [
    'hobb',
    'armorer',
    'astronomer',
    'armorer',
    'armorer',
    0x294544,
    0x9d5a31,
    0xcc8e6e,
    0x9f827b,
    0.82,
    1.005,
    1.11,
  ],
  ['nessa', 'weaver', 'sister', '', 'pitcher', 0x293f65, 0x658583, 0x975036, 0x3e1a16, 0.54, 0.986, 1.02],
  [
    'fenric',
    'armorer',
    'innkeeper',
    'armorer',
    'sister',
    0x602921,
    0x1d303d,
    0x87513d,
    0x170e0e,
    0.57,
    1.056,
    1.08,
  ],
  ['elva', 'sister', 'weaver', 'sister', 'herbs', 0x253924, 0xb28351, 0xc58a6a, 0xd1ae94, 0.92, 0.969, 0.956],
  [
    'cael',
    'chronicler',
    'astronomer',
    'chronicler',
    'chronicler',
    0x272838,
    0x5c2a23,
    0xba7b52,
    0x786161,
    0.82,
    1.074,
    0.886,
  ],
  [
    'hester',
    'innkeeper',
    'chronicler',
    'innkeeper',
    'apples',
    0x653338,
    0xc99c70,
    0xb27451,
    0x64504a,
    0.66,
    0.956,
    1.115,
  ],
  [
    'dara',
    'weaver',
    'chronicler',
    'weaver',
    'herbs',
    0x805124,
    0x997045,
    0x945232,
    0x3a2421,
    0.48,
    1.01,
    0.954,
  ],
  [
    'jory',
    'innkeeper',
    'innkeeper',
    '',
    'astronomer',
    0x2d5871,
    0x447e76,
    0xc8804e,
    0x9c6632,
    0.36,
    1.02,
    0.995,
  ],
  ['alda', 'weaver', 'weaver', '', 'weaver', 0x8e3839, 0x632547, 0x89503c, 0x3a2a27, 0.51, 0.96, 1.02],
  [
    'roth',
    'armorer',
    'armorer',
    'armorer',
    'sister',
    0x20384b,
    0x916536,
    0xb67854,
    0x663428,
    0.45,
    1.078,
    1.083,
  ],
  [
    'nial',
    'innkeeper',
    'astronomer',
    'chronicler',
    'chronicler',
    0x513524,
    0x363841,
    0xb98862,
    0x9c8b7b,
    0.9,
    1.036,
    1.01,
  ],
  [
    'bess',
    'sister',
    'sister',
    'innkeeper',
    'weaver',
    0x673420,
    0x48212d,
    0xe09567,
    0x8c3d1f,
    0.38,
    1.012,
    0.958,
  ],
  [
    'ulric',
    'astronomer',
    'astronomer',
    'innkeeper',
    'bell',
    0x254735,
    0x582e2b,
    0xac6f4a,
    0x8f8b8b,
    0.76,
    1.023,
    1.045,
  ],
]) {
  people[id] = { ...people[base], cut, hat, tool, dress: base, cloth, lining, skin, hair, age, height, width }
}

export function npcEyes(kind) {
  return (people[kind]?.height || 1) * (1.815 - 0.027 + (people[kind]?.dwarf ? 1.14 : 0.96) * (1.986 - 1.815))
}

import { stageSculpt } from './features.js'
const { abs, PI, cos, sin, max } = Math
const tau = 2 * PI,
  gold = [0xba8a46, 0.48],
  brass = [0x845431, 0.53],
  silver = [0xbac6c6, 0.52]
const leather = [0x482b1b, 0.05, -1],
  linen = [0xab9474],
  iron = [0x393e47, 0.55]
const path = (n, point) => Array.from({ length: n + 1 }, (_, i) => point(i / n, i))
const rim = (g, m, x, y, z, r, w, n = 20) =>
  g.cord(
    m,
    path(n, (u) => [x + r * cos(tau * u), y + r * sin(tau * u), z]),
    w,
    5,
  )
// Root each lock on the same cheek surface as the mouth. The tips
// follow the jaw while the moustache stays with the upper lip.
function tradeBeard(g, p, at, side, smith) {
  const tone = [p.hair, 0.022, -3]
  const end = smith ? 1.779 : 1.705
  const curl = smith ? 0.009 : 0.014
  g.bone = 'jaw'
  g.oval(tone, 0, 1.836, 0.121, 0.078, 0.037, 0.041, 16, 10)
  for (let j = 0; j < 93; j++) {
    const u = (j + 0.5) / 93,
      grain = sin(17.31 * j + side),
      brush = cos(2.26 * j)
    const startX = u * 0.124
    const startY = 1.862 + 0.088 * u ** 2.5 + 0.007 * grain + 0.023 * Math.exp(-((u - 0.39) ** 2) / 0.012)
    const startZ = at(startX, startY) + 0.002
    const finish = end + (0.054 + (smith ? 0.01 : 0)) * u ** 2 + 0.009 * grain + 0.006 * brush
    const coarse = j % 3 === 0,
      width = coarse ? 0.008 : 0.00174
    g.cord(
      tone,
      path(9, (t) => {
        const arc = sin(t * PI),
          tip = t * t
        return [
          side *
            (startX * (1 - (smith ? 0.22 : 0.37) * tip) + 0.0065 * arc * sin(3 * u - 1) + 0.003 * grain * t),
          startY + (finish - startY) * t,
          startZ +
            (smith ? 0.028 : 0.067) * t +
            0.017 * arc +
            curl * arc * brush -
            0.048 * u * u * t +
            0.004 * sin(4 * t + 12 * u) +
            (coarse ? 0 : 0.008),
          width * (0.33 + arc * 0.81) * (1 - 0.9 * tip ** 2),
          0.81 + 0.17 * brush + 0.18 * grain + 0.13 * t,
        ]
      }),
      width,
      4,
    )
  }
  g.bone = 'head'
  for (let i = 0; i < 31; i++) {
    const u = i / 31,
      tilt = 0.006 * sin(7.43 * i + side)
    g.cord(
      tone,
      path(8, (t) => [
        side * (0.002 + (0.052 + 0.016 * u) * t + 0.001 * cos(5 * t + i)),
        1.915 - 0.012 * u - 0.033 * t * t + tilt * t,
        0.166 + 0.009 * sin(PI * t) - 0.021 * t * t + 0.004 * cos(6 * u) + 0.003 * sin(5 * t + i),
        (0.00165 + 0.0011 * sin(i * 2.35) ** 2) * (1 - 0.94 * t ** 3),
        0.87 + 0.26 * sin(5.1 * i) + 0.1 * t,
      ]),
      0.002,
      4,
    )
  }
}
function coiffure(g, p, id, at) {
  const hair = [p.hair, 0.035, -3],
    cut = id === 'innkeeper' || id === 'armorer'
  const bald = id === 'astronomer' || id === 'armorer'
  const dark = id === 'chronicler'
  const silver = id === 'weaver'
  const n = dark ? 14 : 18
  g.bone = 'head'
  // Locks around an off-centre part follow the skull, then sweep to
  // the nape. Vary their size and sheen with each pass of the comb.
  if (id !== 'armorer') {
    g.oval(hair, 0, 2.016, -0.077, 0.157, 0.165, 0.141, 17, 9)
    if (!cut)
      g.shell(
        hair,
        0,
        -0.116,
        [
          [1.693, 0.122, 0.069, 0, -0.035],
          [1.776, 0.14, 0.077, 0, -0.03],
          [1.913, 0.156, 0.109, 0, -0.006],
          [2.09, 0.155, 0.132, 0, 0.026],
        ],
        20,
      )
  }
  if (!bald) g.oval(hair, 0, 2.121, -0.011, 0.164, 0.073, 0.181, 22, 10)
  if (!bald) {
    const part = silver ? -0.049 : dark ? 0.039 : 0.009
    for (let s of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const f = i / n,
          a = f * 1.72 - 0.11,
          wave = sin(i * 4.43)
        g.cord(
          hair,
          path(10, (u) => {
            const curve = sin(u * PI * 0.86),
              side = cos(a) * (0.65 + 0.35 * u)
            return [
              part * (1 - u) + s * (0.164 + 0.006 * wave) * curve,
              2.149 - (0.065 + 0.011 * wave) * cos(a) - 0.15 * u * u + 0.035 * sin(PI * u) + 0.017 * f,
              0.126 * side - 0.14 * f + 0.052 * (1 - u) - 0.039 * u,
              0.014 + 0.013 * sin(PI * u),
              0.86 + 0.25 * wave,
            ]
          }),
          0.03,
          5,
        )
      }
      // Fine flyaway strands break the leading edge of the hairline.
      for (let j = 0; j < 6; j++) {
        const o = j * 0.004
        g.cord(
          hair,
          path(12, (u) => [
            s * (0.145 + 0.0022 * j) * sin(1.75 * u) + part * (1 - u),
            2.073 + o + 0.011 * sin(PI * u + j * 0.4) - 0.118 * u * u - 0.024 * sin(j * 1.2) * u,
            0.146 + o * 0.61 - 0.106 * u * u,
            0.00034 + 0.0046 * sin(PI * u),
            0.61 + 0.1 * j,
          ]),
          0.002,
          4,
        )
      }
    }
  }
  for (const s of [-1, 1]) {
    if (id !== 'armorer') {
      g.oval(hair, s * 0.123, cut ? 2.018 : 1.946, -0.048, 0.043, cut ? 0.103 : 0.166, 0.093)
    }
    if (id !== 'armorer')
      for (let i = 0; i < 8; i++) {
        const a = i / 7,
          wave = sin(21 * i)
        g.cord(
          hair,
          path(9, (u) => [
            s * (0.129 + 0.007 * wave + 0.011 * sin(PI * u) + 0.01 * u * u),
            2.087 - u * (cut ? 0.183 : 0.353) + 0.011 * wave,
            0.051 - a * 0.191 - 0.01 * u - 0.088 * u * u + 0.013 * cos(6 * u + i),
            (0.018 + 0.011 * sin((u + a) * PI) - 0.005 * u) * (0.29 + 0.71 * sin(PI * u) ** 0.52),
            0.72 + 0.26 * wave,
          ]),
          0.023,
          5,
        )
      }
    if (bald && p.mage === 'man' && !p.dwarf) {
      tradeBeard(g, p, at, s, id === 'armorer')
    } else if (cut || bald) {
      // Split beard following the lower jaw with a clear mouth opening.
      g.bone = 'jaw'
      g.oval(hair, 0, 1.841, 0.115, 0.085, 0.042, 0.063, 12, 8)
      for (let j = 0; j < 24; j++) {
        const u = (j + 0.5) / 24,
          taper = sin(j * 3.47)
        const length = id === 'astronomer' ? 0.183 : id === 'armorer' ? 0.079 : 0.112
        g.cord(
          hair,
          path(6, (t) => [
            s * (0.106 * u * (1 - 0.64 * t) + 0.004 * sin(t * 4 + j * 0.18)),
            1.879 + 0.054 * u * u - length * t * (1 - 0.31 * u * u) + 0.021 * taper * t,
            0.129 - 0.064 * u * u + t * (0.086 + 0.043 * u * u) + 0.013 * sin(t * PI) + 0.006 * taper,
            (0.009 + 0.011 * sin(PI * (0.132 + t * 0.867))) * (1 - 0.68 * t ** 3),
            0.75 + 0.28 * taper + 0.24 * t,
          ]),
          0.012,
          4,
        )
      }
      g.bone = 'head'
      for (let j = 0; j < 7; j++) {
        g.cord(
          hair,
          path(7, (u) => [
            s * (0.002 + 0.059 * u),
            1.922 - 0.042 * u * u - j * 0.0023 - 0.003 * u,
            0.17 + 0.007 * sin(PI * u) - 0.013 * u * u + 0.001 * j,
            0.005 + 0.004 * sin(u * PI) - 0.003 * u,
            0.64 + 0.058 * j,
          ]),
          0.008,
          4,
        )
      }
    } else {
      // A woven braid tapers below the shoulder.
      const braid = (u, a) => [
        s * (0.149 + 0.036 * u + 0.014 * sin(a)),
        2.037 - u * 0.477,
        0.057 + 0.201 * u + 0.013 * cos(a),
        0.023 * (1 - u * 0.47),
        0.86 + 0.18 * cos(a),
      ]
      for (let i = 0; i < 3; i++)
        g.cord(
          hair,
          path(46, (u) => braid(u, 10 * PI * u + (i * tau) / 3)),
          0.016,
          5,
        )
      for (const u of [0.31, 0.76, 0.93]) {
        const [x, y, z] = braid(u, 0)
        g.oval(gold, x, y, z - 0.012, 0.032, 0.011, 0.035, 10, 5, -0.17 * s)
      }
      g.oval([p.stone, 0.1, 0.42], s * 0.164, 1.9, 0.051, 0.011, 0.033, 0.011, 7, 3)
      rim(g, gold, s * 0.162, 1.918, 0.05, 0.024, 0.0028, 12)
    }
  }
  if (dark || silver) {
    g.oval(hair, 0, 2.12, -0.162, 0.152, 0.14, 0.123, 14, 9)
    for (let i = 0; i < 5; i++) {
      g.cord(
        i === 3 ? gold : hair,
        path(24, (u) => [
          0.153 * sin(tau * u),
          2.128 + i * 0.024 + 0.014 * sin(tau * u),
          -0.167 + 0.106 * cos(tau * u),
        ]),
        i === 3 ? 0.008 : 0.017,
      )
    }
  }
}
function headwear(g, p, id) {
  g.bone = 'head'
  const cloth = [p.cloth],
    lining = [p.lining],
    gem = [p.stone, 0.09, 0.78]
  if (id === 'sister') {
    const arch = (u, v) => {
      const a = PI * (u - 0.5),
        ripple = 0.017 * cos(12 * a + v * 1.7)
      return [
        (0.237 + ripple + 0.041 * v) * sin(a),
        1.642 + 0.611 * max(0, cos(a)) ** 0.61 - 0.218 * v * v,
        0.175 - 0.523 * v + ripple * 0.32,
        0.8 + ripple * 8,
      ]
    }
    g.grid(cloth, 44, 12, arch)
    g.oval(cloth, 0, 1.893, -0.19, 0.25, 0.25, 0.152)
    for (const v of [0.002, 0.036, 0.105])
      g.cord(
        v === 0.036 ? lining : gold,
        path(36, (u) => arch(u, v).slice(0, 3)),
        v === 0.036 ? 0.013 : 0.005,
      )
    g.oval(gold, 0, 2.245, 0.19, 0.04, 0.043, 0.011, 8, 4)
    g.oval(gem, 0, 2.244, 0.202, 0.019, 0.024, 0.007, 6, 3)
    // Circlet of linked brass leaves under the veil.
    for (let s of [-1, 1]) {
      g.cord(
        gold,
        path(12, (u) => [s * 0.153 * sin(1.49 * u), 2.074 + 0.029 * u, 0.181 * cos(1.49 * u)]),
        0.006,
      )
      for (let j = 0; j < 5; j++) {
        const a = 0.27 * j + 0.11
        g.oval(
          gold,
          s * 0.166 * sin(a),
          2.092 + a * 0.019,
          0.188 * cos(a),
          0.007,
          0.019,
          0.007,
          5,
          3,
          s * 0.45,
        )
      }
    }
    g.oval(gem, 0, 2.065, 0.187, 0.011, 0.025, 0.009, 6, 3)
  } else if (id === 'astronomer') {
    // An aged brass loupe, with a second smaller movable lens.
    for (const s of [-1, 1]) {
      rim(g, gold, s * 0.059, 1.981, 0.203, 0.044, 0.0037)
      g.cord(
        brass,
        [
          [s * 0.103, 1.985, 0.203],
          [s * 0.159, 1.99, 0.052],
          [s * 0.148, 1.991, -0.013],
        ],
        0.004,
      )
    }
    g.cord(
      gold,
      [
        [-0.017, 1.992, 0.204],
        [0, 2.002, 0.214],
        [0.017, 1.992, 0.204],
      ],
      0.0033,
    )
    rim(g, brass, -0.1, 2.042, 0.206, 0.024, 0.0035, 16)
    g.oval(gem, -0.121, 2.025, 0.207, 0.007, 0.007, 0.007, 6, 3)
    g.shell(
      cloth,
      0,
      -0.03,
      [
        [2.062, 0.172, 0.177],
        [2.114, 0.193, 0.199],
        [2.199, 0.178, 0.174, -0.017],
        [2.264, 0.136, 0.11, -0.04],
        [2.311, 0.005, 0.006, -0.084],
      ],
      28,
      (v, a, t) => {
        v[1] += 0.011 * cos(a * 7) * t
        v[3] = 0.81 + 0.16 * cos(a * 11 + t)
        return v
      },
    )
    g.shell(
      gold,
      0,
      -0.03,
      [
        [2.055, 0.173, 0.178],
        [2.064, 0.178, 0.183],
        [2.087, 0.188, 0.19],
        [2.106, 0.198, 0.203],
      ],
      27,
    )
    for (let i = -4; i <= 4; i++)
      g.oval(
        gem,
        0.197 * sin(i * 0.316),
        2.08,
        0.17 * cos(i * 0.316) - 0.03 * (1 - cos(i * 0.316)),
        0.006,
        0.013,
        0.006,
        5,
        2,
      )
  } else if (id === 'innkeeper') {
    // A baker's cap, characteristically slouched over one ear.
    for (let i = 0; i < 2; i++)
      g.oval(
        i ? cloth : lining,
        -i * 0.053,
        2.126 + i * 0.066,
        -0.025,
        0.197 + 0.049 * i,
        0.069 + 0.031 * i,
        0.223,
        23,
        9,
        0.14,
      )
    g.oval(gold, 0.141, 2.11, 0.133, 0.029, 0.052, 0.018, 8, 4, 0.32)
    g.oval(gem, 0.14, 2.105, 0.15, 0.014, 0.026, 0.008, 7, 3)
  } else if (id === 'weaver') {
    const silk = (u, v) => {
      const a = tau * u
      return [
        (0.175 + 0.013 * sin(PI * v)) * sin(a),
        2.069 + 0.089 * v + 0.024 * cos(2 * a + v * 1.5),
        -0.029 + 0.224 * cos(a),
        0.89 + 0.08 * sin(39 * a),
      ]
    }
    g.grid(lining, 40, 7, silk, true)
    for (let v of [0.01, 0.23, 0.74, 0.98])
      g.cord(
        gold,
        path(36, (u) => silk(u, v).slice(0, 3)),
        0.003,
      )
    for (let i = -5; i <= 5; i++)
      g.oval(i % 2 ? gold : gem, ...silk(i * 0.035, 0.5).slice(0, 3), 0.009, 0.017, 0.008, 5, 3)
  } else if (id === 'chronicler') {
    g.cord(
      gold,
      [
        [0.146, 2.018, 0.023],
        [0.18, 2.18, 0.015],
        [0.24, 2.32, -0.054],
      ],
      0.005,
    )
    for (let s of [-1, 1])
      g.grid(linen, 3, 14, (v, u) => [
        0.15 + 0.09 * u + s * v * 0.031 * sin(PI * u),
        2.064 + 0.256 * u + 0.05 * v,
        -0.079 * u + 0.009 * v,
        0.67 + 0.2 * cos(104 * u + v),
      ])
    g.oval(gold, 0.163, 2.073, 0.025, 0.034, 0.033, 0.016, 8, 4)
    g.oval(gem, 0.167, 2.073, 0.044, 0.015, 0.017, 0.008, 6, 3)
  } else if (id === 'armorer') {
    // Copper stud and an old, oblique scar across the brow.
    rim(g, gold, 0.15, 1.909, 0.027, 0.023, 0.004, 12)
    for (let i = 0; i < 2; i++) {
      const d = 0.0025 * i
      g.cord(
        i ? [0xb2715d, 0.03, -2] : [0x5c2a1e, 0.03, -2],
        [
          [0.031 + d, 2.092, 0.147, 0.0003],
          [0.045 + d, 2.047, 0.167, 0.003],
          [0.06 + d, 2.015, 0.167, 0.002],
          [0.066 + d, 2.002, 0.159, 0.0005],
        ],
        0.002,
        4,
      )
    }
  }
}

export function* craftsman(g, id) {
  const p = people[id]
  g.bone = 'spine'
  g.shell(
    [p.skin, 0.03, -2],
    0,
    -0.006,
    [
      [1.651, 0.132, 0.107],
      [1.77, 0.091, 0.092],
      [1.912, 0.101, 0.11],
    ],
    16,
  )
  g.shell(
    [p.cloth],
    0,
    0,
    [
      [1.744, 0.148, 0.134],
      [1.801, 0.111, 0.108],
      [1.82, 0.094, 0.102],
    ],
    24,
  )
  const at = yield* stageSculpt(g, p, !!p.mage)
  yield
  coiffure(g, p, p.cut ?? id, at)
  if (p.dwarf) dwarfGroom(g, false, false, at, true)
  headwear(g, p, p.hat ?? id)
  yield
  attire(g, p.dress ?? id, p)
  if (p.elder && !p.dwarf) regalia(g, p, id === 'elderTide')
  else tool(g, p.tool ?? id, p)
}

function attire(g, id, p) {
  g.bone = 'spine'
  const smith = id === 'armorer',
    inn = id === 'innkeeper',
    sister = id === 'sister'
  const scholar = id === 'astronomer',
    scribe = id === 'chronicler'
  const worker = smith || inn
  const edging = smith ? silver : gold,
    gem = [p.stone, 0.1, 0.76]
  const outer = smith ? leather : sister ? [p.cloth] : [p.lining]
  const inner = inn ? [0x87644a, 0.04, -1] : smith ? [0x4c3022, 0.04, -1] : [p.cloth]
  // Apron or embroidered stomacher fitted over the jerkin. Its outer
  // edge follows the curve of the ribs; the point tucks under the belt.
  const panel = (u, v, d = 0) => {
    const t = u * 2 - 1,
      width = (worker ? 0.146 : scribe ? 0.081 : 0.106) * (0.81 + 0.24 * v)
    return [
      t * width,
      1.259 + 0.391 * v,
      0.154 + 0.068 * v - 0.038 * v * v + 0.031 * sin(PI * v * 0.64) - width * t * t * 0.236 + d,
      0.91 + 0.08 * sin(4 * PI * u),
    ]
  }
  g.grid(inner, 16, 10, (u, v) => panel(u, v))
  for (const s of [-1, 1]) {
    for (const w of [0.013, 0.058]) {
      g.grid(w === 0.013 ? edging : brass, 1, 13, (u, v) => panel(0.5 + s * (0.5 - w - u * 0.019), v, 0.004))
    }
    for (let i = 0; i < 6; i++)
      g.oval(
        worker ? edging : brass,
        ...panel(0.5 + s * 0.38, 0.063 + i * 0.108, 0.004).slice(0, 3),
        0.007,
        0.007,
        0.004,
        6,
        3,
      )
  }
  if (worker) {
    g.cord(
      leather,
      [
        [-0.079, 1.475, 0.195],
        [-0.016, 1.454, 0.222],
        [0.071, 1.472, 0.195],
      ],
      0.014,
    )
    for (let i = 0; i < 2; i++) {
      const x = -0.044 + 0.087 * i
      g.oval(edging, x, 1.461, 0.224, 0.011, 0.011, 0.009, 6, 3)
    }
  } else {
    for (let s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const v = 0.03 + i * 0.107
        g.cord(
          scribe ? brass : linen,
          [
            panel(0.5 - s * 0.28, v, 0.007),
            panel(0.5, v + 0.057, 0.01),
            panel(0.5 + s * 0.28, v + 0.11, 0.007),
          ].map((v) => v.slice(0, 3)),
          0.0037,
          4,
        )
      }
  }
  // Cover the shoulder joint with a continuous cowl. The hem follows
  // the upper arms, leaving the collar firmly attached to the chest.
  const shawl = (u, v, d = 0) => {
    const a = tau * u,
      x = sin(a),
      z = cos(a)
    const pleat = 0.012 * cos(15 * a + v * 1.74) * v
    const radius = 0.122 + (0.311 + pleat) * sin(v * PI * 0.54)
    const fold = sin(v * 11 + 0.84 * z + 2.7 * x) * 0.011 + pleat
    const depth = 0.141 + 0.082 * sin(v * PI * 0.52) + fold
    const side = abs(x) ** 2.1
    const front = (worker ? 0.122 : scholar ? 0.255 : sister ? 0.29 : 0.198) * (1 - side)
    const y = 1.803 + 0.019 * cos(a * 3) - v * (front + 0.035) - side * v ** 3 * 0.149
    const bone = ['spine', x > 0 ? 'arm1' : 'arm-1', side * v * v * 0.74]
    return [x * (radius + d), y, z * (depth + d), 0.88 + fold * 6 + 0.066 * cos(32 * a - v), bone]
  }
  g.grid(outer, 56, 13, (u, v) => shawl(u, v), true)
  for (const v of [0.034, 0.815, 0.946]) {
    g.grid(
      v === 0.815 ? brass : edging,
      56,
      1,
      (u, t) => shawl(u, v + t * (v === 0.815 ? 0.022 : 0.046), 0.004),
      true,
    )
  }
  if (worker) {
    for (let s of [-1, 1]) {
      g.cord(
        leather,
        [
          [s * 0.113, 1.61, 0.192],
          [s * 0.165, 1.739, 0.151],
          [s * 0.18, 1.793, 0],
          [s * 0.139, 1.606, -0.186],
        ],
        0.029,
        6,
      )
      g.oval(edging, s * 0.142, 1.66, 0.196, 0.019, 0.022, 0.006, 8, 4)
    }
    return
  }
  // A star wheel, reliquary, wax seal, or sunburst brooch.
  const y = scholar ? 1.575 : sister ? 1.587 : 1.643
  for (let s of [-1, 1]) {
    g.cord(
      edging,
      path(14, (u) => [
        s * 0.206 * u,
        y + 0.138 * u ** 0.86,
        0.249 - 0.059 * u * u,
        0.006,
        0.72 + 0.26 * cos(71 * u),
      ]),
      0.006,
      5,
    )
    for (let i = 0; i < 4; i++) {
      const u = 0.31 + i * 0.154
      g.oval(
        edging,
        s * 0.206 * u,
        y + 0.138 * u ** 0.86,
        0.249 - 0.059 * u * u,
        0.009,
        0.014,
        0.006,
        6,
        3,
        -s * 0.54,
      )
    }
  }
  rim(g, edging, 0, y, 0.252, 0.049, 0.008)
  g.oval(brass, 0, y, 0.249, 0.044, 0.047, 0.012, 16, 5)
  if (scholar || id === 'weaver') {
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      g.oval(edging, 0.049 * sin(a), y + 0.049 * cos(a), 0.259, 0.009, j % 2 ? 0.02 : 0.041, 0.007, 5, 3, -a)
    }
  } else if (sister) {
    g.cord(
      edging,
      [
        [0, y - 0.039, 0.251, 0.014],
        [0, y - 0.098, 0.242, 0.009],
        [0, y - 0.116, 0.241, 0.021],
        [0, y - 0.139, 0.241, 0],
      ],
      0.01,
    )
    g.cord(
      edging,
      [
        [-0.039, y - 0.088, 0.249],
        [0.039, y - 0.088, 0.249],
      ],
      0.009,
    )
  }
  g.oval(gem, 0, y, 0.265, 0.022, 0.029, 0.012, 9, 4)
}

function tool(g, id, p) {
  g.bone = 'hand1'
  const x = 0.346,
    z = 0.09
  const ring = (m, y, r, w) =>
    g.cord(
      m,
      path(14, (u) => [x + sin(tau * u) * r, y, z + cos(tau * u) * r]),
      w,
      5,
    )
  const shaft = (m, lo, hi, r) =>
    g.shell(
      m,
      x,
      z,
      [
        [lo, 0],
        [lo, r],
        [hi, r],
        [hi, 0],
      ],
      12,
    )
  if (id === 'yrsa') {
    // Divided brass quadrant, sighting tube and a little plumb bob.
    shaft(leather, 0.85, 1.205, 0.023)
    for (const y of [0.861, 0.915, 1.081, 1.164]) ring(gold, y, 0.026, 0.008)
    const arc = (a, r) => [x + r * sin(a), 1.319 - r * cos(a), z]
    for (const r of [0.119, 0.159])
      g.cord(
        gold,
        path(24, (t) => arc((t - 0.5) * 1.78, r)),
        0.007,
      )
    for (let i = 0; i < 19; i++) {
      const a = (i / 18 - 0.5) * 1.78
      g.cord(i % 9 ? silver : brass, [arc(a, i % 9 ? 0.133 : 0), arc(a, 0.159)], i % 9 ? 0.002 : 0.011, 5)
    }
    g.cord(
      brass,
      [
        [x - 0.123, 1.323, z],
        [x + 0.118, 1.323, z],
      ],
      0.015,
      10,
    )
    g.oval([p.stone, 0.1, 0.76], x, 1.322, z + 0.011, 0.019, 0.019, 0.012)
    g.cord(
      gold,
      [
        [x, 1.31, z + 0.029],
        [x + 0.044, 1.177, z + 0.029],
      ],
      0.002,
    )
    g.oval(iron, x + 0.044, 1.177, z + 0.029, 0.01, 0.018, 0.009)
  } else if (id === 'torven') {
    // A ceremonial tuning fork, graduated with the seven bell notes.
    shaft(leather, 0.688, 1.384, 0.024)
    for (const y of [0.704, 0.84, 1.129, 1.311, 1.358]) ring(gold, y, 0.024, 0.009)
    for (const s of [-1, 1]) {
      g.cord(
        silver,
        [
          [x, 1.35, z],
          [x + 0.063 * s, 1.401, z],
          [x + 0.064 * s, 1.68, z],
          [x + 0.064 * s, 1.701, z, 0.003],
        ],
        0.021,
        8,
      )
      for (let j = 0; j < 7; j++) g.oval(gold, x + 0.064 * s, 1.44 + j * 0.033, z, 0.023, 0.004, 0.023, 8, 4)
    }
    g.oval([p.stone, 0.14, 1.41], x, 1.365, z + 0.02, 0.029, 0.045, 0.02, 6, 6)
  } else if (id === 'apples' || id === 'herbs') {
    // Hazel basket, curved carrying handle and two bands of willow weave.
    const hazel = [0x995827]
    rim(g, hazel, x, 0.794, z, 0.166, 0.012, 16)
    g.shell(
      hazel,
      x,
      z,
      [
        [0.523, 0.024],
        [0.538, 0.133],
        [0.724, 0.199],
        [0.736, 0.186],
        [0.692, 0.181],
      ],
      14,
    )
    for (let j = 0; j < 5; j++)
      ring(j === 4 ? leather : [0xcf8743], 0.551 + j * 0.044, 0.137 + j * 0.015, 0.007)
    for (let j = 0; j < 13; j++) {
      const a = (tau * j) / 13
      g.cord(
        leather,
        [
          [x + 0.138 * sin(a), 0.54, z + 0.138 * cos(a)],
          [x + 0.194 * sin(a), 0.727, z + 0.194 * cos(a)],
        ],
        0.005,
        4,
      )
    }
    for (let j = 0; j < 9; j++) {
      const a = j * 2.399
      const u = x + 0.041 * Math.sqrt(j) * sin(a),
        v = z + 0.041 * Math.sqrt(j) * cos(a)
      if (id === 'apples') {
        const y = 0.795 - 0.007 * j
        g.oval([j % 3 ? 0xb9281f : 0xe7a834], u, y, v, 0.061, 0.056, 0.063, 8, 5)
        g.cord(
          leather,
          [
            [u, y + 0.051, v],
            [u + 0.013, y + 0.076, v],
          ],
          0.004,
          4,
        )
      } else {
        const tip = [u + 0.083 * sin(a), 0.825 + 0.104 * sin(a * 2), v + 0.073 * cos(a)]
        g.cord([0x789244], [[u, 0.692, v], tip], 0.009, 4)
        g.oval([j % 2 ? 0xd4a153 : 0x9f7fab], ...tip, 0.037, 0.074, 0.032, 7, 5)
      }
    }
  } else if (id === 'pitcher') {
    rim(g, brass, x, 0.895, z, 0.103, 0.017, 16)
    g.shell(
      [0x467c94, 0.19],
      x,
      z,
      [
        [0.531, 0],
        [0.54, 0.081],
        [0.68, 0.128],
        [0.753, 0.109],
        [0.815, 0.052],
        [0.861, 0.056],
      ],
      16,
    )
    ring(gold, 0.853, 0.063, 0.011)
    ring(brass, 0.724, 0.119, 0.008)
  } else if (id === 'bell') {
    shaft(leather, 0.931, 1.21, 0.026)
    g.oval(gold, x, 1.21, z, 0.042, 0.044, 0.042)
    g.shell(
      brass,
      x,
      z,
      [
        [0.68, 0.145],
        [0.707, 0.146],
        [0.739, 0.116],
        [0.88, 0.081],
        [0.922, 0.054],
        [0.942, 0.025],
      ],
      20,
    )
    ring(gold, 0.697, 0.145, 0.009)
    ring(gold, 0.9, 0.07, 0.008)
    g.oval(iron, x, 0.674, z, 0.034, 0.039, 0.034)
  } else if (id === 'sister') {
    // Open brass lantern with a loop above the hand and a sheltered flame.
    rim(g, brass, x, 0.887, z, 0.099, 0.009, 14)
    g.shell(
      gold,
      x,
      z,
      [
        [0.742, 0.105],
        [0.753, 0.115],
        [0.789, 0.049],
        [0.811, 0.008],
      ],
      10,
    )
    g.shell(
      brass,
      x,
      z,
      [
        [0.503, 0],
        [0.536, 0.113],
        [0.573, 0.104],
        [0.588, 0.02],
      ],
      10,
    )
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5
      g.cord(
        gold,
        [
          [x + 0.091 * sin(a), 0.56, z + 0.091 * cos(a)],
          [x + 0.091 * sin(a), 0.751, z + 0.091 * cos(a)],
        ],
        0.008,
      )
    }
    ring(gold, 0.564, 0.105, 0.009)
    shaft([0xffcc89, 0.01, 0.5], 0.564, 0.641, 0.037)
    g.shell(
      [0xff8c21, 0.08, 4],
      x,
      z,
      [
        [0.622, 0],
        [0.656, 0.041],
        [0.685, 0.025, 0.02, 0.004],
        [0.732, 0.001, 0.003, -0.012],
      ],
      9,
    )
  } else if (id === 'astronomer') {
    shaft(leather, 0.776, 1.159, 0.038)
    shaft(brass, 1.128, 1.272, 0.028)
    shaft(iron, 1.257, 1.352, 0.022)
    for (const y of [0.791, 0.837, 1.113, 1.155, 1.261, 1.349]) ring(gold, y, y > 1.17 ? 0.031 : 0.044, 0.009)
    g.oval([p.stone, 0.22, 0.59], x, 1.355, z, 0.025, 0.01, 0.025)
  } else if (id === 'innkeeper') {
    const a = x + 0.149
    rim(g, silver, x + 0.101, 0.981, z, 0.1, 0.015, 13)
    g.shell(
      iron,
      a,
      z,
      [
        [0.807, 0.01],
        [0.812, 0.112],
        [0.941, 0.107],
        [1.065, 0.093],
        [1.071, 0.102],
        [1.083, 0.095],
        [1.078, 0.081],
        [0.956, 0.081],
      ],
      18,
    )
    for (const y of [0.819, 0.87, 1.031, 1.077])
      g.cord(
        y === 0.87 ? gold : silver,
        path(18, (u) => [
          a + (0.111 - (y - 0.807) * 0.06) * sin(tau * u),
          y,
          z + (0.111 - (y - 0.807) * 0.06) * cos(tau * u),
        ]),
        0.007,
      )
    g.oval(brass, a, 1.052, z, 0.09, 0.009, 0.09, 14, 4)
  } else if (id === 'chronicler') {
    shaft(linen, 0.766, 1.249, 0.041)
    for (let y of [0.88, 0.904, 1.078]) ring([0x812d29], y, 0.043, 0.009)
    g.oval([0x922823], x, 1.076, z + 0.046, 0.036, 0.034, 0.014)
    g.oval(gold, x, 1.076, z + 0.061, 0.012, 0.017, 0.007, 6, 3)
    ring(brass, 1.243, 0.031, 0.004)
  } else if (id === 'weaver') {
    shaft(leather, 0.695, 1.27, 0.014)
    for (let i = 0; i < 11; i++)
      ring(i % 3 ? [p.cloth] : [p.lining], 0.749 + i * 0.009, 0.046 + 0.014 * sin((PI * i) / 10), 0.011)
    g.shell(gold, x, z, [
      [0.711, 0.018],
      [0.733, 0.086],
      [0.749, 0.072],
      [0.759, 0.021],
    ])
    g.cord(
      linen,
      [
        [x + 0.054, 0.825, z],
        [x + 0.018, 0.912, z],
        [x, 1.213, z],
      ],
      0.003,
    )
  } else if (id === 'armorer') {
    shaft(leather, 0.788, 1.353, 0.028)
    for (let y of [0.809, 1.12, 1.246]) ring(silver, y, 0.029, 0.005)
    g.cord(
      iron,
      [
        [x - 0.164, 1.31, z, 0.01],
        [x - 0.088, 1.31, z, 0.061],
        [x + 0.111, 1.31, z, 0.071],
        [x + 0.126, 1.31, z, 0.082],
        [x + 0.13, 1.31, z, 0.002],
      ],
      0.06,
      5,
    )
    for (const x1 of [x - 0.043, x + 0.051])
      g.cord(
        gold,
        [
          [x1 - 0.006, 1.31, z],
          [x1 + 0.005, 1.31, z],
        ],
        0.075,
        5,
      )
  }
}

// Neris wears a river-pearl comb, a pair of articulated gill earrings
// and overlapping layers of blue silk. Thane wraps the old bronze visor
// in cloth and wears his order's coal torc over a wolfskin collar.
function regalia(g, p, tide) {
  const edge = tide ? silver : gold,
    gem = [p.stone, 0.11, 0.91]
  const pearl = tide ? [0xd6eae9, 0.13] : [0xbe8957, 0.51]
  const cloth = [p.cloth],
    dark = [p.lining]
  const band = (y, h, r, d, tilt, mat) => {
    g.shell(
      mat,
      0,
      -0.013,
      [
        [y, r - 0.006, d - 0.004],
        [y + 0.2 * h, r + 0.004, d + 0.007],
        [y + 0.82 * h, r + 0.008, d + 0.006],
        [y + h, r, d],
      ],
      32,
      (pt, a, v) => {
        pt[1] += tilt * sin(a) + 0.012 * cos(2 * a + 0.5)
        pt[3] = 0.85 + 0.073 * sin(11 * a + 2 * v) + 0.095 * cos(14 * v)
        return pt
      },
    )
  }
  g.bone = 'head'
  if (tide) {
    // Combed silver swept back from the temples.
    g.oval([p.hair, 0.04, -3], 0, 2.117, -0.169, 0.141, 0.15, 0.13, 18, 8)
    for (let i = -4; i <= 4; i++) {
      let x = i * 0.037,
        z = 0.197 - i * i * 0.0063
      const h = 0.058 + 0.154 * (1 - Math.abs(i) / 5)
      g.cord(
        edge,
        [
          [x, 2.105, z, 0.019],
          [x * 1.35, 2.116 + h * 0.67, z - 0.074, 0.025],
          [x * 1.42, 2.126 + h, z - 0.124, 0.0006],
        ],
        0.01,
        6,
      )
      g.oval(i % 2 ? pearl : gem, x * 1.33, 2.112 + h * 0.695, z - 0.057, 0.012, 0.019, 0.011, 7, 5)
    }
    band(2.089, 0.041, 0.178, 0.211, -0.01, edge)
    band(2.102, 0.015, 0.184, 0.217, -0.01, dark)
    for (let i = -8; i <= 8; i++)
      g.oval(
        pearl,
        0.197 * sin(i * 0.157),
        2.112 + 0.01 * cos(i * 0.314) - 0.01 * sin(i * 0.157),
        0.223 * cos(i * 0.157) - 0.013,
        0.011,
        0.012,
        0.012,
        6,
        3,
      )
  } else {
    g.oval(dark, 0, 2.161, -0.048, 0.195, 0.121, 0.192, 22, 10)
    for (let i = 0; i < 5; i++) {
      const r = 0.197 - 0.003 * i
      band(2.096 + 0.028 * i, 0.044, r, r + 0.012, i % 2 ? -0.021 : 0.024, i % 2 ? cloth : dark)
      if (i % 2 === 0) band(2.104 + 0.028 * i, 0.006, r + 0.009, r + 0.019, 0.024, edge)
    }
    for (const s of [-1, 1]) {
      g.cord(edge, [
        [s * 0.064, 2.134, 0.197, 0.008],
        [s * 0.153, 2.149, 0.139, 0.014],
        [s * 0.189, 2.08, 0.063, 0.024],
        [s * 0.166, 1.947, 0.035, 0.01],
      ])
      g.oval(edge, s * 0.163, 1.982, 0.036, 0.031, 0.048, 0.045, 10, 5)
    }
  }
  g.oval(edge, 0, 2.106, 0.215, 0.044, 0.061, 0.014, 6, 3)
  g.oval(gem, 0, 2.108, 0.227, 0.022, 0.042, 0.013, 6, 4)
  for (const s of [-1, 1]) {
    if (tide) {
      const x = 0.174 * s
      g.oval(pearl, x, 1.95, 0.067, 0.017, 0.024, 0.016)
      for (let j = 0; j < 4; j++) {
        const y = 1.879 - j * 0.045
        g.cord(
          silver,
          [
            [x, 1.952, 0.071],
            [x + s * 0.018 * j, y, 0.108],
          ],
          0.003,
        )
        g.oval(gem, x + s * 0.018 * j, y, 0.109, 0.009, 0.025, 0.01, 6, 4)
      }
    }
  }
  g.bone = 'spine'
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const c = (t) => [
        s * (0.147 + 0.315 * t),
        1.753 - 0.164 * t * i * 0.24 + 0.038 * sin(4 * t),
        0.04 + 0.037 * i + 0.069 * sin(3 * t),
      ]
      g.cord(i === 1 ? edge : dark, path(12, c), i === 1 ? 0.014 : 0.029, 7)
      for (let j = 0; j < 12; j++) {
        const t = j / 11,
          [x, y, z] = c(t)
        if (tide) g.oval(j % 3 ? pearl : gem, x, y, z + 0.016, 0.014, 0.02, 0.018, 6, 3)
        else {
          const length = 0.127 + 0.043 * cos(42 * j + i * 1.9)
          const kink = 0.02 * s * sin(j * 7.722 + i)
          g.cord(
            [(j + i) % 2 ? 0x493c34 : 0x635650, 0.03, -3],
            [
              [x, y, z, 0.041],
              [x + 0.013 * s, y - 0.081, z + 0.041, 0.031],
              [x + 0.045 * s + kink, y - length, z + 0.066, 0.001],
            ],
            0.015,
            5,
          )
          for (let k = 0; k < 3; k++)
            g.cord(
              [(k + j) % 2 ? 0x837565 : 0x483633, 0.03, -3],
              [
                [x + 0.009 * k, y + 0.013, z + 0.034, 0.009],
                [x + 0.013 * s + 0.012 * k, y - 0.07, z + 0.075, 0.011],
                [x + 0.055 * s + kink + 0.005 * k, y - length - 0.013 * sin(k * 9), z + 0.087, 0.001],
              ],
              0.006,
              4,
            )
        }
      }
    }
  }
  for (let k = 0; k < 2; k++) {
    const c = (u) => [
      0.235 * sin(PI * (u - 0.5)),
      1.647 - (0.224 + k * 0.113) * sin(PI * u),
      0.232 + 0.049 * sin(PI * u),
    ]
    g.cord(edge, path(28, c), 0.006)
    if (k === 0)
      for (let s of [-1, 1]) {
        g.cord(
          edge,
          [
            [s * 0.235, 1.647, 0.231],
            [s * 0.246, 1.694, 0.14],
          ],
          0.008,
        )
        g.oval(edge, s * 0.235, 1.647, 0.231, 0.031, 0.034, 0.014)
        g.oval(gem, s * 0.235, 1.647, 0.243, 0.017, 0.021, 0.01, 6, 3)
      }
    for (let i = 1; i < 20; i++) g.oval(i % 3 ? pearl : gem, ...c(i / 20), 0.012, 0.013, 0.012, 6, 4)
  }
  g.bone = 'hand1'
  const x = 0.346,
    z = 0.098
  g.cord(leather, [
    [x, -0.089, z, 0.032],
    [x, 1.06, z, 0.036],
    [x, tide ? 1.615 : 1.736, z, 0.031],
  ])
  for (const y of [0.04, 0.786, 1.175, 1.267, 1.48, 1.516, 1.584])
    g.oval(edge, x, y, z, 0.046, 0.026, 0.046, 9, 3)
  if (tide) {
    rim(g, edge, x, 1.708, z, 0.128, 0.018)
    rim(g, brass, x, 1.708, z, 0.106, 0.007)
    g.oval(gem, x, 1.708, z, 0.049, 0.1, 0.049, 8, 2)
    for (const s of [-1, 1])
      g.cord(edge, [
        [x, 1.473, z, 0.027],
        [x + 0.135 * s, 1.65, z, 0.019],
        [x + 0.102 * s, 1.817, z, 0.016],
        [x + 0.147 * s, 1.978, z, 0.001],
      ])
  } else {
    g.oval(brass, x, 1.628, z, 0.096, 0.054, 0.096)
    g.oval(gem, x, 1.72, z, 0.062, 0.131, 0.062, 8, 3)
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5
      g.cord(
        iron,
        path(9, (t) => [
          x + (0.068 + 0.029 * sin(t * PI)) * sin(a + t),
          1.62 + t * 0.236,
          z + (0.068 + 0.029 * sin(t * PI)) * cos(a + t),
          0.022 - 0.016 * t,
        ]),
        0.012,
        5,
      )
    }
  }
}
