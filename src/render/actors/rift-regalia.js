// Each warden is a single skinned draw. The yokes follow the mantle and the
// mask follows the neck, so turns, casting and death use the ordinary rig.
export const riftMantles = [
  { cloth: [0x51201f], trim: [0xd79c4f, 0.55], plate: [0x733727, 0.56], gem: [0xff8d39, 0.1, 2.4] },
  { cloth: [0x143933], trim: [0xabac70, 0.41], plate: [0x235448, 0.4], gem: [0x40f9bc, 0.1, 2.5] },
  { cloth: [0x172b56], trim: [0xc7d7e8, 0.53], plate: [0x366280, 0.5], gem: [0x8dd7ff, 0.1, 1.7] },
]
const { sin, cos, PI } = Math
const black = [0x090b0f, 0.09]
const branch = [0x553320, 0.18]
function bellkeeper(g, { trim, gem, plate }) {
  g.bone = 'head'
  // A pierced copper mitre with a single fiery opening.
  g.shell(plate, 0, 0, [
    [1.968, 0.248, 0.232],
    [2.015, 0.255, 0.24],
    [2.08, 0.208, 0.22],
    [2.256, 0.166, 0.167],
    [2.42, 0.101, 0.063],
    [2.54, 0.004, 0.004],
  ])
  g.oval(black, 0, 2.13, 0.185, 0.092, 0.171, 0.09)
  g.oval(gem, 0, 2.13, 0.268, 0.035, 0.126, 0.019, 6, 3)
  for (const s of [-1, 1]) {
    g.cord(
      trim,
      [
        [s * 0.113, 2, 0.213],
        [s * 0.093, 2.22, 0.169],
        [0, 2.56, 0],
      ],
      0.02,
    )
    g.cord(
      trim,
      [
        [s * 0.132, 1.976, 0.181],
        [s * 0.209, 1.92, 0.17],
        [s * 0.144, 1.682, 0.206],
      ],
      0.048,
    )
    g.bone = 'mantle'
    // Bell pulls hung from a bifurcated yoke behind the shoulders.
    g.cord(plate, [
      [s * 0.18, 1.58, -0.177, 0.146],
      [s * 0.57, 2.234, -0.265, 0.08],
      [s * 0.966, 2.41, -0.264, 0.044],
      [s * 1.024, 2.58, -0.261, 0.001],
    ])
    g.cord(
      trim,
      [
        [s * 0.19, 1.6, -0.066],
        [s * 0.57, 2.244, -0.186],
        [s * 0.911, 2.41, -0.213],
      ],
      0.025,
    )
    g.cord(
      trim,
      [
        [s * 0.46, 2.149, -0.25],
        [s * 0.63, 2.42, -0.22],
        [s * 0.64, 2.67, -0.23],
      ],
      0.035,
    )
    for (let j = 0; j < 5; j++) {
      const a = ((j % 2) * PI) / 2
      g.cord(
        trim,
        Array.from({ length: 11 }, (_, n) => {
          const u = (n * PI) / 5
          return [
            s * 0.838 + 0.047 * sin(u) * cos(a),
            2.313 - 0.079 * j + 0.064 * cos(u),
            -0.272 + 0.048 * sin(u) * sin(a),
          ]
        }),
        0.015,
        4,
      )
    }
    const x = s * 0.838
    g.shell(trim, x, -0.272, [
      [1.548, 0.228],
      [1.588, 0.224],
      [1.612, 0.18],
      [1.77, 0.125],
      [1.89, 0.121],
      [1.948, 0.046],
      [1.953, 0.001],
    ])
    g.shell(plate, x, -0.272, [
      [1.676, 0.164],
      [1.845, 0.131],
    ])
    g.shell(gem, x, -0.272, [
      [1.646, 0.181],
      [1.671, 0.166],
    ])
    g.oval(gem, x, 1.534, -0.272, 0.071, 0.11, 0.071)
    g.bone = 'head'
  }
}

function thorns(g, { trim, gem }) {
  g.bone = 'head'
  // Forked antlers and a long, hollow deer mask.
  for (const s of [-1, 1]) {
    const stem = [
      [s * 0.119, 2.081, 0.11, 0.087],
      [s * 0.39, 2.16, -0.063, 0.093],
      [s * 0.65, 2.319, -0.093, 0.052],
      [s * 0.746, 2.579, -0.106, 0.037],
      [s * 0.699, 2.71, -0.089, 0.001],
    ]
    g.cord(branch, stem)
    g.cord(
      trim,
      stem.map(([x, y, z, r]) => [x, y, z + r * 0.86, r * 0.23]),
    )
    for (let n = 0; n < 3; n++) {
      const [x, y, z] = stem[n + 1]
      const dx = s * (n % 2 === 0 ? 0.182 : -0.208)
      g.cord(trim, [
        [x, y, z, 0.054],
        [x - dx, y + 0.224, z + 0.041, 0.037],
        [x - dx * 0.81, y + 0.44, z + 0.01, 0.001],
      ])
      g.oval(gem, x, y, z + 0.075, 0.036, 0.048, 0.03, 6, 4)
    }
    g.oval(trim, s * 0.085, 1.915, 0.228, 0.068, 0.201, 0.068, 7, 5, -s * 0.333)
    g.oval(black, s * 0.092, 1.971, 0.27, 0.078, 0.057, 0.063, 7, 5, s * 0.4)
    g.oval(gem, s * 0.091, 1.97, 0.329, 0.037, 0.018, 0.02, 6, 3, s * 0.39)
    g.bone = 'mantle'
    for (let j = 0; j < 5; j++) {
      const d = j / 4
      const x = s * (0.61 + 0.28 * d),
        y = 1.97 - 0.59 * d
      g.cord(branch, [
        [s * 0.17, 1.62 - 0.45 * d, -0.16, 0.093],
        [x, y, -0.273, 0.068],
        [x + 0.183 * s, y + 0.18, -0.34, 0.039],
        [x + 0.24 * s, y + 0.38, -0.351, 0.001],
      ])
      g.cord(trim, [
        [x, y, -0.273, 0.034],
        [x - 0.048 * s, y + 0.23, -0.243, 0.001],
      ])
      g.oval(gem, x + 0.098 * s, y + 0.048, -0.213, 0.072, 0.026, 0.037, 5, 3, s * 0.55)
    }
    g.bone = 'head'
  }
  g.oval(gem, 0, 2.196, 0.176, 0.059, 0.17, 0.061, 6, 3)
}

function winter(g, { trim, gem, plate }) {
  // Fissured faceted crown. A sliver of inner frost peeks above each
  // dark facet, and the shoulder fans sweep down the back of the cloak.
  g.bone = 'head'
  for (let n = -4; n <= 4; n++) {
    const a = n * 0.361
    const ray = (r, y, w) => [sin(a) * r, y, cos(a) * r, w]
    const end = 2.76 - Math.abs(n) * 0.055 - (n % 2 ? 0.198 : 0)
    g.cord(trim, [ray(0.18, 1.983, 0.036), ray(0.254, 2.233, 0.082), ray(0.438, end, 0.001)], 0.03, 4)
    g.cord(gem, [ray(0.233, 2.02, 0.024), ray(0.325, 2.225, 0.033), ray(0.438, end, 0.001)], 0.02, 4)
  }
  for (const s of [-1, 1]) {
    g.oval(plate, s * 0.118, 1.92, 0.196, 0.075, 0.22, 0.07, 6, 4, -s * 0.362)
    g.oval(gem, s * 0.093, 1.94, 0.253, 0.063, 0.135, 0.026, 4, 2, -s * 0.295)
    g.bone = 'mantle'
    for (let j = 0; j < 10; j++) {
      const a = 0.1 + 0.219 * j,
        d = 0.94 + 0.2 * (j % 2)
      const point = (r, w, dz = 0) => [
        s * (0.312 + sin(a) * r),
        1.613 + cos(a) * r,
        -0.257 - r * 0.32 + dz,
        w,
      ]
      g.cord(plate, [point(0.068, 0.056), point(d * 0.55, 0.125), point(d, 0.002)], 0.026, 5)
      g.cord(trim, [point(0.16, 0.018, 0.054), point(d * 0.55, 0.037, 0.104), point(d, 0.001)], 0.021, 5)
      g.cord(gem, [point(0.42, 0.032, 0.141), point(d * 0.62, 0.018, 0.13), point(d, 0.001)], 0.021, 4)
    }
    g.bone = 'head'
  }
}
const dresses = [bellkeeper, thorns, winter]
export function riftRegalia(g, i) {
  dresses[i](g, riftMantles[i])
}
