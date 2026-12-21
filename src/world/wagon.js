// Lacquered itinerant shop. Hoops, harness, wheels and horse share one
// skeleton and one draw call. Local +Z points from the wagon to the bit.
import * as T from 'three'
import { riggedMesh } from '../render/actors/actors.js'
const { sin, cos, PI } = Math
const TAU = 2 * PI
const oak = [0x72442b, 0.035, -1],
  pine = [0xa57240, 0.035, -1],
  ebony = [0x241d21, 0.036, -1]
const bronze = [0xb17a39, 0.53],
  gilt = [0xe9ba69, 0.52],
  iron = [0x3e4148, 0.47]
const silk = [0x824132],
  velvet = [0x204355],
  rope = [0xc0a782, 0.03, -1]
const light = [0xffb53b, 0.084, 2.1],
  ruby = [0xff6832, 0.07, 1.3]
const coat = [0x743c26, 0.035, -1],
  mane = [0x291e1a, 0.035, -3],
  cream = [0xd9c7aa, 0.035, -3]
const sides = [-1, 1]
const curve = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))
const axles = [
  [-2.15, 0.563],
  [-0.591, 0.451],
]

// Chamfered ends and darker bottoms give each plank a distinct edge.
function plank(g, mat, x, y, z, w, h, d) {
  const corners = [
    [-1, -1],
    [-0.95, -1],
    [0.95, -1],
    [1, -0.96],
    [1, 0.96],
    [0.95, 1],
    [-0.95, 1],
    [-1, 0.96],
  ]
  g.grid(
    mat,
    8,
    5,
    (u, v, i, j) => {
      const [a, b] = corners[i]
      const f = [0, 0.974, 1, 1, 0.974, 0][j]
      return [
        x + a * w * 0.5 * f,
        y + h * [-0.5, -0.5, -0.39, 0.39, 0.5, 0.5][j],
        z + b * d * 0.5 * f,
        [0.24, 0.39, 0.6, 0.93, 1.2, 0.95][j] * (0.96 + 0.09 * cos(i * 13.9 + x + z)),
      ]
    },
    true,
  )
}

function wheel(g, z, r, i) {
  g.bone = 'axle' + i
  g.cord(
    iron,
    [
      [-1.064, r, z],
      [1.064, r, z],
    ],
    0.086,
    10,
  )
  for (const s of sides) {
    const spoke = (a, d, x = 0.941) => [s * x, r + d * cos(a), z + d * sin(a)]
    g.cord(oak, [spoke(0, 0, 0.812), spoke(0, 0, 1.067)], 0.123, 14)
    g.cord(bronze, [spoke(0, 0, 1.043), spoke(0, 0, 1.083)], 0.131, 14)
    g.oval(iron, s * 1.082, r, z, 0.049, 0.09, 0.09, 8, 5)
    for (let n = 0; n < 12; n++) {
      const a = (n * TAU) / 12
      g.cord(
        n % 2 ? oak : pine,
        [
          [...spoke(a, 0.08), 0.035],
          [...spoke(a, 0.171), 0.041],
          [...spoke(a, r - 0.04), 0.026],
        ],
        0.03,
        5,
      )
      g.oval(bronze, ...spoke(a, r - 0.054, 1.014), 0.018, 0.021, 0.021, 5, 3)
    }
    const rim = [
      [-0.064, -0.096],
      [0.061, -0.096],
      [0.074, -0.07],
      [0.074, -0.02],
      [0.061, -0.008],
      [-0.061, -0.008],
      [-0.074, -0.02],
      [-0.074, -0.07],
      [-0.064, -0.096],
    ]
    g.grid(
      oak,
      40,
      8,
      (u, v, j, k) => [
        ...spoke(TAU * u, r + rim[k][1], 0.94 + rim[k][0]),
        0.7 + 0.25 * cos(j * 0.961) + v * 0.18,
      ],
      true,
    )
    g.grid(iron, 40, 1, (u, v) => spoke(TAU * u, r, 0.853 + v * 0.174), true)
    for (const x of [0.855, 1.025]) g.grid(iron, 40, 1, (u, v) => spoke(TAU * u, r - 0.037 * v, x), true)
    g.grid(bronze, 40, 1, (u, v) => spoke(TAU * u, r - 0.088 + 0.009 * v, 1.016), true)
  }
}

function tent(g) {
  // Five curved ribs carry a striped canvas hood with a scalloped valance.
  function hood(u, v, d = 0) {
    const a = PI * (u - 0.5),
      sag = sin(v * 4 * PI) ** 2
    const wrinkle = 0.01 * sin(32 * a + 2 * v) + 0.009 * cos(16 * a - 3 * v)
    const r = 0.858 - 0.044 * sag + wrinkle + d
    return [
      sin(a) * r,
      1.995 + cos(a) * (r * 0.79) - 0.01 * sag,
      -2.717 + 1.958 * v,
      0.83 + 0.14 * cos(a) + wrinkle * 6,
    ]
  }
  for (let i = 0; i < 8; i++) {
    const uv = (u, v) => hood((u + i) / 8, v)
    g.grid(i % 2 ? velvet : [0x285363], 7, 20, uv)
    g.grid(bronze, 1, 20, (u, v) => hood((u * 0.071 + i) / 8, v, 0.005))
  }
  for (let i = 0; i <= 4; i++)
    g.cord(
      oak,
      curve(20, (t) => hood(t, i / 4, 0.01).slice(0, 3)),
      0.028,
      6,
    )
  for (const s of sides) {
    const scallop = (u, v) => [
      s * (0.853 + 0.031 * sin(PI * v) + 0.012 * cos(TAU * 8 * u)),
      2.035 - v * (0.184 + 0.066 * cos(TAU * u * 8)),
      -2.716 + u * 1.951,
      0.86 + 0.13 * cos(TAU * u * 8),
    ]
    g.grid(silk, 64, 5, scallop)
    g.grid(gilt, 64, 1, (u, v) => scallop(u, 0.88 + 0.073 * v))
    for (let j = 0; j < 9; j++) {
      const z = -2.716 + j * 0.244
      g.oval(gilt, s * 0.877, 1.906, z, 0.021, 0.046, 0.023, 5, 3)
      if (j % 2 === 0)
        g.cord(
          rope,
          [
            [s * 0.786, 1.089, z],
            [s * 0.852, 1.993, z],
          ],
          0.031,
          6,
        )
    }
    for (let j = 0; j < 3; j++)
      plank(g, j % 2 ? pine : oak, s * 0.76, 1.06 + j * 0.128, -1.757, 0.087, 0.123, 1.917)
    for (const z of [-2.661, -0.803]) {
      plank(g, oak, s * 0.753, 1.413, z, 0.114, 1.186, 0.142)
      for (const y of [1.046, 1.304, 1.769, 1.929]) plank(g, bronze, s * 0.753, y, z, 0.139, 0.068, 0.168)
    }
  }
  // An open side shelf of flasks opposite a faded merchant's banner.
  plank(g, velvet, -0.744, 1.584, -1.743, 0.034, 0.986, 1.768)
  for (let j = 0; j < 2; j++) {
    const y = 1.387 + j * 0.252
    plank(g, pine, 0.652, y, -1.766, 0.316, 0.044, 1.726)
    for (let k = 0; k < 8; k++) {
      const z = -2.431 + k * 0.192
      const color = [
        [0x299e91, 0.1, 0.4],
        [0xbd4536, 0.19, 0.26],
        [0x8c73eb, 0.09, 0.48],
        [0xedad42, 0.12, 0.37],
      ][(k + 3 * j) % 4]
      g.shell(
        color,
        0.687,
        z,
        [
          [y + 0.02, 0.057],
          [y + 0.073, 0.065],
          [y + 0.123, 0.052],
          [y + 0.149, 0.026],
          [y + 0.196, 0.024],
        ],
        7,
      )
      g.shell(
        pine,
        0.687,
        z,
        [
          [y + 0.173, 0.033],
          [y + 0.212, 0.028],
        ],
        7,
      )
    }
    plank(g, oak, 0.789, y + 0.057, -1.755, 0.036, 0.055, 1.709)
  }
  plank(g, velvet, 0.586, 1.595, -1.741, 0.024, 0.72, 1.668)
  // A gilded balance on the closed side of the merchant's hatch.
  const needle = (y, z) => [-0.796, y, z]
  const center = -1.735
  g.cord(gilt, [needle(1.34, center), needle(1.885, center)], 0.018)
  g.cord(gilt, [needle(1.75, center - 0.458), needle(1.75, center + 0.458)], 0.016)
  g.oval(ruby, -0.805, 1.75, center, 0.036, 0.081, 0.067, 6, 3)
  for (const s of sides) {
    const z = center + s * 0.316
    for (const d of sides) g.cord(rope, [needle(1.75, z), needle(1.524, z + 0.138 * d)], 0.008)
    g.cord(
      gilt,
      curve(10, (t) => needle(1.524 - 0.059 * sin(t * PI), z + 0.138 * cos(t * PI))),
      0.015,
    )
  }
  for (const z of [-2.661, -0.791]) {
    plank(g, oak, 0, 1.939, z, 1.608, 0.132, 0.093)
    g.grid(velvet, 32, 1, (u, v) => [0.79 * sin((u - 0.5) * PI), 1.948 + 0.662 * cos((u - 0.5) * PI) * v, z])
  }
}

function wagon(g) {
  g.bone = 'wagon'
  plank(g, oak, 0, 0.815, -1.378, 1.566, 0.201, 2.688)
  plank(g, pine, 0, 0.955, -1.378, 1.626, 0.111, 2.733)
  for (const s of sides) {
    plank(g, ebony, s * 0.529, 0.669, -1.369, 0.155, 0.187, 2.186)
    plank(g, pine, s * 0.55, 0.957, 0.629, 0.072, 0.077, 2.103)
    for (const z of [-2.673, -1.862, -1.095, -0.112]) {
      plank(g, bronze, s * 0.783, 0.832, z, 0.034, 0.212, 0.12)
      g.oval(iron, s * 0.799, 0.842, z, 0.029, 0.03, 0.03, 6, 3)
    }
  }
  tent(g)
  // Rear rack, bound coffer and rolled blankets.
  for (let i = 0; i < 4; i++) plank(g, i % 2 ? oak : pine, 0, 1.054 + 0.123 * i, -2.659, 1.483, 0.117, 0.086)
  plank(g, ebony, 0, 1.603, -2.342, 1.176, 0.391, 0.629)
  for (const s of sides) {
    plank(g, bronze, s * 0.452, 1.612, -2.342, 0.089, 0.415, 0.657)
    g.cord(
      s === 1 ? velvet : silk,
      [
        [-0.651, 1.93 + (s < 0 ? 0.194 : 0), -2.423],
        [0.651, 1.93 + (s < 0 ? 0.194 : 0), -2.423],
      ],
      0.133,
      10,
    )
    for (const x of [-0.395, 0.395])
      g.cord(
        rope,
        [
          [x, 1.93 + (s < 0 ? 0.194 : 0), -2.423],
          [x + 0.043, 1.93 + (s < 0 ? 0.194 : 0), -2.423],
        ],
        0.141,
        10,
      )
    g.bone = 'lamp' + s
    const x = s * 0.834,
      z = -0.704
    g.cord(
      iron,
      [
        [x, 1.926, z],
        [x, 1.762, z],
      ],
      0.014,
      5,
    )
    g.shell(
      light,
      x,
      z,
      [
        [1.515, 0.071],
        [1.676, 0.094],
        [1.764, 0.065],
      ],
      6,
    )
    g.shell(
      bronze,
      x,
      z,
      [
        [1.439, 0.002],
        [1.505, 0.109],
        [1.527, 0.106],
        [1.534, 0.071],
      ],
      8,
    )
    g.shell(
      iron,
      x,
      z,
      [
        [1.713, 0.123],
        [1.773, 0.05],
        [1.816, 0.002],
      ],
      6,
    )
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2
      g.cord(
        bronze,
        [
          [x + 0.08 * sin(a), 1.51, z + 0.08 * cos(a)],
          [x + 0.102 * sin(a), 1.732, z + 0.102 * cos(a)],
        ],
        0.013,
        5,
      )
    }
    g.bone = 'wagon'
  }
  plank(g, oak, 0, 1.157, -0.491, 1.436, 0.195, 0.487)
  plank(g, silk, 0, 1.283, -0.464, 1.323, 0.11, 0.375)
  axles.forEach(([z, r], i) => wheel(g, z, r, i))
}

function driver(g) {
  g.bone = 'driver'
  g.shell(
    silk,
    0,
    -0.415,
    [
      [1.328, 0.242, 0.197],
      [1.49, 0.211, 0.172],
      [1.7, 0.28, 0.223],
      [1.841, 0.29, 0.164],
      [1.932, 0.131],
    ],
    14,
  )
  g.shell(
    velvet,
    0,
    -0.432,
    [
      [1.426, 0.299, 0.221],
      [1.803, 0.334, 0.223],
      [1.927, 0.157, 0.183],
    ],
    12,
  )
  g.oval(bronze, 0, 1.807, -0.214, 0.051, 0.056, 0.02, 6, 3)
  g.oval([0xb47c5c, 0.034, -2], 0, 2.013, -0.373, 0.149, 0.181, 0.159, 14, 9)
  g.oval([0xaa9b88, 0.032, -3], 0, 1.892, -0.278, 0.142, 0.118, 0.101, 10, 7)
  g.oval([0xab7850, 0.036, -2], 0, 1.997, -0.215, 0.034, 0.046, 0.043)
  for (const s of sides) {
    g.oval(ebony, s * 0.049, 2.038, -0.213, 0.024, 0.011, 0.009, 6, 3)
    g.cord(cream, [
      [s * 0.017, 2.06, -0.213, 0.008],
      [s * 0.078, 2.064, -0.218, 0.014],
      [s * 0.108, 2.049, -0.253, 0.003],
    ])
    g.cord(
      oak,
      [
        [s * 0.123, 1.399, -0.43, 0.107],
        [s * 0.191, 1.317, -0.068, 0.137],
        [s * 0.191, 1.196, 0.006, 0.102],
      ],
      0.086,
      8,
    )
    g.cord(
      ebony,
      [
        [s * 0.191, 1.277, -0.024, 0.106],
        [s * 0.203, 0.94, 0.037, 0.081],
        [s * 0.19, 0.943, 0.154, 0.067],
      ],
      0.09,
      9,
    )
    g.cord(
      silk,
      [
        [s * 0.194, 1.76, -0.412, 0.124],
        [s * 0.321, 1.537, -0.235, 0.117],
        [s * 0.16, 1.626, 0.071, 0.074],
      ],
      0.089,
      9,
    )
    g.oval(ebony, s * 0.146, 1.647, 0.095, 0.074, 0.058, 0.081, 8, 5)
    g.cord(
      ebony,
      [
        [s * 0.146, 1.645, 0.135, 0.014, 1, 'driver'],
        [s * 0.44, 1.229, 1.281, 0.014, 1, 'body'],
        [s * 0.325, 1.391, 2.216, 0.014, 1, 'body'],
        [s * 0.148, 1.443, 2.744, 0.014, 1, 'head'],
      ],
      0.013,
      5,
    )
  }
  g.shell(
    velvet,
    0,
    -0.396,
    [
      [2.057, 0.162],
      [2.074, 0.294],
      [2.099, 0.267],
      [2.122, 0.171],
      [2.239, 0.136],
      [2.247, 0.018],
    ],
    15,
  )
  g.shell(
    gilt,
    0,
    -0.396,
    [
      [2.123, 0.174],
      [2.157, 0.17],
    ],
    15,
  )
}

function horse(g) {
  g.bone = 'body'
  // Croup, barrel, withers and breast. Rings run along the spine.
  const back = [
    [0.625, 1.162, 0.014, 0.078],
    [0.693, 1.187, 0.221, 0.245],
    [0.837, 1.22, 0.321, 0.381],
    [1.03, 1.217, 0.354, 0.416],
    [1.262, 1.197, 0.34, 0.391],
    [1.488, 1.167, 0.375, 0.429],
    [1.706, 1.173, 0.389, 0.464],
    [1.891, 1.214, 0.352, 0.456],
    [2.051, 1.243, 0.251, 0.344],
    [2.159, 1.287, 0.127, 0.211],
    [2.18, 1.32, 0.006, 0.024],
  ]
  g.grid(
    coat,
    22,
    back.length - 1,
    (u, v, j, i) => {
      const [z, y, w, h] = back[i],
        a = TAU * u
      return [w * sin(a), y + cos(a) * h, z, 0.82 + 0.29 * cos(a) + 0.045 * sin(i * 1.529)]
    },
    true,
  )
  g.shell(
    coat,
    0,
    2.02,
    [
      [1.011, 0.168, 0.201, 0, -0.067],
      [1.287, 0.32, 0.334, 0, -0.11],
      [1.566, 0.257, 0.311, 0, -0.064],
      [1.747, 0.209, 0.242, 0, 0.046],
      [1.909, 0.162, 0.188, 0, 0.142],
      [2.043, 0.118, 0.141, 0, 0.229],
      [2.095, 0.02, 0.081, 0, 0.282],
    ],
    18,
  )
  for (let i = 0; i < 24; i++) {
    const t = i / 23,
      z = 2.241 - 0.802 * t,
      y = 2.114 - 0.447 * t + 0.041 * cos(7 * t)
    g.cord(
      mane,
      [
        [0, y - 0.12, z + 0.062, 0.024],
        [0.031, y, z, 0.047],
        [0.1, y - 0.069, z - 0.068, 0.046],
        [0.139 + 0.163 * t, y - 0.38 + 0.047 * sin(i * 3), z - 0.121, 0.002],
      ],
      0.028,
      6,
    )
  }
  g.bone = 'tail'
  for (let j = 0; j < 13; j++) {
    const a = (j * TAU) / 13
    g.cord(
      mane,
      [
        [0.064 * sin(a), 1.488, 0.765, 0.035],
        [0.083 * sin(a), 1.322, 0.59 + 0.041 * cos(a), 0.045],
        [0.099 * sin(a), 0.89, 0.52 + 0.079 * cos(a), 0.052],
        [0.14 * sin(a), 0.377 + 0.13 * cos(3 * a), 0.37 + 0.101 * cos(a), 0.003],
      ],
      0.047,
      6,
    )
  }
  g.bone = 'head'
  g.shell(
    coat,
    0,
    2.44,
    [
      [1.414, 0.071, 0.054, 0, 0.323],
      [1.456, 0.121, 0.121, 0, 0.307],
      [1.591, 0.123, 0.134, 0, 0.23],
      [1.763, 0.165, 0.196, 0, 0.091],
      [1.871, 0.177, 0.204, 0, 0.006],
      [2.009, 0.152, 0.176, 0, -0.044],
      [2.095, 0.116, 0.14, 0, -0.074],
      [2.11, 0.034, 0.056, 0, -0.096],
    ],
    17,
  )
  g.oval(ebony, 0, 1.471, 2.773, 0.135, 0.099, 0.149, 14, 8)
  g.oval([0x181418], 0, 1.441, 2.805, 0.13, 0.012, 0.124)
  g.grid(cream, 6, 12, (u, v) => [
    (u - 0.5) * (0.051 + 0.018 * sin(13 * v)),
    1.543 + v * 0.488,
    2.85 - 0.294 * v + 0.033 * sin(v * PI) - 0.015 * (u - 0.5) ** 2,
  ])
  for (const s of sides) {
    g.oval(coat, s * 0.101, 2.115, 2.319, 0.046, 0.143, 0.062, 9, 6, -0.224 * s)
    g.oval(ebony, s * 0.111, 2.147, 2.358, 0.028, 0.088, 0.024, 8, 5, -0.224 * s)
    g.oval(ebony, s * 0.146, 1.901, 2.528, 0.038, 0.034, 0.044, 8, 5)
    g.oval([0xe5e6da, 0.07, 0.7], s * 0.18, 1.913, 2.546, 0.007, 0.008, 0.007, 5, 3)
    g.oval([0x120f12], s * 0.093, 1.505, 2.878, 0.03, 0.024, 0.026, 8, 4)
    g.cord(
      ebony,
      [
        [s * 0.122, 2.042, 2.276],
        [s * 0.184, 1.851, 2.421],
        [s * 0.184, 1.704, 2.54],
        [s * 0.129, 1.5, 2.737],
      ],
      0.021,
      6,
    )
    g.cord(
      gilt,
      curve(14, (t) => [s * 0.154, 1.486 + 0.056 * sin(TAU * t), 2.723 + 0.056 * cos(TAU * t)]),
      0.009,
      5,
    )
    g.oval(bronze, s * 0.172, 1.816, 2.464, 0.038, 0.053, 0.048, 8, 4)
    g.bone = 'body'
    g.cord(
      ebony,
      [
        [s * 0.09, 1.687, 1.686, 0.08],
        [s * 0.31, 1.519, 1.827, 0.093],
        [s * 0.38, 1.258, 1.972, 0.086],
        [s * 0.29, 1.044, 2.132, 0.084],
        [0, 0.991, 2.132, 0.049],
      ],
      0.084,
      8,
    )
    g.oval(bronze, s * 0.432, 1.286, 1.951, 0.064, 0.109, 0.075, 9, 6)
    g.cord(
      oak,
      [
        [s * 0.546, 0.956, 1.698],
        [s * 0.435, 1.301, 1.947],
      ],
      0.053,
      7,
    )
    g.cord(
      ebony,
      [
        [s * 0.533, 0.978, 0.053],
        [s * 0.385, 1.284, 1.931],
      ],
      0.034,
    )
    for (const f of sides) {
      const x = s * 0.229,
        z = f < 0 ? 0.951 : 1.885
      const id = s + ':' + f
      g.bone = 'thigh' + id
      g.oval(coat, x, 1.043, z, 0.137, 0.333, 0.217, 11, 7)
      g.shell(
        coat,
        x,
        z,
        [
          [0.565, 0.063, 0.078, 0, 0.052 * f],
          [0.739, 0.091, 0.111, 0, 0.06 * f],
          [0.895, 0.125, 0.146],
          [1.158, 0.142, 0.182],
          [1.281, 0.076, 0.106],
        ],
        10,
      )
      g.bone = 'shin' + id
      g.oval(coat, x, 0.599, z + 0.052 * f, 0.078, 0.099, 0.088)
      g.shell(
        ebony,
        x,
        z,
        [
          [0.165, 0.052, 0.061],
          [0.34, 0.046, 0.05],
          [0.522, 0.061, 0.063, 0, 0.035 * f],
          [0.621, 0.063, 0.069, 0, 0.052 * f],
        ],
        9,
      )
      g.shell(
        cream,
        x,
        z,
        [
          [0.093, 0.071, 0.077],
          [0.149, 0.066, 0.071],
          [0.233, 0.051, 0.063],
        ],
        9,
      )
      g.bone = 'foot' + id
      g.shell(
        ebony,
        x,
        z,
        [
          [0, 0.087, 0.107, 0, 0.026],
          [0.041, 0.09, 0.11, 0, 0.022],
          [0.112, 0.067, 0.088, 0, 0.011],
        ],
        10,
      )
    }
    g.bone = 'head'
  }
  for (const h of [1.573, 1.973]) {
    const z = h > 1.8 ? 2.395 : 2.678
    g.shell(
      ebony,
      0,
      z,
      [
        [h, 0.147, 0.178],
        [h + 0.047, 0.153, 0.176],
      ],
      14,
    )
    g.oval(bronze, 0, h + 0.029, z + 0.172, 0.043, 0.046, 0.016, 8, 4)
  }
}

export function createWagon(scene) {
  let model, b
  function build() {
    b = {}
    const joint = (name, parent, y, z, x = 0) => {
      const bone = (b[name] = new T.Bone())
      bone.name = name
      bone.position.set(x, y, z)
      bone.userData.rest = bone.position.clone()
      if (parent) {
        bone.position.sub(b[parent].userData.rest)
        b[parent].add(bone)
      }
    }
    joint('wagon', null, 0, 0)
    joint('driver', 'wagon', 1.33, -0.46)
    joint('body', null, 1.2, 1.3)
    joint('head', 'body', 1.919, 2.231)
    joint('tail', 'body', 1.41, 0.7)
    axles.forEach(([z, r], i) => joint('axle' + i, null, r, z))
    for (const s of sides) {
      joint('lamp' + s, 'wagon', 1.926, -0.704, s * 0.834)
      for (const f of sides) {
        const id = s + ':' + f,
          z = f < 0 ? 0.951 : 1.885
        joint('thigh' + id, 'body', 1.1, z, s * 0.229)
        joint('shin' + id, 'thigh' + id, 0.6, z + 0.052 * f, s * 0.229)
        joint('foot' + id, 'shin' + id, 0.11, z, s * 0.229)
      }
    }
    model = riggedMesh(b, (g) => {
      wagon(g)
      driver(g)
      horse(g)
    })
    model.name = 'Caravan'
    model.boundingSphere = new T.Sphere(new T.Vector3(0, 1.32, 0), 3.64)
    scene.add(model)
  }
  let last,
    travel = 0
  return (x, y, z, angle, t, speed, visible) => {
    if (!visible) {
      if (model) model.visible = false
      last = undefined
      return
    }
    if (!model) build()
    model.visible = true
    model.position.set(x, y, z)
    model.rotation.y = angle
    travel += Math.min(0.2, Math.max(0, t - (last ?? t))) * speed
    last = t
    const stride = (travel * TAU) / 1.452
    const m = Math.min(1, speed / 0.93)
    const bounce = 0.017 * m * sin(2 * stride)
    b.wagon.position.y = 0.008 * m * cos(4 * stride)
    b.wagon.rotation.z = 0.011 * m * sin(2 * stride)
    b.body.position.y = 1.2 - 0.058 * m + bounce + 0.006 * sin(2.4 * t)
    b.head.rotation.x = 0.067 * m * sin(2 * stride - 0.72) + 0.046 * sin(1.2 * t)
    b.head.rotation.y = 0.076 * (1 - m) * sin(2 * t)
    b.tail.rotation.x = 0.103 * sin(2.48 * t)
    b.tail.rotation.z = 0.209 * sin(1.55 * t) + 0.087 * sin(4 * t)
    b.driver.rotation.x = 0.043 * sin(1.8 * t) + 0.037 * m * sin(2 * stride)
    b.driver.rotation.y = 0.17 * sin(0.814 * t)
    for (let i = 0; i < 2; i++) b['axle' + i].rotation.x = (travel / axles[i][1]) % TAU
    for (const s of sides) {
      b['lamp' + s].rotation.x = 0.089 * sin(2.07 * t + s) + 0.161 * m * sin(2 * stride - 0.76 * s)
      for (const f of sides) {
        const id = s + ':' + f
        const phase = stride + (s < 0 ? PI : 0) + (f < 0 ? 1.54 : 0)
        const lift = Math.max(0, -sin(phase)) ** 1.48 * m
        // Ground phase travels backward at the wheel speed. The next
        // diagonal pair swings into the stride as the fetlocks fold.
        const reach = m * (0.32 * cos(phase) + 0.0145 * cos(3 * phase))
        const h = 0.99 + b.body.position.y - 1.2 - 0.171 * lift
        const upper = Math.hypot(0.5, 0.052),
          lower = Math.hypot(0.49, 0.052)
        const d = Math.min(upper + lower, Math.hypot(reach, h))
        const bend = f * Math.acos(Math.min(1, (upper * upper + d * d - lower * lower) / (2 * d * upper)))
        const hip = -Math.atan2(reach, h) - bend + f * 0.102
        const knee =
          bend +
          f * Math.acos(Math.min(1, (lower * lower + d * d - upper * upper) / (2 * d * lower))) -
          f * 0.209
        b['thigh' + id].rotation.x = hip
        b['shin' + id].rotation.x = knee
        b['foot' + id].rotation.x = -hip - knee + 0.46 * lift
      }
    }
  }
}
