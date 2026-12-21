import { boundary } from '../../world/palace-plan.js'
// The same footprint drives the physical ledges, the minimap and navigation.
// Keep the six floor IDs stable. The mage's checkpoint is a mask of cleared lords.
const catalogue = [
  [
    'The Pearl Ossuary',
    'Vesper, Bell of Tides',
    'Salt',
    'Ivory',
    4,
    '#74edd9',
    'The drowned hear every footstep.',
  ],
  [
    'The Mirror Reservoir',
    'Liora of the Black Lake',
    'Mist',
    'Glass',
    6,
    '#7abaff',
    'Your reflection reaches for you.',
  ],
  [
    'The Sunken Court',
    'Orren, the Drowned King',
    'Oath',
    'Crown',
    8,
    '#bda2ff',
    'The sea has kept my throne.',
  ],
  [
    'The Chain Foundry',
    'Varro the Gaoler',
    'Chain',
    'Anvil',
    9,
    '#ffa356',
    'Through fire, I made my prison.',
  ],
  [
    'The Blood Furnace',
    'Inara, Heart of the Forge',
    'Coal',
    'Blood',
    11,
    '#ff6466',
    'A spark still lives beneath the ash.',
  ],
  [
    'Seat of the Underking',
    'Kharon, the Underking',
    'Iron',
    'Sun',
    14,
    '#ffd573',
    'Kneel, and you may keep your shadow.',
  ],
]
export const floors = catalogue.map(([name, boss, first, last, level, color, line], i) => {
  const cx = 1800 + 100 * i,
    side = i % 2 ? 1 : -1,
    depth = i % 3
  const fire = i >= 3
  const halls = [
    [0, 15, 23 + 3 * depth, 24],
    [0, -12, 9 + depth, 30],
    [0, -24, 21, 21],
    [0, -24, 34, 8],
    [0, -55, 24 - depth * 2, 22],
    [0, -86, 21, 21],
    [0, -86, 34, 8],
    [0, -104, 8, 15],
    [0, -116, 22, 10],
    [0, -138, 42 + depth * 3, 42],
  ]
  for (const sign of [-1, 1]) {
    for (const z of [-24, -86]) halls.push([sign * 25, z, 22, 24])
    if (depth !== 0 || sign === side) halls.push([sign * 25, -55, 7, 38])
    if (depth !== 1 || sign === side) halls.push([sign * 18, -55, 14, 6])
  }
  // Alternate a central bridge, a divided passage, and a double cloister.
  if (depth !== 1) halls.push([0, -55, 8, 42])
  else halls.push([0, -39, 8, 11], [side * -18, -55, 14, 6])
  if (depth === 2) {
    for (const sign of [-1, 1]) halls.push([sign * 25, -112, 7, 28], [sign * 19, -123, 14, 7])
  }
  const columns = []
  for (const s of [-1, 1]) {
    for (const z of [6, 14, 22]) columns.push([s * (8.6 + depth), z])
    for (const z of [-24, -86]) {
      for (const k of [-1, 1]) {
        columns.push([s * 8, z + k * 7.7])
        columns.push([s * 18, z + k * 8.6])
        columns.push([s * 32, z + k * 8.6])
      }
    }
    for (const z of [-62, -48]) columns.push([s * (9 - depth), z])
    for (const z of [-128, -138, -148, -156]) columns.push([s * (18 + depth), z])
  }
  return {
    i,
    cx,
    depth,
    fire,
    name,
    boss,
    color,
    level,
    line,
    halls,
    columns,
    edges: boundary(halls),
    entryZ: 23,
    group: fire ? 'Embervault' : 'Ashen Crypt',
    act: fire ? ['Ashfall', 'Chain storm', 'The last ember'] : ['Undertow', 'Blackwater', 'The deluge'],
    points: [
      { x: cx + side * 24, z: -24, name: first + ' seal' },
      { x: cx - side * 24, z: -86, name: last + ' seal' },
      { x: cx, z: -123, name: 'Summoning dais' },
      { x: cx, z: -154, name: depth === 2 ? 'Return gate' : 'Lower stair' },
      { x: cx, z: 23, name: 'Upper stair' },
    ],
  }
})
export const floorAt = (x) => {
  const i = Math.round((x - 1800) / 100)
  return floors[i] && Math.abs(x - floors[i].cx) < 39 ? floors[i] : null
}
export function abyssHeight(z) {
  // Steps fall between levels. The cross-aisles, altars and arena stay flat.
  let height = 0.1
  for (const edge of [2, -36, -66, -98]) {
    if (z >= edge) break
    height -= Math.min(16, Math.ceil((edge - z) * 2)) * 0.135
  }
  return height
}
export function registerAbyss(add) {
  for (const floor of floors) for (const [x, z] of floor.columns) add({ x: floor.cx + x, z, r: 0.91 })
  for (const f of floors)
    for (const [x, z, X, Z, nx, nz] of f.edges)
      add({
        x: f.cx + (x + X) / 2 + nx * 0.42,
        z: (z + Z) / 2 + nz * 0.42,
        r: 0.1,
        halfX: (X - x) / 2,
        halfZ: (Z - z) / 2,
      })
}
