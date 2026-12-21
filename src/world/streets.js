import { workers, workerPosition } from './market-life.js'
import { solarHour } from '../core/almanac.js'
import { BUILDINGS } from './houses.js'
// These walks use the shared clock, so a visitor and their friends see the
// same townsfolk passing through the same gate. They cannot obstruct combat.
export const walks = [
  [
    [-47, 4.1],
    [-42, 4.1],
    [-42, 9.3],
    [-47, 9.3],
  ],
  [
    [-57, 10.8],
    [-51.5, 10.8],
    [-51.5, 24],
    [-53.1, 24],
    [-53.1, 9.4],
    [-57, 9.4],
  ],
  [
    [-41, 18.9],
    [-27, 18.9],
    [-24, 16],
    [-24, 10.1],
    [-22.5, 10.1],
    [-22.5, 17],
    [-27, 20.3],
    [-41, 20.3],
  ],
  [
    [59.1, 8.5],
    [84.5, 8.5],
    [84.5, 9.3],
    [59.1, 9.3],
  ],
  [
    [59.1, 26.8],
    [59.1, 37.7],
    [65.1, 37.7],
    [65.1, 38.9],
    [58.5, 38.9],
    [58.5, 26.8],
  ],
  [
    [78.5, 36.6],
    [73.1, 36.6],
    [73.1, 30.4],
    [76.5, 28.6],
    [76.5, 31],
    [78.5, 32.2],
  ],
  [
    [89.1, 42],
    [89.1, 30.5],
    [98.4, 30.5],
    [98.4, 29.3],
    [90.8, 29.3],
    [90.8, 42],
  ],
]

function circuit(path) {
  let total = 0
  const legs = path.map(([x, z], i) => {
    const [X, Z] = path[(i + 1) % path.length]
    const length = Math.hypot(X - x, Z - z)
    total += length
    return { x, z, dx: (X - x) / length, dz: (Z - z) / length, end: total, start: total - length }
  })
  return (distance) => {
    const d = distance % total
    const l = legs.find((leg) => d < leg.end)
    return { x: l.x + (d - l.start) * l.dx, z: l.z + (d - l.start) * l.dz, angle: Math.atan2(l.dx, l.dz) }
  }
}

const circuits = walks.map(circuit)
walks.push(...workers.map((w) => w.path))
export function streetPosition(i, t) {
  if (i >= circuits.length) return workerPosition(i - circuits.length, t)
  const hour = solarHour({ time: t })
  const atInn = i < 3
  const rest = hour < 5.5 || hour >= 22
  const evening = hour >= 18 && hour < 22
  if (evening || rest) {
    const hall = BUILDINGS[atInn ? 2 : 4],
      j = atInn ? i : i - 3
    return {
      x: hall.cx + [3.6, 1.5, -4.7, 2.25][j],
      z: [0.1, 2.9, 1.82, -2.8][j],
      angle: [-1.42, -2.7, 1.57, -1.23][j],
      velocity: 0,
      resting: rest,
    }
  }
  const velocity = 1.27 + (i % 3) * 0.16
  return { ...circuits[i](t * velocity + i * 5), velocity }
}

export const streetPeople = [
  [
    'Perrin',
    'Bell ringer',
    0,
    'At vespers the west bell rings on its own. Sister Elian says it’s the wind. I tied the rope in a knot last week.',
    'The candles in the side chapels used to burn through the longest night. Elian has been trying to wake them again.',
  ],
  [
    'Odo',
    'Gate porter',
    3,
    'The road west used to carry letters to the mountain villages. Nowadays we get the letters back, still sealed.',
    'Iona keeps the last copies in the scriptorium, just north of the gate. Ask her what she found in Hollowpine.',
  ],
  [
    'Aven',
    'Lamplighter',
    2,
    'I light the street lamps one by one. By the time I reach the inn, Calder has already poured me something warm.',
    'If you smell cloves you’re close. Follow the lanterns down the southern lane and look for the red windows.',
  ],
  [
    'Tess',
    'Dyer',
    4,
    'I used to dye everything in river blue. Then a dead man’s coat came out of the vat with its own stars.',
    'Linnet works at the Silk House on Weavers’ Walk. She can tell which village a coat came from just by touching the hem.',
  ],
  [
    'Merrit',
    'Apprentice',
    1,
    'When the sky went dark Soren painted a map of the heavens on the dome. It’s more accurate than the sky these days.',
    'Start with the chart in the west. Read it before you touch the brass, or you’ll be chasing stars all night.',
  ],
  [
    'Ansel',
    'Lens grinder',
    1,
    'Soren asked for a lens that could hold a star. I made him one that shows where a star used to be.',
    'The round dome behind Star Court belongs to the observatory. You can step inside and see the instrument turn.',
  ],
  [
    'Fenn',
    'Coppersmith',
    5,
    'I can beat copper into a bowl by ear. Bram can tell which furnace forged a sword just from its ring.',
    'The workshop stands on the east side of the court. Ask Bram about the twin furnaces of Embervault.',
  ],
].map(([name, role, building, line, detail]) => ({
  name,
  role,
  building,
  line,
  detail,
  kind: name.toLowerCase(),
}))

streetPeople.push(...workers)

export function passerby(p, t) {
  if (!Number.isFinite(t) || p.x < -64 || p.z < -10 || p.z > 48) return -1
  let best = 2.8,
    who = -1
  for (let i = 0; i < streetPeople.length; i++) {
    const pos = streetPosition(i, t)
    if (pos.resting || pos.fade >= 3) continue
    const d = Math.hypot(p.x - pos.x, p.z - pos.z)
    if (d < best) {
      best = d
      who = i
    }
  }
  return who
}
