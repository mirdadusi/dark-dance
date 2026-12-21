import { EIRN } from './eirn-plan.js'

// Local plots are shared by the art, camera and the simulation. The first
// village has slate roofs and stone footings. Gullwatch stands on piles.
export const cottages = [
  [-9, 54, 6, 6, 1, 0],
  [10, 54, 7, 5, -1, 1],
  [-11, 42, 7, 7, 1, 1],
  [9, 41, 6, 7, -1, 0],
  [17, 40, 6, 5, 0, 0],
  [18, 53, 5, 5, 2, 0],
  [28, 44, 8, 6, 2, 1],
  [12, 24, 6, 6, 1, 0],
  [21, 25, 7, 5, 2, 1],
  [30, 25, 6, 6, 2, 0],
  [12, 12, 6, 5, 0, 1],
  [22, 12, 5, 5, 0, 0],
  [30, 10, 6, 6, -1, 0],
].map(([x, z, w, d, facing, upper]) => ({ x, z, w, d, facing, upper, stilts: z < 30 }))

export const beacon = { x: -18, z: 38, r: 2.67 }
export const hulks = [
  // Hull points north. Dimensions refer to the hull, excluding the bowsprit.
  [-30, 30, 13, 4.6, -0.2],
  [-25, -5, 18, 5.2, 0.53],
  [30, -2, 14, 4.1, -0.38],
  [-18, -27, 16, 5.2, 1.26],
  [10, -26, 22, 6.4, -0.17],
].map(([x, z, length, width, yaw]) => ({ x, z, length, width, yaw }))

export const coastObstacles = [
  ...cottages.map(({ x, z, w, d, facing }) => ({
    x: EIRN + x,
    z,
    r: 0.24,
    halfX: (facing % 2 ? d : w) / 2 - 0.19,
    halfZ: (facing % 2 ? w : d) / 2 - 0.19,
  })),
  { ...beacon, x: EIRN + beacon.x },
  ...hulks.flatMap(({ x, z, length, width, yaw }) =>
    [-0.36, -0.19, 0, 0.18, 0.36].map((u) => ({
      x: EIRN + x + Math.sin(yaw) * length * u,
      z: z + Math.cos(yaw) * length * u,
      r: width * (Math.abs(u) > 0.3 ? 0.35 : 0.49),
    })),
  ),
]
