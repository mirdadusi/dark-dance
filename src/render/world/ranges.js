import { reaches, farRoads } from '../../world/frontier.js'
// Spurs descend from a snowy northern crown, with a gentler gorge where
// the river reaches the lowlands. Roads follow saddles between the crags.
import { WILDS } from '../../world/places.js'

const [pass, wood, peak] = WILDS.map(({ x, z }) => [x, z])
export const tracks = [
  [[-57, -65], [-65, -81], [-55, -95], [-64, -105], [-48, -114], [-63, -121], pass],
  [
    pass,
    [-74, -145],
    [-89, -131],
    [-110, -122],
    [-128, -94],
    [-131, -72],
    [-147, -56],
    [-143, -25],
    [-125, -6],
    [-132, 24],
    wood,
  ],
  [
    pass,
    [-38, -144],
    [-27, -134],
    [-8, -136],
    [4, -124],
    [20, -130],
    [43, -127],
    [57, -143],
    [77, -139],
    [92, -148],
    peak,
  ],
  [[81, -50], [99, -50], [100, -66], [104, -84], [93, -98], [113, -108], [99, -118], peak],
  [
    [-62, 10],
    [-78, 8],
    [-95, 20],
    [-110, 18],
    [-132, 24],
  ],
  [[-78, 66], [-99, 67], [-107, 55], [-123, 62], wood],
  [
    wood,
    [-151, 68],
    [-131, 83],
    [-126, 108],
    [-104, 125],
    [-96, 142],
    [-66, 134],
    [-42, 148],
    [-25, 131],
    [-3, 143],
    [24, 138],
    [45, 146],
    [62, 131],
    [85, 137],
    [108, 124],
    [138, 128],
    [149, 108],
    [139, 83],
    [148, 56],
    [139, 30],
    [128, 23],
    [104, 30],
  ],
  [
    [-78, 77],
    [-84, 99],
    [-104, 125],
  ],
  [
    [59, 100],
    [54, 118],
    [62, 131],
  ],
  ...farRoads,
  [[104, 30], [122, 2], [125, -26], [138, -47], [130, -78], [146, -98], [134, -122], peak],
]

function ease(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
}

export function uplift(x, z, road) {
  if (z >= -80) return 0
  const north = ease((-z - 80) / 72)
  const flank = ease((Math.abs(x - 21) - 6) / (45 + 27 * ease((-z-153)/52)))
  const ridge = Math.sin(0.097 * x + 0.076 * z) * Math.cos(0.17 * x - 0.052 * z)
  const shelf = 14.5 + 2.6 * Math.sin(x * 0.044) + 1.2 * Math.sin(z * 0.09)
  // High shoulders on either side of the pass leave a walkable spine.
  const spurs = ease((road - 3) / 12) * (3.1 + 3.1 * ridge + 1.6 * Math.abs(Math.sin(0.31 * x + 0.23 * z)))
  return north * flank * (shelf + spurs)
}

// Keep the centre of each stone open for arrivals and the arms of the fork
// free for walking. Offsets also locate the plinths in the collision grid.
export const plinths = [
  [3.3, 1.9],
  [-3.29, -1.9],
  [3.29, -1.9],
  [2.7, -3], [3.1, 2.6], [3.7, 0], [3.4, -2],
].map(([dx, dz], i) => {
  const p = WILDS[i] ?? reaches[i - WILDS.length]
  return { x: p.x + dx, z: p.z + dz, r: 0.66 }
})
