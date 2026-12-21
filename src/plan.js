// Floor plans use the same local coordinates for masonry, collision and maps.
// The central aisle of every hall and crypt stays clear from entry to goal.
import { VILLAGES, CASTLES, INTERIORS } from './places.js'
import { registerPalace } from './palace-plan.js'

export const marketHouses = [
  // x, z, width, depth, storeys
  [
    [-5.8, -8, 6, 5.6, 2],
    [2, -9.6, 6.6, 6.4, 2],
    [9.2, -4.4, 5.8, 5.8, 1],
    [9.6, 6.1, 5.3, 5, 2],
    [-13.6, -1, 5, 6.5, 2],
    [-11.3, 8.2, 6.2, 5.7, 1],
  ],
  [
    [-9.4, -5.7, 5.7, 5.4, 1],
    [-2.8, -10, 5.9, 6.5, 2],
    [5.5, -8.4, 7.1, 6.9, 2],
    [11, 0, 5.6, 5.7, 2],
    [-11, 5.1, 5.6, 6.8, 2],
    [7.8, 9.3, 5.7, 5.4, 1],
  ],
]
// The new wards follow the country roads, so plots and walking circuits here
// use world coordinates. Houses are converted back to market-relative positions
// for the atlas. The last field is the front elevation.
export const wards = [
  {
    name: 'Cathedral Close',
    town: 0,
    x: -43.5,
    z: -0.5,
    width: 35,
    depth: 26,
    plots: [
      [-45, -7.5, 11, 20, 0, 'cathedral'],
      [-57.7, 0.9, 5.3, 6, 3, 'east'],
      [-29, -10.6, 5.7, 5.4, 2, 'south'],
    ],
    lights: [
      [-48.5, 3.7],
      [-40.8, 3.7],
      [-54, 4],
    ],
    circles: [[-44.5, 6.6, 1.85, 'fountain']],
    gate: [-58, 10, 'east'],
  },
  {
    name: 'Lantern Row',
    town: 0,
    x: -44,
    z: 20.5,
    width: 35,
    depth: 16,
    lines: [
      [-55.3, 17.1, -48, 17.6, 4.65],
      [-55.4, 24.3, -49.4, 24.7, 4.3],
      [-36.3, 18, -36.8, 21.8, 4.36],
      [-33.7, 18, -32.4, 22, 4.15],
    ],
    plots: [
      [-57.8, 17.4, 5.4, 5.5, 2, 'east'],
      [-58.1, 24.3, 5.6, 5.2, 1, 'east'],
      [-45.6, 17.6, 5, 6.4, 3, 'north'],
      [-46.7, 24.3, 5.6, 5.4, 2, 'west'],
      [-38.7, 24.7, 6.6, 6, 2, 'north'],
      [-31.3, 24.8, 5.4, 5.8, 3, 'north'],
    ],
    lights: [
      [-54, 16],
      [-49, 21.5],
      [-41.5, 21.2],
      [-34.6, 21.1],
      [-28.2, 21],
    ],
    circles: [],
  },
  {
    name: 'Weavers’ Walk',
    town: 1,
    x: 75,
    z: 11,
    width: 46,
    depth: 24,
    lines: [
      [69.2, 5.6, 70.7, 9.8, 5.2],
      [72.7, 5.6, 73.1, 9.8, 4.94],
      [77.1, 5.9, 78.5, 11.3, 5.13],
      [82.2, 6, 81.5, 11.3, 5.46],
    ],
    plots: [
      [63.6, 4.1, 5.6, 5.6, 2, 'south'],
      [70.5, 2.8, 5.3, 5.7, 3, 'south'],
      [77.1, 3.1, 5.2, 5.8, 2, 'south'],
      [84, 3.3, 5.8, 5.7, 2, 'south'],
      [93.1, 4.6, 5.3, 5.7, 3, 'south'],
      [92.05, 15, 5.1, 6, 2, 'west'],
      [63.5, 12.1, 5.6, 2.4, 0, 'silks'],
    ],
    lights: [
      [67.7, 7.3],
      [80.8, 7.3],
      [88.1, 12.5],
      [89.8, 18.5],
    ],
    circles: [],
    gate: [56.2, 4, 'south'],
  },
  {
    name: 'Star Court',
    town: 1,
    x: 76,
    z: 35.5,
    width: 50,
    depth: 24,
    plots: [
      [55.5, 29.5, 5.2, 6, 2, 'east'],
      [55, 37, 5.6, 6.4, 2, 'east'],
      [62.5, 35, 5.9, 2.4, 0, 'silks'],
      [61.2, 43.0, 5.9, 5.7, 3, 'north'],
      [74, 44, 5.3, 5.7, 2, 'north'],
      [97.9, 24, 5.5, 6.5, 2, 'south'],
      [96, 35, 5.9, 5.6, 3, 'west'],
      [96.4, 42, 5.4, 5.6, 2, 'west'],
    ],
    lights: [
      [57.6, 26.4],
      [66.4, 36.2],
      [73.5, 40.1],
      [92, 31.7],
      [92, 39.5],
    ],
    circles: [
      [82, 42, 4.2, 'observatory'],
      [75.7, 34, 1.65, 'orrery'],
    ],
    gate: [90, 43, 'south'],
  },
]
const gateSpan = 3.25
for (const ward of wards) {
  if (!ward.gate) continue
  const [x, z, direction] = ward.gate
  for (const s of [-gateSpan, gateSpan])
    ward.circles.push([x + (direction === 'east' ? 0 : s), z + (direction === 'east' ? s : 0), 1.32, 'pier'])
}

export const houses = marketHouses.map((stock, town) => {
  const centre = VILLAGES[town]
  const local = ([x, z, w, d, storeys]) => [x - centre.x, z - centre.z, w, d, storeys]
  const extension = wards
    .filter((ward) => ward.town === town)
    .flatMap(({ plots, circles }) => [
      ...plots.map(local),
      ...circles.map(([x, z, r]) => local([x, z, r * 2, r * 2, 0])),
    ])
  return [...stock, ...extension]
})

// Additional streets are used by both the cobblestone shader and the map.
export const cityRoads = [
  [
    [-62, 10],
    [-52, 10],
    [-48, 8],
  ],
  [
    [-53, 29],
    [-52, 13],
    [-50.5, 7],
    [-52, 0],
    [-57, -9],
  ],
  [
    [-51, 12],
    [-42, 12],
    [-42, 19.5],
    [-27, 19.5],
    [-23, 21],
  ],
  [
    [-42, 10.6],
    [-42, 4],
    [-47, 4],
    [-50.5, 7],
  ],
  [
    [58, 14],
    [58, 9.2],
    [66, 9.2],
    [79, 9.1],
    [89, 10],
    [99, 11],
  ],
  [
    [59, 23],
    [58.8, 32.8],
    [59.3, 38.5],
    [70, 38.5],
    [78, 37],
    [88.8, 37],
    [88, 30],
    [104, 30],
  ],
  [
    [88, 30],
    [89, 20],
    [89, 10],
  ],
  [
    [68, 44],
    [70, 38.5],
    [73, 33],
    [74, 26],
  ],
]

function edge(ward, x, z) {
  return Math.max(Math.abs(x - ward.x) - ward.width / 2, Math.abs(z - ward.z) - ward.depth / 2)
}

export function cityClearance(x, z) {
  let nearest = Infinity
  for (const ward of wards) nearest = Math.min(nearest, edge(ward, x, z))
  return nearest - 4
}

export function districtAt(x, z) {
  return wards.find((ward) => edge(ward, x, z) <= 1)?.name ?? null
}

export const stalls = [
  [0, -2.14, 4.16, 1.97],
  [-4.75, -1.7, 3.8, 2],
  [4.7, -1.27, 3.8, 2],
]
export const villageLamps = [
  [-3.54, 2.38],
  [3.64, 2.18],
  [-7.73, -3.48],
  [7.3, -1.3],
  [-7.9, 9.1],
  [6.3, 7.7],
]
export const gatePiers = [
  [-4, -2.7, 1.19],
  [4, -2.7, 1.19],
]
export const gateFires = [
  [-3.1, 0.65, 0.54],
  [3.1, 0.65, 0.54],
]

// Rectangular floors in local coordinates (centre, width and depth).
// Bridges are separate so the map, navigation and masonry agree on voids.
export const depthFloors = [
  [0, 0, 24, 52],
  [-14, -17, 4, 8],
  [-26, -17, 20, 20],
  [14, -17, 4, 8],
  [26, -17, 20, 20],
  [0, -28, 8, 4],
  [0, -36, 24, 12],
  [0, -45, 8, 6],
  [0, -62, 34, 28],
]

// Inner edges of the parapets. Leave a gap at each crossing.
export const depthEdges = [
  [-17, -76, 17, -76],
  ...[-1, 1].flatMap((s) => [
    [s * 12, 26, s * 12, -13],
    [s * 12, -21, s * 12, -26],
    [s * 12, -26, s * 4, -26],
    [s * 4, -26, s * 4, -30],
    [s * 4, -30, s * 12, -30],
    [s * 12, -30, s * 12, -42],
    [s * 12, -42, s * 4, -42],
    [s * 4, -42, s * 4, -48],
    [s * 4, -48, s * 17, -48],
    [s * 17, -48, s * 17, -76],
    [s * 12, -13, s * 16, -13],
    [s * 16, -13, s * 16, -7],
    [s * 16, -7, s * 36, -7],
    [s * 36, -7, s * 36, -27],
    [s * 36, -27, s * 16, -27],
    [s * 16, -27, s * 16, -21],
    [s * 16, -21, s * 12, -21],
  ]),
]

function hall(index) {
  const walls = [],
    columns = [],
    tombs = [],
    braziers = []
  for (const sign of [-1, 1]) {
    if (index < 2) {
      for (const z of [-8.7, -2.2, 4.4, 10.6]) columns.push([sign * 7.2, z, 0.88])
      for (const z of [-5.4, 5.2]) braziers.push([sign * 4.52, z, 0.55])
    } else {
      for (const z of [-8.4, 8.1]) {
        walls.push([sign * 8.46, z, 7.22, 1.14])
        columns.push([sign * 4.13, z, 0.87])
        braziers.push([sign * 3.47, z + 1.57, 0.51])
      }
      for (const z of [-23, -12.1, -4.5, 4.1, 18.3, 23.2])
        columns.push([sign * (index === 2 ? 8.35 : 7.13), z, 0.88])
      for (const z of [-2.1, 1.9, 12.7, 21.2]) tombs.push([sign * 10.31, z, 1.74, 3.32])
      for (const z of [-21.2, -13, 15.95, 22.9]) braziers.push([sign * 5.15, z, 0.55])
      if (index === 3) for (const z of [-4.6, 17]) tombs.push([sign * 4.83, z, 1.65, 2.98])
      for (const z of [-24.5, -9.5]) {
        for (const x of [18.5, 33.5]) columns.push([sign * x, z, 0.89])
        for (const x of [21.5, 30.5]) braziers.push([sign * x, z, 0.55])
      }
      for (const z of [-32.2, -39.8]) {
        columns.push([sign * 6.8, z, 0.87])
        tombs.push([sign * 10, z, 1.74, 3.32])
      }
      for (const z of [-25.3, -31.3, -40.7, -49.3]) braziers.push([sign * 3.9, z, 0.55])
      for (const z of [-51.4, -58.6, -65.4, -72.6]) {
        columns.push([sign * 13.4, z, 1.16])
        braziers.push([sign * 11.6, z, 0.55])
      }
      for (const z of [-51.4, -72.6]) columns.push([sign * 6.9, z, 0.93])
    }
  }
  return { walls, columns, tombs, braziers }
}
const plans = INTERIORS.map((_, i) => hall(i))
export const blueprint = (i) => plans[i]

export const courtStandards = [-1, 1].flatMap((sign) => [
  [sign * 5, 6],
  [sign * 6.8, 20],
  [sign * 6.2, 28],
])
export function registerBuildings(add) {
  // Rectangles have gently rounded corners, so sliding along a wall uses
  // the same contact normal as running around a column.
  function rectangle(x, z, w, d) {
    const r = Math.min(0.23, w / 2, d / 2)
    add({ x, z, r, halfX: w / 2 - r, halfZ: d / 2 - r })
  }
  VILLAGES.forEach(({ x, z }, i) => {
    for (const [a, b, w, d] of [...marketHouses[i], ...stalls]) rectangle(x + a, z + b, w, d)
    for (const [a, b] of villageLamps) add({ x: x + a, z: z + b, r: 0.21 })
    add({ x: x + 4.4, z: z + 6.38, r: 1.04 })
  })
  for (const { plots, circles, lights } of wards) {
    for (const [x, z, w, d] of plots) rectangle(x, z, w, d)
    for (const [x, z, r] of circles) add({ x, z, r })
    for (const [x, z] of lights) add({ x, z, r: 0.23 })
  }
  for (const { x, z, cx } of INTERIORS) {
    for (const [a, b, r] of [...gatePiers, ...gateFires]) add({ x: x + a, z: z + b, r })
    if (CASTLES.some((c) => c.cx === cx)) {
      for (const [a, b] of courtStandards) add({ x: x + a, z: z + b, r: 0.77 })
      rectangle(x, z - 8.52, 25, 14)
      rectangle(x, z - 19.25, 32, 9.5)
      for (const sign of [-1, 1]) {
        rectangle(x + sign * 14.75, z - 9, 4.5, 12)
        add({ x: x + sign * 8, z: z - 3.24, r: 2.84 })
        add({ x: x + sign * 12.3, z: z - 12.8, r: 2.97 })
      }
    } else rectangle(x, z - 5, 10, 7)
  }
  INTERIORS.forEach(({ cx }, i) => {
    const { walls, columns, tombs, braziers } = plans[i]
    for (const [x, z, r] of [...columns, ...braziers]) add({ x: x + cx, z, r })
    for (const [x, z, w, d] of [...walls, ...tombs]) rectangle(x + cx, z, w, d)
    if (i >= 2) {
      // The voids stop arrows as well as feet. Rails sit on these lines.
      for (const [x, z, X, Z] of depthEdges)
        rectangle(cx + (x + X) / 2, (z + Z) / 2, Math.abs(x - X) || 0.18, Math.abs(z - Z) || 0.18)
    }
    if (i < 2) {
      registerPalace(add, cx, false)
      rectangle(cx, -9.26, 2.82, 2.28)
      for (const sign of [-1, 1]) {
        add({ x: cx + sign * 3.93, z: -8.51, r: 0.72 })
        for (const z of [-7.5, 7.5]) rectangle(cx + sign * 9.6, z, 1.27, 3.9)
      }
    }
  })
}
