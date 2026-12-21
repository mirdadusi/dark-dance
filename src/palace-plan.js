// Floor rectangles use local [centre x, centre z, width, depth]. The east and
// west routes meet again above the stairs. The stairwell drops eight metres.
const mirror = (rects) =>
  rects.flatMap(([x, ...rest]) => [
    [-x, ...rest],
    [x, ...rest],
  ])
const common = [
  [0, -30, 28, 20],
  ...mirror([
    [15.5, -30, 3, 7],
    [26, -30, 18, 20],
  ]),
  [0, -48, 10, 16],
  [0, -70, 32, 28],
  ...mirror([
    [17.5, -70, 3, 7],
    [27, -70, 16, 18],
  ]),
]
export const palaceFloors = [
  [0, 0, 22, 24],
  ...mirror([
    [13.5, 0, 5, 7],
    [25, 0, 18, 20],
    [26, -15, 7, 10],
    [7, -16, 5, 8],
  ]),
  ...common,
]
export const cathedralFloors = [
  [0, 0, 24, 38],
  [0, -4, 38, 10],
  ...mirror([
    [27, -4, 16, 16],
    [26, -16, 7, 8],
    [7, -19.5, 5, 1],
  ]),
  ...common,
]
export const palacePillars = mirror([
  [10, -23.5, 0.86],
  [10, -36.5, 0.86],
  [30.5, -36.5, 0.86],
  [30.5, -23.5, 0.86],
  [12, -60, 1.14],
  [12, -80, 1.14],
  [7.6, -80, 0.84],
])
export const palaceHeight = (z) => 0.1 + Math.max(-8, Math.min(0, (z + 40) / 2))

export function insideFloor(floors, x, z) {
  for (const rect of floors) {
    if (Math.abs(x - rect[0]) <= rect[2] / 2 && Math.abs(z - rect[1]) <= rect[3] / 2) return true
  }
  return false
}

// Sweep the outer edge of the union, discarding shared seams. The last two
// values give the outward normal so collision strips sit beyond the floor.
export function boundary(floors) {
  const edges = []
  const cuts = (i) =>
    [...new Set(floors.flatMap((f) => [f[i] - f[i + 2] / 2, f[i] + f[i + 2] / 2]))].sort((a, b) => a - b)
  const xs = cuts(0),
    zs = cuts(1)
  for (const vertical of [false, true]) {
    const rows = vertical ? xs : zs
    const cols = vertical ? zs : xs
    for (const row of rows) {
      let start,
        dir = 0
      for (let i = 0; i < cols.length; i++) {
        const sample = (cols[i] + cols[i + 1]) / 2
        const occupied = (offset) =>
          vertical ? insideFloor(floors, row + offset, sample) : insideFloor(floors, sample, row + offset)
        const next = i === cols.length - 1 ? 0 : occupied(-0.1) - occupied(0.1)
        if (next === dir) continue
        if (dir)
          edges.push(vertical ? [row, start, row, cols[i], dir, 0] : [start, row, cols[i], row, 0, dir])
        start = cols[i]
        dir = next
      }
    }
  }
  return edges
}
export const palaceEdges = boundary(palaceFloors)
export const cathedralEdges = boundary(cathedralFloors)

export function registerPalace(add, cx, cathedral) {
  for (const [x, z, X, Z, nx, nz] of cathedral ? cathedralEdges : palaceEdges) {
    add({
      x: cx + (x + X) / 2 + nx * 0.42,
      z: (z + Z) / 2 + nz * 0.42,
      r: 0.1,
      halfX: (X - x) / 2,
      halfZ: (Z - z) / 2,
    })
  }
  for (const [x, z, r] of palacePillars) add({ x: cx + x, z, r })
  for (const sign of [-1, 1]) {
    // Keep feet and projectiles out of the sideboard, strongroom bars,
    // stair rail and the stone coffins against each cell's outer wall.
    const fixtures = [
      [sign * (cathedral ? 34.67 : 33.67), cathedral ? -4 : 0, 0.32, 7.12],
      [sign * 26, -39.5, 7.56, 0.54],
      [sign * 4.81, -48, 0.31, 8],
    ]
    for (const z of [-78.37, -61.63]) {
      for (const dx of [-4.23, 0, 4.23]) fixtures.push([sign * 27 + dx, z, 1.68, 0.54])
    }
    for (const [x, z, halfX, halfZ] of fixtures) add({ x: cx + x, z, r: 0.08, halfX, halfZ })
  }
}
