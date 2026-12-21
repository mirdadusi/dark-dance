import { MathUtils } from 'three'
const { sin, cos, PI } = Math
const { damp, smoothstep } = MathUtils
const tau = 2 * PI,
  sides = [-1, 1]
const bronze = [0xa7693a, 0.52]
const gold = [0xe4b970, 0.55]
const iron = [0x24303c, 0.56]
const silver = [0xadc2c8, 0.58]
const dusk = [0x142337]
const wine = [0x4a1923]
const fur = [0xbab5a8, 0.03, -8]
const bone = [0xb8a489, 0.06, -4]
const hollow = [0x08070b]
const star = [0x83dcff, 0.1, 2.38]
const ember = [0xffad48, 0.13, 1.67]
const trace = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))

function ring(g, m, x, y, z, r, w, n = 24) {
  g.cord(
    m,
    trace(n, (t) => [x + r * sin(t * tau), y + r * cos(t * tau), z]),
    w,
    5,
  )
}

function compass(g, x, y, z, r) {
  g.oval(iron, x, y, z, r, r, 0.026, 16, 6)
  ring(g, silver, x, y, z + 0.022, r, 0.006)
  ring(g, gold, x, y, z + 0.024, r * 0.68, 0.003)
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4,
      to = i % 2 ? 0.84 : 1.28
    g.cord(
      i % 2 ? gold : silver,
      [
        [x, y, z + 0.032, 0.006],
        [x + sin(a) * r * 0.44, y + cos(a) * r * 0.44, z + 0.039, 0.17 * r],
        [x + sin(a) * r * to, y + cos(a) * r * to, z + 0.024, 0.001],
      ],
      0.006,
      4,
    )
  }
  g.oval(star, x, y, z + 0.042, 0.26 * r, 0.26 * r, 0.019, 8, 4)
}

// Norrveil expedition reward. Anchored to the forging overlay so changing
// lineage, swapping robes or learning a new school never duplicates it.
export function starMantle(g) {
  g.bone = 'spine'
  for (const s of sides) {
    compass(g, s * 0.246, 1.617, 0.229, 0.064)
    for (let i = 0; i < 3; i++) {
      g.cord(
        i === 1 ? silver : gold,
        trace(18, (t) => [
          s * 0.224 * t,
          1.485 + 0.102 * t * t - 0.024 * i,
          0.264 - 0.033 * t * t + 0.004 * i,
        ]),
        0.0035,
        5,
      )
    }
    // Engraved pauldrons layered like the flight feathers of a snowy owl.
    // The overlap bridges the upper arm and chest during a high cast.
    g.bone = 'arm' + s
    for (let i = 0; i < 6; i++) {
      const d = i / 5
      const leaf = (w, t) => {
        const lift = 0.12 * t + 0.094 * sin(PI * t)
        const span = 0.03 * sin(PI * t) ** 0.54 * w
        return [
          s * (0.263 + 0.22 * t + 0.074 * d * lift),
          1.685 + 0.055 * sin(PI * d) + lift - 0.095 * t * d + 0.017 * (1 - w * w),
          0.16 - 0.37 * d - 0.088 * t + span,
          0.37 + 0.58 * (1 - w * w) + 0.29 * t,
          ['spine', 'arm' + s, 0.18 + 0.82 * smoothstep(t, 0, 0.91)],
        ]
      }
      g.grid(i % 2 ? iron : silver, 5, 8, (u, v) => leaf(u * 2 - 1, v))
      for (const side of [-1, 1])
        g.cord(
          silver,
          trace(8, (t) => {
            const [x, y, z, , weight] = leaf(side, t)
            return [x, y, z, 0.004, 1, weight]
          }),
          0.004,
          4,
        )
      g.cord(
        star,
        trace(6, (t) => {
          const [x, y, z, , weight] = leaf(0, t * 0.73 + 0.19)
          return [x, y + 0.003, z, 0.004, 1, weight]
        }),
        0.004,
        4,
      )
    }
    g.bone = 'spine'
  }
  compass(g, 0, 1.45, 0.269, 0.055)
  // Low-hanging chart sewn into the back of the mantle.
  g.bone = 'mantle'
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * tau
    const x = 0.175 * sin(a),
      y = 1.285 + 0.17 * cos(a),
      z = -0.482 + 0.064 * cos(a)
    g.oval(i % 3 ? silver : star, x, y, z, 0.013, 0.013, 0.014, 7, 5)
    const b = a + tau / 12
    g.cord(
      gold,
      [
        [x, y, z],
        [0.175 * sin(b), 1.285 + 0.17 * cos(b), -0.482 + 0.064 * cos(b)],
      ],
      0.003,
      5,
    )
    if (i % 3 === 0)
      g.cord(
        star,
        [
          [0, 1.285, -0.486, 0.006],
          [x * 0.36, 1.285 + 0.06 * cos(a), -0.475 + 0.023 * cos(a), 0.019],
          [x, y, z, 0.001],
        ],
        0.003,
        4,
      )
  }
}

function organ(g, s) {
  // The gilded lips are cut into each open flue. The ranks are anchored
  // on different shoulder joints so the bellows can open during a chord.
  g.bone = 'fin' + s
  for (let i = 0; i < 7; i++) {
    const t = i / 6,
      x = s * (0.267 + 0.081 * i),
      z = -0.201 - 0.142 * t
    const y = 2.683 - 0.41 * t + 0.108 * sin(3 * PI * t),
      r = 0.043 + 0.004 * cos(PI * i)
    g.shell(
      i % 2 ? bronze : gold,
      x,
      z,
      [
        [1.374 + 0.14 * t, r * 0.35],
        [1.618, r],
        [y - 0.077, r],
        [y - 0.021, r * 1.28],
        [y, r * 1.23],
        [y, r * 0.77],
        [y - 0.077, r * 0.75],
      ],
      12,
    )
    g.oval(hollow, x, y - 0.066, z, r * 0.8, 0.02, r * 0.8, 10, 4)
    for (const dy of [0.014, 0.061, 0.266])
      g.oval(dy === 0.061 ? gold : iron, x, y - dy, z, r * 1.37, 0.011, r * 1.37, 12, 4)
    g.oval(hollow, x, y - 0.181, z + 0.041, 0.027, 0.059, 0.009, 6, 6)
    g.oval(ember, x, y - 0.202, z + 0.051, 0.016, 0.03, 0.004, 6, 4)
    g.oval(bronze, x, 1.768 - 0.07 * t, z, r * 1.42, 0.061, r * 1.42, 10, 6)
  }
  g.cord(
    iron,
    [
      [s * 0.21, 1.708, -0.239, 0.071],
      [s * 0.531, 1.702, -0.29, 0.084],
      [s * 0.82, 1.617, -0.361, 0.038],
    ],
    0.08,
    8,
  )
  for (let i = 0; i < 5; i++) {
    const x = s * (0.323 + i * 0.088),
      y = 1.436 - 0.07 * i,
      z = -0.216 - 0.045 * i
    g.cord(
      bronze,
      [
        [x, 1.654, z],
        [x, y, z],
      ],
      0.006,
      5,
    )
    g.shell(
      gold,
      x,
      z,
      [
        [y - 0.112, 0.055],
        [y - 0.094, 0.041],
        [y - 0.027, 0.033],
        [y, 0.009],
      ],
      9,
    )
    g.oval(ember, x, y - 0.108, z, 0.017, 0.026, 0.017, 8, 5)
  }
}

function cantor(g) {
  g.bone = 'spine'
  // Monumental cowl, the gold stole crossing the cuirass.
  g.shell(
    wine,
    0,
    -0.013,
    [
      [1.535, 0.362, 0.217],
      [1.751, 0.337, 0.251],
      [2.001, 0.251, 0.232],
      [2.191, 0.191, 0.187],
      [2.306, 0.118, 0.123],
      [2.381, 0.002, 0.001],
    ],
    27,
    ([x, y, z], a, v) => [
      x,
      y - 0.128 * Math.max(0, cos(a)) * (1 - v),
      z - 0.041 * v,
      0.61 + 0.29 * sin(13 * a),
      ['spine', 'head', smoothstep(v, 0, 0.61)],
    ],
  )
  for (const s of sides) {
    g.bone = 'spine'
    const edge = (t, w) => [
      s * (0.192 - 0.074 * t + 0.029 * sin(PI * t) + w),
      1.731 - 0.712 * t,
      0.251 - 0.033 * sin(t * PI),
    ]
    g.grid(bronze, 4, 12, (u, v) => edge(v, (u - 0.5) * 0.136))
    for (const side of sides)
      g.cord(
        gold,
        trace(12, (t) => edge(t, 0.068 * side)),
        0.008,
      )
    for (let i = 0; i < 17; i++)
      g.oval(i % 3 ? iron : ember, ...edge(i / 17, 0), 0.029, 0.017, 0.009, 4, 4, s * 0.37)
    organ(g, s)
  }
  g.bone = 'head'
  g.oval(hollow, 0, 1.975, 0.156, 0.208, 0.249, 0.142, 24, 16)
  g.oval(bone, 0, 2.054, 0.182, 0.164, 0.155, 0.132, 22, 12)
  g.oval(hollow, 0, 1.99, 0.306, 0.029, 0.065, 0.037, 5, 5)
  for (const s of sides) {
    g.oval(hollow, 0.087 * s, 2.044, 0.292, 0.061, 0.038, 0.036, 10, 8, s * 0.22)
    g.oval(star, 0.086 * s, 2.041, 0.325, 0.043, 0.009, 0.009, 9, 5, s * 0.16)
    g.oval(gold, 0.087 * s, 2.092, 0.303, 0.094, 0.031, 0.023, 12, 6, s * 0.27)
    g.cord(
      bone,
      [
        [0.128 * s, 2.062, 0.27, 0.043],
        [0.146 * s, 1.989, 0.267, 0.042],
        [0.083 * s, 1.921, 0.29, 0.02],
      ],
      0.028,
    )
    g.cord(
      gold,
      [
        [s * 0.201, 1.786, 0.128, 0.03],
        [s * 0.214, 2.029, 0.191, 0.026],
        [s * 0.155, 2.196, 0.177, 0.024],
        [0, 2.321, 0.077, 0.009],
      ],
      0.018,
      8,
    )
    for (let i = 0; i < 5; i++) {
      const x = 0.019 * i + 0.011
      g.cord(
        i % 2 ? gold : bone,
        [
          [s * x, 1.976, 0.301, 0.014],
          [s * x, 1.934, 0.323, 0.012],
          [s * x, 1.842 + 0.021 * (i % 3), 0.295, 0.002],
        ],
        0.008,
        6,
      )
    }
  }
  ring(g, bronze, 0, 2.041, -0.137, 0.389, 0.036, 42)
  ring(g, ember, 0, 2.041, -0.122, 0.435, 0.008, 42)
  for (let i = 0; i < 21; i++) {
    const a = (i / 20 - 0.5) * 3.91
    g.cord(
      gold,
      [
        [sin(a) * 0.37, 2.041 + cos(a) * 0.37, -0.128, 0.01],
        [sin(a) * 0.437, 2.041 + cos(a) * 0.437, -0.128, 0.025],
        [sin(a) * 0.541, 2.041 + cos(a) * 0.541, -0.135, 0.002],
      ],
      0.01,
      5,
    )
  }
  g.bone = 'jaw'
  for (const s of sides)
    g.cord(
      bone,
      [
        [0.132 * s, 1.951, 0.211, 0.024],
        [0.137 * s, 1.888, 0.242, 0.029],
        [0.098 * s, 1.856, 0.262, 0.031],
      ],
      0.026,
      7,
    )
  g.oval(bone, 0, 1.876, 0.226, 0.139, 0.058, 0.094, 16, 6)
  for (let i = -5; i <= 5; i++)
    g.oval(gold, 0.023 * i, 1.889, 0.303 - 0.0016 * i * i, 0.012, 0.038, 0.014, 6, 5)
  g.bone = 'hand1'
  // A massive brass thurible serves as the mace head.
  const x = 0.346,
    z = 0.098
  g.shell(
    iron,
    x,
    z,
    [
      [0.479, 0.025],
      [0.578, 0.043],
      [0.86, 0.024],
      [1.514, 0.028],
      [1.694, 0.069],
      [1.824, 0.066],
    ],
    12,
  )
  for (const y of [0.48, 0.745, 1.141, 1.415, 1.6]) g.oval(gold, x, y, z, 0.051, 0.041, 0.051, 10, 6)
  g.oval(ember, x, 1.861, z, 0.12, 0.204, 0.12, 18, 11)
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10
    g.cord(
      i % 2 ? gold : bronze,
      trace(14, (t) => [
        x + 0.135 * sin(a) * sin(PI * t),
        1.649 + 0.434 * t,
        z + 0.135 * cos(a) * sin(PI * t),
      ]),
      0.024,
    )
  }
  g.oval(gold, x, 2.083, z, 0.057, 0.086, 0.057, 10, 7)
}

function frost(g) {
  g.bone = 'head'
  // Salt-pitted mask with a single narrow opening and worn mammoth tusks.
  g.shell(
    iron,
    0,
    0,
    [
      [1.767, 0.129, 0.125],
      [1.857, 0.158, 0.185],
      [2.024, 0.193, 0.21],
      [2.169, 0.158, 0.161],
      [2.272, 0.013, 0.02],
    ],
    17,
  )
  g.oval(hollow, 0, 1.989, 0.194, 0.151, 0.041, 0.036, 13, 6)
  for (const s of sides) {
    g.oval(star, s * 0.073, 1.986, 0.224, 0.051, 0.009, 0.009, 7, 4, s * 0.243)
    g.cord(silver, [
      [0, 2.095, 0.187, 0.041],
      [s * 0.123, 2.057, 0.172, 0.037],
      [s * 0.19, 2.036, 0.068, 0.025],
    ])
    g.cord(
      bone,
      [
        [0.153 * s, 2.045, 0.016, 0.068],
        [0.271 * s, 2.086, -0.013, 0.071],
        [0.377 * s, 2.211, -0.074, 0.042],
        [0.371 * s, 2.337, 0.045, 0.023],
        [0.291 * s, 2.397, 0.092, 0.002],
      ],
      0.045,
      9,
    )
    for (let i = 0; i < 8; i++) {
      const x = s * (0.012 + 0.016 * i),
        z = 0.214 - 0.001 * i * i
      g.cord(
        i % 3 ? iron : silver,
        [
          [x, 1.956, z, 0.018],
          [x, 1.876, z + 0.013, 0.014],
          [x, 1.779 + 0.007 * i, z + 0.019, 0.004],
        ],
        0.011,
        5,
      )
    }
    g.bone = 'arm' + s
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * PI,
        dy = 0.018 * cos(i * 63.1),
        reach = 0.095 + 0.046 * sin(i * 3.1)
      g.cord(
        i % 3 ? fur : [0x867869, 0.03, -8],
        trace(5, (t) => [
          s * (0.239 + (0.183 + 0.114 * t + 0.026 * cos(i * 27)) * sin(a)),
          1.717 + dy + 0.08 * sin(PI * t) - reach * t,
          0.224 * cos(a) * (1 + 0.17 * t) + 0.041 * sin(i * 7),
          0.002 + 0.032 * (1 - t),
          0.44 + 0.56 * sin(t * PI),
        ]),
        0.014,
        5,
      )
    }
    g.bone = 'head'
  }
  g.cord(silver, [
    [0, 1.907, 0.251, 0.014],
    [0, 2.098, 0.213, 0.03],
    [0, 2.221, 0.141, 0.029],
    [0, 2.312, -0.033, 0.001],
  ])
  g.bone = 'spine'
  // Overlapping linked scales protect the lower stomach.
  for (let i = 0; i < 5; i++) {
    const y = 1.23 + 0.055 * i
    g.cord(
      i % 2 ? iron : silver,
      trace(18, (t) => {
        const a = (t - 0.5) * 2.46
        return [0.27 * sin(a), y + 0.083 * (1 - cos(a)), (0.236 + (0.036 * i) / 5) * cos(a), 0.018]
      }),
      0.019,
      5,
    )
  }
  g.bone = 'hand-1'
  const x = -0.396,
    y = 0.979,
    z = 0.176
  g.oval(iron, x, y, z, 0.335, 0.337, 0.048, 26, 8)
  for (const r of [0.151, 0.291, 0.322]) ring(g, r > 0.299 ? silver : bronze, x, y, z + 0.028, r, 0.017)
  for (let i = 0; i < 20; i++)
    g.oval(
      i % 4 ? gold : star,
      x + 0.262 * sin((i * tau) / 20),
      y + 0.262 * cos((i * tau) / 20),
      z + 0.04,
      0.013,
      0.013,
      0.015,
      7,
      4,
    )
  compass(g, x, y, z + 0.067, 0.175)
  g.bone = 'hand1'
  g.cord(
    [0x4c3729, 0.03, -1],
    [
      [0.346, 0.733, 0.082],
      [0.346, 2.062, 0.082],
    ],
    0.029,
    9,
  )
  for (const y of [0.762, 0.876, 1.174, 1.561, 1.672, 1.759])
    g.oval(silver, 0.346, y, 0.082, 0.043, 0.029, 0.043, 9, 4)
  for (const s of sides) {
    const blade = (u, v) => [
      0.346 + s * (0.019 + 0.234 * v + 0.037 * sin(PI * u)),
      1.98 + (u - 0.5) * (0.219 + 0.344 * v * v),
      0.082 + 0.052 * (1 - v),
    ]
    g.grid(iron, 9, 8, blade)
    g.grid(silver, 9, 2, (u, v) => blade(u, 0.856 + v * 0.144))
    g.cord(
      star,
      trace(9, (t) => blade(t, 0.842)),
      0.006,
    )
  }
  g.oval(iron, 0.346, 1.998, 0.082, 0.071, 0.202, 0.069, 8, 6)
}

export function northernSuit(g, choir, cloak, torso, limbs) {
  const cloth = choir ? wine : dusk,
    trim = choir ? bronze : silver
  cloak(g, cloth, trim, false, false, false, choir, star, 0)
  torso(g, cloth, trim, iron, star, false, false, true, choir, 0)
  for (const s of sides) limbs(g, s, cloth, trim, iron, star, false, false, true, choir, 0)
  if (choir) cantor(g)
  else frost(g)
}

export function cantorMotion(b) {
  let voice = 0,
    echo = 0
  return (time, dt, p, fall) => {
    voice = damp(voice, p.north?.abbey?.phase === 'chord' ? 1 : 0, 6, dt)
    echo = damp(echo, voice, 8, dt)
    const v = voice * (1 - fall)
    const lane = (p.north?.abbey?.lane ?? 1) - 1
    const aim = lane * cos(p.yaw ?? 0)
    b.head.rotation.x -= 0.33 * v
    b.head.rotation.y += 0.36 * aim * v
    b.spine.rotation.y += 0.13 * aim * v
    b.spine.rotation.x -= 0.12 * v
    b.jaw.rotation.x = (0.074 + 0.026 * sin(time * 4.8) + v * (0.59 + 0.049 * sin(time * 32))) * (1 - fall)
    for (const s of sides) {
      const f = echo * (1 - fall)
      b['fin' + s].rotation.set(
        0.019 * sin(2 * time + s) - 0.115 * v,
        -s * 0.145 * f,
        -s * (0.082 + 0.41 * f + 0.031 * sin(4 * time + s)),
      )
      b['arm' + s].rotation.z += s * (0.87 + 0.28 * s * aim) * v
      b['elbow' + s].rotation.x -= 0.43 * f
      b['hand' + s].rotation.z += s * 0.21 * (v - f)
    }
  }
}
