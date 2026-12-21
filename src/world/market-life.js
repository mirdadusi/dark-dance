import { solarHour } from '../core/almanac.js'

// A route stop is [x, z, time at work in seconds, facing angle]. The two
// markets share a clock, but traders, porters and the watch keep their own
// hours. A non-player visitor needs no per-client simulation on the server.
const N = Math.PI,
  S = 0,
  E = Math.PI / 2,
  W = -E
const hand = (name, role, building, speed, shift, path, line, detail) => ({
  name,
  role,
  building,
  speed,
  shift,
  path,
  line,
  detail,
  kind: name.toLowerCase(),
})
export const workers = [
  hand(
    'Miren',
    'Orchard keeper',
    2,
    1.12,
    [5.5, 18.75],
    [
      [-18.9, 8.35, 8, N],
      [-17.85, 9.52, 2.4, E],
      [-18.35, 11.06, 5.6, W],
      [-19.47, 9.99, 2.9, W],
    ],
    'My father taught me to graft a living twig onto a dead tree. This year even the apples have little white faces.',
    'Calder buys my whole harvest for the inn. He always leaves one cup of cider by the empty chair.',
  ),
  hand(
    'Hobb',
    'Cooper',
    2,
    1.42,
    [6, 21],
    [
      [-21.14, 11.22, 4, E],
      [-25.05, 11.28, 7, W],
      [-25.38, 14.18, 6, E],
      [-23.18, 15.46, 2.8, E],
      [-21.45, 14, 1.8, E],
    ],
    'One spark and a hoop splits, two more and I spend all winter replacing staves. Kindly aim your magic away from my casks.',
    'I rolled the first barrel down Lantern Row myself. Follow the smell of toasted oak to the inn.',
  ),
  hand(
    'Nessa',
    'Water seller',
    0,
    1.16,
    [5.8, 20.2],
    [
      [-20.96, 15.11, 9, 0.22],
      [-19.6, 15.16, 4, N],
      [-18.18, 14.25, 8, W],
      [-18.86, 16.37, 3.8, W],
    ],
    'On the first cold morning I found a blue jar in the well. My fingers tingled when I broke it.',
    'The cathedral keeps a record of those jars. Blue glaze holds a little mana, even in the crypts.',
  ),
  hand(
    'Fenric',
    'Night watch',
    3,
    1.53,
    null,
    [
      [-33.72, 10.46, 6, E],
      [-38.88, 11.02, 4, W],
      [-40.95, 11.45, 3.9, S],
      [-33.61, 11.53, 9, N],
    ],
    'That alley has swallowed three couriers. Last night a letter came out on its own.',
    'Take any loose pages to Iona at the scriptorium. She can tell fresh ink from blood.',
  ),
  hand(
    'Elva',
    'Herbalist',
    0,
    0.94,
    [6.25, 17.2],
    [
      [-48.98, 7.15, 6, E],
      [-51.55, 5.34, 6, N],
      [-53.36, 7.8, 5.7, E],
      [-50.44, 9.25, 3.9, S],
    ],
    'Pick the black leaves before sunrise or they turn to ash in your hands. Mine are just for incense.',
    'Sister Elian burns the incense in Saint Orra’s. Look for the tallest spire east of the gate.',
  ),
  hand(
    'Cael',
    'Mortuary clerk',
    3,
    1.34,
    [6, 19.5],
    [
      [-53.04, 2, 6, W],
      [-52.22, -4.32, 7, E],
      [-52.73, -7.77, 3, E],
      [-53.77, -4.4, 6, W],
    ],
    'A man came in yesterday to correct the spelling on his own death warrant. He was very polite about it.',
    'Our copies are kept in the scriptorium. I bar the shutters before I open the register.',
  ),
  hand(
    'Hester',
    'Inn cook',
    2,
    1.28,
    [6, 22.4],
    [
      [-41.57, 15.21, 6, W],
      [-41.69, 18.07, 5, S],
      [-38.09, 19.76, 9, S],
      [-35.23, 19.92, 4, W],
      [-41.06, 19.34, 1.4, N],
    ],
    'I set six bowls of soup out for the road wardens every dusk. Seven empty bowls come back.',
    'The inn is just off the bend. The hungry will find a place there if they still cast a shadow.',
  ),
  hand(
    'Dara',
    'Beekeeper',
    4,
    1.08,
    [6, 19.7],
    [
      [79, 24.38, 7, N],
      [80.52, 24.45, 3, E],
      [80.31, 26.9, 5, W],
      [78.29, 26.86, 4, W],
    ],
    'The bees swarm when a storm rolls in from the mountains. Yesterday they made a perfect crown.',
    'Linnet at the Silk House buys my wax to draw patterns on her cloth. Ask her about the crown.',
  ),
  hand(
    'Jory',
    'Glazier',
    1,
    1.27,
    [6.2, 20.6],
    [
      [72.84, 27.23, 4, E],
      [72.16, 24.62, 5.5, N],
      [70, 27.66, 4, W],
      [71.12, 30.05, 4, E],
    ],
    'I sealed a night moth in the observatory glass ten years ago. Every night it moves a little closer to the edge.',
    'Soren says the whole southern dome moves. Best see the orrery for yourself.',
  ),
  hand(
    'Alda',
    'Spinner',
    4,
    1.2,
    [5, 19],
    [
      [67.62, 23.8, 6, E],
      [66.72, 25.9, 5, S],
      [67.19, 29.28, 6, E],
      [68.24, 27.26, 3, N],
    ],
    'A spindle from the high passes can spin a thread fine enough to slip through a keyhole.',
    'At the Silk House we knot the thread around a brass pin. Linnet knows which locks will open for it.',
  ),
  hand(
    'Roth',
    'Night watch',
    5,
    1.51,
    null,
    [
      [87.26, 18.76, 3, S],
      [86.65, 14.24, 3, N],
      [87.32, 10, 5.8, W],
      [85.21, 16.72, 6, W],
      [85.5, 18.65, 3, S],
    ],
    'No one passes my post after midnight. Yet I keep finding footprints from the furnace all the way to the well.',
    'Bram knows what sleeps under the forge. I make a point of buying every buckle from his workshop.',
  ),
  hand(
    'Nial',
    'Weighmaster',
    5,
    1.29,
    [6, 20],
    [
      [61.08, 19.01, 5, W],
      [60.1, 21.1, 7, S],
      [62.6, 22.62, 5, E],
      [64.66, 22.47, 5, E],
      [62.72, 21.89, 3, N],
      [61.3, 21.92, 1.9, N],
    ],
    'Every crate arrives lighter than when it left. I started weighing the shadows as well.',
    'There’s a set of honest scales at the Brass Workshop. Bram made them when the old king still paid in silver.',
  ),
  hand(
    'Bess',
    'Fletcher',
    4,
    1.46,
    [5.5, 21],
    [
      [58, 11.21, 8, S],
      [56.98, 6.38, 3, N],
      [60.01, 8.24, 4, E],
      [60.21, 11.58, 3, S],
    ],
    'I bind my arrowheads with spider silk. It holds in the wet and shines like dew in torchlight.',
    'Find Linnet on Weavers’ Walk. The good thread hangs in the room behind her front door.',
  ),
  hand(
    'Ulric',
    'Instrument maker',
    1,
    1.18,
    [6.5, 23],
    [
      [77.74, 38.27, 8, E],
      [74.26, 38.67, 2, S],
      [70.19, 37.16, 4, E],
      [70, 34, 8, E],
      [72.82, 36.69, 5, E],
    ],
    'I tuned the brass rings of the orrery to sound a chord at dawn. The high note has gone missing.',
    'I should ask Soren about the instrument above the chart room. Maybe the two instruments have been singing to each other.',
  ),
]

function route({ speed, path }, i) {
  let total = 0
  const legs = path.map(([x, z, pause, look], j) => {
    const [X, Z] = path[(j + 1) % path.length]
    const dx = X - x,
      dz = Z - z,
      length = Math.hypot(dx, dz)
    const angle = Math.atan2(dx, dz)
    const start = total
    const duration = length / speed + 0.38
    total += pause + duration
    return { start, end: total, pause, look, x, z, dx, dz, length, angle, duration }
  })
  return (time) => {
    const t = (time + i * 23.659 + 0.81) % total
    const l = legs.find((leg) => t < leg.end)
    const d = t - l.start - l.pause
    if (d <= 0)
      return { x: l.x, z: l.z, angle: l.look, velocity: 0, work: Math.min(1, -d * 2, (d + l.pause) * 2) }
    // Trapezoidal velocity profile. Step length matches the distance on
    // the ground, even through the short approach to a market stall.
    const ramp = 0.38
    const tail = l.duration - d
    const velocity = speed * Math.min(1, d / ramp, tail / ramp)
    const pos =
      d < ramp
        ? (d * d) / (2 * ramp)
        : tail < ramp
          ? l.duration - ramp - (tail * tail) / (2 * ramp)
          : d - ramp / 2
    const f = (speed * pos) / l.length
    return { x: l.x + l.dx * f, z: l.z + l.dz * f, angle: l.angle, velocity, work: 0 }
  }
}
const routes = workers.map(route)
export function workerPosition(i, t) {
  const hour = solarHour({ time: t })
  const { shift } = workers[i]
  const p = routes[i](t)
  const left = shift ? Math.min(hour - shift[0], shift[1] - hour) : 1
  p.resting = left <= 0
  p.fade = Math.round(5 * Math.max(0, 1 - left * 9))
  p.talking = p.work > 0.4 && sinWave(t, i) > 0.42
  return p
}
const sinWave = (t, i) => Math.sin(t * 1.41 + i) * 0.43 + Math.cos(t * 0.72 + i) * 0.57
