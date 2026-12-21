// Bind-space facial anatomy. Positive Z faces the viewer. Small parts stay
// in the same skinned surface as the cowl, including the emissive irises.
const { abs, sin, cos, exp, PI } = Math
const dark = [0x100c10]
const bone = [0xb7a58d, 0.036, -4]
const glint = [0xffffed, 0, 1.2]
const umber = [0x4d3025]

export function face(g, skin, brow, iris, veiled) {
  g.bone = 'head'
  const z = veiled ? 0.039 : 0
  // Continuous jaw, cheeks, glabella and forehead, with an inset under
  // each orbital ridge. Use a darker vertex tint high inside the hood.
  g.shell(
    skin,
    0,
    z,
    [
      [1.804, 0.034, 0.043, 0, 0.077, 0.48],
      [1.82, 0.072, 0.084, 0, 0.064, 0.77],
      [1.87, 0.109, 0.106, 0, 0.046, 0.76],
      [1.906, 0.118, 0.12, 0, 0.043, 0.86],
      [1.945, 0.132, 0.131, 0, 0.036, 0.86],
      [1.968, 0.137, 0.134, 0, 0.032, 0.96],
      [1.984, 0.135, 0.126, 0, 0.032, 0.48],
      [2.002, 0.134, 0.131, 0, 0.036, 0.63],
      [2.019, 0.135, 0.139, 0, 0.038, 0.97],
      [2.055, 0.129, 0.146, 0, 0.021, veiled ? 0.39 : 0.92],
      [2.108, 0.103, 0.12, 0, 0.014, veiled ? 0.08 : 0.8],
      [2.135, 0.001, 0.001],
    ],
    28,
    (p, a, v, row) => {
      const t = abs(sin(a))
      if (cos(a) > 0) {
        const cheek = exp(-((t - 0.57) ** 2) * 28)
        p[2] += cheek * (row === 4 || row === 5 ? 0.015 : row === 7 ? -0.009 : 0.002)
        if (row === 8) p[1] += t * 0.019
        p[3] *= 1 - t * t * (veiled ? 0.72 : 0.27)
      }
      return p
    },
  )
  g.shell(
    skin,
    0,
    z,
    [
      [1.923, 0.014, 0.015, 0, 0.172, 0.39],
      [1.939, 0.023, 0.027, 0, 0.179],
      [1.953, 0.018, 0.027, 0, 0.175, 0.86],
      [1.998, 0.012, 0.023, 0, 0.157, 0.78],
      [2.022, 0.022, 0.016, 0, 0.162],
    ],
    10,
  )
  for (const s of [-1, 1]) {
    const x = s * 0.054
    g.oval(skin, s * 0.021, 1.938, z + 0.178, 0.012, 0.012, 0.014, 7, 4)
    g.oval(umber, s * 0.016, 1.932, z + 0.192, 0.007, 0.003, 0.003, 6, 3)
    // Taper both lids into the corner beside the bridge of the nose.
    const eye = (t, v) => {
      const w = sin(t * PI)
      return [
        s * (0.023 + 0.063 * t),
        1.983 + t * 0.007 + w * (v - 0.5) * 0.021,
        z + 0.166 - 0.013 * t + 0.011 * w,
        0.48 + w * 0.37,
      ]
    }
    g.bone = 'lids'
    g.grid([0xc3b59f], 10, 3, eye)
    g.bone = 'pupils'
    g.oval(dark, x, 1.986, z + 0.171, 0.013, 0.011, 0.005, 9, 5)
    g.oval(iris || [0x5f805f], x, 1.986, z + 0.174, 0.01, 0.009, 0.004, 9, 5)
    g.bone = 'pupils'
    g.oval(dark, x, 1.986, z + 0.178, 0.004, 0.006, 0.003, 7, 4)
    g.oval(glint, x - 0.004, 1.991, z + 0.18, 0.0026, 0.0023, 0.0017, 5, 3)
    g.bone = 'lids'
    for (const upper of [0, 1]) {
      const lid = Array.from({ length: 9 }, (_, i) => {
        const [x, y, d] = eye(i / 8, upper)
        return [x, y, d + 0.004, 0.002 + 0.002 * sin((i * PI) / 8)]
      })
      g.cord(upper ? dark : skin, lid, 0.003, 4)
    }
    g.bone = 'brow'
    g.cord(
      brow,
      [
        [s * 0.014, 2.005, z + 0.178, 0.005],
        [s * 0.032, 2.011, z + 0.18, 0.012],
        [s * 0.062, 2.02, z + 0.166, 0.01],
        [s * 0.086, 2.023, z + 0.151, 0.007],
        [s * 0.107, 2.014, z + 0.123, 0.001],
      ],
      0.01,
      6,
    )
    g.bone = 'head'
    if (!veiled) {
      g.oval(skin, s * 0.138, 1.965, 0.01, 0.02, 0.046, 0.026, 7, 5, -0.17 * s)
      g.cord(
        [0x762f32],
        [
          [0, 1.892, 0.163, 0.006],
          [s * 0.011, 1.894, 0.163, 0.008],
          [s * 0.029, 1.891, 0.158, 0.005],
          [s * 0.042, 1.889, 0.149, 0.001],
        ],
      )
      g.oval([0x97433d], s * 0.009, 1.885, 0.159, 0.02, 0.006, 0.008, 7, 4)
    }
  }
}

export function skull(g, wraith, gem) {
  const ash = wraith ? [0xa28769, 0.06, -4] : bone
  const ivory = [0xe2cca1, 0.035, -4]
  const sinew = [0x52251e, 0.04, -1]
  g.bone = 'head'
  // Sculpt orbit, glabella, nasal cavity and maxilla from one continuous
  // surface. Concentrate angular samples on the exposed front of the head.
  const rings = [
    [1.874, 0.069, 0.086, 0.049, 0.4],
    [1.883, 0.078, 0.099, 0.042, 0.82],
    [1.891, 0.081, 0.099, 0.039, 1],
    [1.903, 0.083, 0.101, 0.034, 0.92],
    [1.914, 0.091, 0.102, 0.033, 0.82],
    [1.922, 0.099, 0.101, 0.029, 0.71],
    [1.934, 0.115, 0.111, 0.022, 0.79],
    [1.943, 0.129, 0.114, 0.019, 0.9],
    [1.95, 0.139, 0.109, 0.019, 0.94],
    [1.96, 0.14, 0.112, 0.018, 0.88],
    [1.97, 0.137, 0.116, 0.017, 0.89],
    [1.982, 0.133, 0.122, 0.014, 0.87],
    [1.991, 0.132, 0.124, 0.013, 0.93],
    [2, 0.132, 0.129, 0.013, 0.96],
    [2.009, 0.135, 0.133, 0.011, 1],
    [2.02, 0.139, 0.134, 0.009, 1.04],
    [2.03, 0.14, 0.138, 0.005, 1.03],
    [2.044, 0.138, 0.138, 0.003, 0.89],
    [2.068, 0.137, 0.135, -0.001, 0.64],
    [2.089, 0.121, 0.126, -0.007, 0.5],
    [2.107, 0.097, 0.116, -0.014, 0.29],
    [2.133, 0.004, 0.002, -0.013, 0.11],
  ]
  g.shell(ash, 0, 0.068, rings, 48, ([, y, , shade], a, v, i) => {
    const angle = a - 0.53 * sin(a)
    const x = rings[i][1] * sin(angle),
      ax = abs(x)
    let z = 0.068 + rings[i][2] * cos(angle) + rings[i][3]
    const front = Math.max(0, cos(angle))
    const orbit = Math.hypot((ax - 0.062) / 0.047, (y - 1.981 - 0.32 * (ax - 0.059)) / 0.036)
    const hollow = Math.exp(-1.6 * orbit ** 4)
    const rim = Math.exp(-24 * (orbit - 1.13) ** 2)
    const brow = Math.exp(-((y - 1.993 - 0.38 * ax) ** 2 / 0.00019))
    const cheek = Math.exp(-((y - 1.927 - 0.17 * ax) ** 2 / 0.00017 + (ax - 0.095) ** 2 / 0.0014))
    const nose = Math.exp(-(ax ** 2 / 0.00014 + (y - 1.974) ** 2 / 0.0009))
    const cavity = Math.exp(-((ax - 0.009) ** 2 / 0.00018 + (y - 1.929) ** 2 / 0.00026))
    const bony = 0.019 * rim + 0.031 * brow + 0.022 * cheek + 0.026 * nose - 0.041 * hollow - 0.019 * cavity
    const tooth = sin(435 * x + y * 4) * Math.max(0, 1 - (y - 1.874) / 0.038)
    z += front * (bony + 0.0027 * tooth + 0.003 * sin(y * 134 + x * 92))
    return [
      x,
      y,
      z,
      shade *
        (1 +
          front *
            (0.18 * rim - 0.83 * hollow - 0.49 * cavity + 0.19 * tooth + 0.071 * sin(320 * y + x * 120))),
    ]
  })
  if (!wraith) eyepatch(g)
  // Narrow, split skull fractures widen in the thicker brow.
  g.cord(
    umber,
    [
      [0.019, 2.095, 0.187, 0.001],
      [0.031, 2.07, 0.2, 0.003],
      [0.014, 2.053, 0.212, 0.002],
      [0.034, 2.029, 0.214, 0.003],
      [0.029, 2.01, 0.246, 0.0005],
    ],
    0.003,
    4,
  )
  g.oval(dark, 0, 1.858, 0.122, 0.071, 0.056, 0.055, 12, 6)
  g.bone = 'jaw'
  g.oval(ash, 0, 1.809, 0.158, 0.057, 0.024, 0.044, 12, 5)
  for (const s of [-1, 1]) {
    g.bone = 'head'
    // Inside the orbital cavity, a sliver of light behind a dark lid.
    if (wraith || s > 0) {
      g.oval(dark, s * 0.06, 1.98, 0.166, 0.046, 0.032, 0.018, 14, 7, s * 0.29)
      g.oval([gem[0], 0.02, 0.63], s * 0.06, 1.98, 0.183, 0.018, 0.009, 0.007, 12, 5, s * 0.33)
      g.oval(gem, s * 0.059, 1.981, 0.189, 0.007, 0.009, 0.003, 8, 4, s * 0.16)
      g.oval(glint, s * 0.058, 1.985, 0.193, 0.0025, 0.004, 0.0015, 6, 3)
    }
    g.oval(dark, s * 0.011, 1.93, 0.185, 0.011, 0.024, 0.012, 8, 5, -s * 0.29)
    // Sweep each cheek back towards the temporal bone.
    g.cord(
      ash,
      [
        [s * 0.063, 1.925, 0.182, 0.014, 0.68],
        [s * 0.101, 1.943, 0.167, 0.018, 0.84],
        [s * 0.128, 1.951, 0.132, 0.014, 0.81],
        [s * 0.144, 1.941, 0.091, 0.01, 0.58],
        [s * 0.132, 1.941, 0.061, 0.007, 0.32],
      ],
      0.011,
      8,
    )
    // Tension the remains of the cheek as the mandible drops.
    for (let i = 0; i < 5; i++) {
      const dx = 0.007 * i
      g.cord(
        i === 3 ? umber : sinew,
        [
          [s * (0.074 + dx), 1.928, 0.157 - 0.006 * i, 0.009, 0.64],
          [s * (0.068 + dx), 1.866, 0.148 - 0.005 * i, 0.003, 0.68, ['head', 'jaw', 0.44]],
          [s * (0.055 + dx), 1.824, 0.167 - 0.007 * i, 0.008, 0.39, 'jaw'],
        ],
        0.006,
        5,
      )
    }
    g.bone = 'jaw'
    g.cord(
      ash,
      [
        [s * 0.104, 1.928, 0.079, 0.014, 0.37],
        [s * 0.099, 1.872, 0.102, 0.017, 0.6],
        [s * 0.094, 1.835, 0.105, 0.023, 0.82],
        [s * 0.067, 1.821, 0.156, 0.016, 0.67],
        [s * 0.047, 1.819, 0.179, 0.017, 0.91],
        [0, 1.812, 0.184, 0.023],
      ],
      0.012,
      8,
    )
    if (!wraith) continue
    for (let i = 0; i < 6; i++) {
      const x = s * (0.008 + i * 0.014)
      const z = 0.209 - x * x * 5
      const length = (wraith ? 0.05 : 0.036) + s * 0.005
      const fang = i === 3
      const wear = (i === 2 && s > 0 ? 0.008 : 0) + 0.005 * sin(i * 3.75 + s)
      g.bone = 'head'
      if (i !== 5 || s > 0)
        g.cord(
          ivory,
          [
            [x, 1.899, z - 0.011, 0.006, 0.32],
            [x, 1.886, z, 0.009, 0.57],
            [x, 1.879, z + 0.003, 0.009, 0.88],
            [x, 1.865 + wear, z + 0.004, fang ? 0.007 : 0.006, 0.93],
            [
              x - 0.003 * s,
              1.862 - (fang ? length : 0) + wear,
              z + (fang ? 0.012 : 0.002),
              fang ? 0.001 : 0.005,
            ],
          ],
          0.01,
          6,
        )
      g.bone = 'jaw'
      if (!fang)
        g.cord(
          ash,
          [
            [x * 0.9, 1.822, z - 0.012, 0.009, 0.48],
            [x * 0.9, 1.837, z - 0.009, 0.008, 0.81],
            [x * 0.88, 1.851 + wear, z - 0.005, 0.006, 0.94],
            [x * 0.86, 1.859 + wear, z - 0.004, i === 4 ? 0.002 : 0.005],
          ],
          0.008,
          6,
        )
    }
  }
}

// The hunter lost the eye opposite his draw hand. A hammered patch is held
// by diagonal rawhide ties, and the exposed cheek carries a broken rivet.
function eyepatch(g) {
  const rawhide = [0x4c281d, 0.035, -1],
    brass = [0xa4724b, 0.48]
  g.cord(
    rawhide,
    [
      [-0.128, 2.073, 0.161],
      [-0.074, 2.018, 0.233],
      [0.024, 1.951, 0.226],
      [0.124, 1.918, 0.15],
    ],
    0.013,
  )
  g.oval(rawhide, -0.064, 1.984, 0.223, 0.061, 0.057, 0.024, 12, 6, -0.33)
  g.oval([0x473b35, 0.48], -0.064, 1.984, 0.236, 0.052, 0.044, 0.017, 9, 5, -0.33)
  for (let j = 0; j < 5; j++) {
    const a = j * PI * 0.4
    g.oval(brass, -0.064 + 0.044 * sin(a), 1.984 + 0.035 * cos(a), 0.248, 0.006, 0.006, 0.005, 5, 3)
  }
  g.oval(brass, 0.095, 1.934, 0.19, 0.007, 0.008, 0.01, 6, 3)
}

export function specter(g, gem) {
  const ash = [0xaa947a, 0.055, -4],
    char = [0x392c28, 0.055, -4]
  g.bone = 'spine'
  // An open cage of ribs casts shadows on the torn robe beneath.
  g.cord(
    ash,
    [
      [0, 1.648, 0.207, 0.012],
      [0, 1.593, 0.258, 0.047],
      [0, 1.432, 0.234, 0.024],
      [0, 1.313, 0.192, 0.005],
    ],
    0.024,
    7,
  )
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const y = 1.583 - i * 0.066,
        w = 0.289 - 0.011 * i,
        z = 0.249 - 0.011 * i
      g.cord(
        ash,
        [
          [s * w, y + 0.06, -0.035, 0.007, 0.26],
          [s * w, y + 0.067, 0.09, 0.024, 0.52],
          [s * w * 0.86, y + 0.058, 0.165, 0.029, 0.93],
          [s * w * 0.6, y + 0.031, z - 0.004, 0.022, 1.14],
          [s * w * 0.32, y - 0.008, z + 0.009, 0.019, 0.78],
          [s * (i > 2 ? 0.084 : 0.001), y - (i > 2 ? 0.076 : 0.031), z - 0.008, i > 2 ? 0.003 : 0.01, 0.49],
        ],
        0.021,
        6,
      )
    }
    g.bone = 'arm' + s
    for (let j = 0; j < 3; j++) {
      const z = j * 0.09 - 0.126
      g.cord(
        j === 1 ? char : ash,
        [
          [s * 0.388, 1.66, z, 0.062],
          [s * 0.493, 1.764, z - 0.029, 0.042],
          [s * (0.621 - j * 0.019), 1.812 - j * 0.021, z - 0.109, 0.023],
          [s * 0.682, 1.763, z - 0.217, 0.001],
        ],
        0.04,
        6,
      )
    }
    g.bone = 'elbow' + s
    for (let i of [-1, 1]) {
      g.cord(
        ash,
        [
          [s * 0.384, 1.068, 0.068 + i * 0.06, 0.006],
          [s * 0.411, 1.192, 0.048 + i * 0.071, 0.026],
          [s * 0.432, 1.286, 0.021 + i * 0.048, 0.033],
          [s * 0.494, 1.391, 0.008 + i * 0.044, 0.009],
          [s * 0.534, 1.4, -0.038 + i * 0.044, 0.001],
        ],
        0.025,
        6,
      )
    }
    g.bone = 'digits' + s
    for (let i = 0; i < 4; i++) {
      const z = 0.137 - 0.028 * i,
        spread = (1.5 - i) * 0.049,
        y = 0.627 + i * 0.026
      g.oval(ash, s * 0.405, (0.956 + y) * 0.5, z + spread, 0.025, 0.026, 0.025, 7, 4)
      g.cord(
        char,
        [
          [s * 0.361, 0.25 * 0.92 + 0.75 * y, z + 1.3 * spread, 0.016],
          [s * 0.305, y + 0.016, z + 1.22 * spread, 0.013],
          [s * 0.261, y - 0.005, z + 1.2 * spread, 0.004],
          [s * 0.237, y + 0.009, z + 1.13 * spread, 0.0004],
        ],
        0.013,
        5,
      )
    }
    g.bone = 'spine'
    // Thin tattered pennants follow the cloak, then tear away at the ends.
    for (let i = 0; i < 3; i++) {
      g.grid(i === 1 ? [0x493641] : [0x291e34], 4, 15, (u, v) => {
        const x = 0.254 + 0.13 * i + 0.159 * sin(v * PI * 0.77) + 0.035 * sin(v * PI * 4 + u)
        const y = 1.65 - (1.26 - 0.14 * i) * v
        return [
          s * (x + 0.094 * (u - 0.5) * (1 - v ** 3)),
          y - 0.067 * v * sin(u * 8.6),
          -0.097 - 0.54 * v + 0.074 * sin(PI * 3 * v + i),
          0.29 + 0.76 * u,
          v < 0.45 ? ['spine', 'mantle', v / 0.45] : ['mantle', 'tail' + s, (v - 0.45) / 0.55],
        ]
      })
    }
  }
  g.oval(gem, 0, 1.588, 0.298, 0.019, 0.053, 0.028, 6, 3)
}

export function helmDetail(g, trim, gem, boss, hunt) {
  g.bone = 'head'
  const steel = [0x616567, 0.53],
    iron = [0x2d292d, 0.49]
  for (const s of [-1, 1]) {
    // Etched cheek guards and fluted brow with countersunk rivets.
    g.cord(
      trim,
      [
        [s * 0.008, 1.881, 0.242, 0.007],
        [s * 0.078, 1.907, 0.217, 0.015],
        [s * 0.165, 1.947, 0.123, 0.021],
        [s * 0.182, 1.983, 0.061, 0.007],
      ],
      0.014,
    )
    for (let j = 0; j < 4; j++) {
      const a = 0.27 + j * 0.286
      g.oval(trim, 0.193 * s * sin(a), 2.055 + 0.018 * j, 0.197 * cos(a), 0.009, 0.009, 0.009, 6, 3)
      g.cord(
        j % 2 ? steel : trim,
        [
          [s * 0.035, 2.033 + 0.025 * j, 0.207 - 0.012 * j, 0.004],
          [s * 0.103, 2.071 + 0.026 * j, 0.167 - 0.011 * j, 0.008],
          [s * 0.169, 2.129 + 0.015 * j, 0.084 - 0.009 * j, 0.002],
        ],
        0.006,
        5,
      )
    }
    g.oval(steel, s * 0.207, 1.966, 0.044, 0.03, 0.067, 0.067, 9, 5)
    g.oval(trim, s * 0.234, 1.966, 0.044, 0.009, 0.027, 0.027, 7, 4)
    if (boss && hunt == null) {
      for (let j = 0; j < 5; j++) {
        const a = j * 0.219
        const x = 0.329 + 0.065 * sin(a * 2.7),
          y = 2.216 + 0.34 * a,
          z = -0.043 - 0.15 * a
        g.cord(
          j === 1 ? trim : iron,
          [
            [s * x, y, z],
            [s * (x + 0.01 * cos(2.7 * a)), y + 0.015, z - 0.006],
          ],
          0.097 - 0.072 * a,
          8,
        )
      }
    }
  }
  if (!boss) {
    // A narrow horsehair crest gathered by a bronze socket.
    g.oval(trim, 0, 2.253, 0, 0.048, 0.066, 0.059, 10, 5)
    for (let j = -4; j <= 4; j++) {
      const h = 0.025 * cos(j * 2.72)
      g.cord(
        [j % 2 ? 0x712524 : 0x932b29, 0.044, -3],
        [
          [j * 0.003, 2.266, 0, 0.012],
          [j * 0.006, 2.361 + h, -0.021, 0.025],
          [j * 0.009, 2.45 + h, -0.127, 0.032],
          [j * 0.011, 2.407 + h, -0.24, 0.028],
          [j * 0.009, 2.306 + h, -0.297, 0.018],
          [j * 0.008, 2.168 + h * 3, -0.294, 0.001],
        ],
        0.02,
        5,
      )
    }
    g.oval(gem, 0, 2.26, 0.056, 0.017, 0.023, 0.01, 6, 3)
  }
}
