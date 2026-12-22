import { stations, starfallAt, othrysRegion, othrysZone } from './othrys-plan.js'
import {
  nearStation,
  othrysAction,
  othrysCommand,
  othrysFight,
  othrysRewards,
  inOthrysArena,
} from './othrys.js'
import { travelBook, routeList } from '../expedition-book.js'
import { scale, tracing } from './othrys-instruments.js'

const chapters = [
  [
    'The Weight of a Star',
    'When a star falls here the dust goes up first. My father could tell its weight from the height of the dust.',
    'Read the scale by the station. Match the seed with the three loose stones.',
  ],
  [
    'Two Faces of Iron',
    'I struck the first side once. The hammer came down on the place where I had been standing.',
    'Stamp, turn the die and stamp again. Dodge under a rib before Inara strikes. Her guard opens for five seconds.',
  ],
  [
    'The Missing Tooth',
    'The shadows were right. I drew the wheel from this roof and the shadow from the street. Look at the two stars in the north.',
    'Mount the finished pin at the gauge to start the express. Match the two tracings beneath the wheel.',
  ],
  [
    'The Last Turn',
    'The last man who wound this wheel heard his own name in the chain. He let go. I’ve held the lock ever since.',
    'Wind each chain and catch its lock, from the outside in. Step through the break in the spoke. Strike Kharon for six seconds.',
  ],
]
const goals = [
  [1, 'Read Bram’s scale'],
  [2, 'Weigh the iron seed'],
  [3, 'Take the forge lift'],
  [8, 'Mount the finished pin'],
  [9, 'Match the northern stars'],
  [10, 'Descend the crater stair'],
  [17, 'Copy the fixed sky'],
]
const signals = {
  stamp: [6, 'Stamp · west'],
  turn: [7, 'Turn die · east'],
  stampAgain: [6, 'Stamp reverse · west'],
  wind: [13, 'Wind outer · west'],
  lock: [14, 'Lock outer · east'],
  windMiddle: [13, 'Wind middle · west'],
  lockMiddle: [14, 'Lock middle · east'],
  windInner: [13, 'Wind inner · west'],
  lockInner: [14, 'Lock inner · east'],
}
const gates = [0, 3, 4, 10, 11, 15, 16]
const encounter = (q) => (q < 2 ? 0 : q === 2 ? 1 : q < 5 ? 2 : 3)
const stop = (p) => stations.findIndex((r) => r.zone >= 0 && nearStation(p, r.i))
const seconds = (t) => Math.max(0, Math.ceil(t)) + 's'
export function ridgeClock(time) {
  const f = starfallAt(time)
  return (
    (f.warning ? 'Dust rising · starfall in ' : f.falling ? 'Starfall · clears in ' : 'Dust rises in ') +
    seconds(f.remaining)
  )
}
export function ridgeTask(w, p) {
  const z = othrysZone(p.x),
    q = p.othrysQuest
  const aim = (i, hint, name = chapters[encounter(q)][0]) => ({ i, hint, name })
  if (!z) {
    if (q >= 7) {
      const title = q === 7 ? 'Return to Halion' : 'Sky restored'
      return p.z < 190 ? aim(16, 'Express to Chalkhaven', title) : aim(0, 'Cliff railway to Yewbridge', title)
    }
    if (q >= 4 && p.z > 190) return aim(15, 'Express to Redwatch')
    return aim(...goals[q])
  }
  const f = othrysFight(w, z),
    forge = z === 1,
    altar = forge ? 5 : 12,
    lead = altar + 1
  if (!f.fighting) {
    if (q >= (forge ? 3 : 6)) return aim(altar - 1, stations[altar - 1].name, 'Cleared')
    if (f.until > w.time) return aim(altar, 'Resting · ' + seconds(f.until - w.time))
    if (p.drill) {
      const i = (forge ? 20 : 22) + (p.drill % 2)
      return aim(i, stations[i].name, 'Practice')
    }
    return aim(altar, forge ? 'Awaken Inara' : 'Awaken Kharon')
  }
  if (!inOthrysArena(p, z)) return aim(altar, 'Join the fight')
  const timer = ' · ' + seconds(f.remaining)
  if (f.phase === 'strike')
    return aim(
      altar,
      (forge ? 'Dodge the hammer' : 'Step through the gap') + timer,
      forge ? 'Strike Inara' : 'Strike Kharon',
    )
  if (f.phase === 'warning')
    return aim(
      forge ? (p.x < stations[5].x ? 6 : 7) : 12,
      (forge ? 'Stand under a rib' : 'Find the break') + timer,
      'Take cover',
    )
  if (f.phase === 'rest')
    return aim(lead, (f.unassisted ? 'Solo lever ready' : 'Take position') + timer, 'Recovery')
  const [station, hint] = signals[f.phase]
  if (station !== lead) {
    if (f.duo && f.first === p.id) return aim(lead, 'Partner answers' + timer, 'Hold position')
    if (!f.duo && nearStation(p, lead)) return aim(lead, 'Use the solo lever' + timer, 'Solo')
  }
  return aim(station, hint + timer, f.duo ? 'Duet' : 'Solo')
}
export function ridgePrompt(w, p) {
  const i = stop(p)
  if (i < 0) return
  const label = othrysAction(w, p, i)
  if (label) return [[1, 2, 8, 9, 17].includes(i) ? 'astrolabe' : othrysCommand(w, i), label]
  if (stations[i].zone === 0) return ['astrolabe', 'Read the railway chart']
}
export function ridgeObjective(w, p) {
  const task = ridgeTask(w, p)
  if (!othrysZone(p.x)) {
    const s = starfallAt(w.time)
    if (s.falling || s.warning)
      return [
        s.falling ? 'Starfall · ' + seconds(s.remaining) : 'Dust rising · ' + seconds(s.remaining),
        p.x < stations[0].x - 8 ? 'Stay in the west gallery' : 'Shelter in the west gallery',
      ]
  }
  return [task.name, task.hint]
}
export const ridgeSpeaker = (p) => (p.othrysQuest < 3 ? 'armorer' : 'astronomer')
export function ridgeBook(w, p) {
  const q = p.othrysQuest,
    n = encounter(q),
    i = stop(p),
    label = i >= 0 && othrysAction(w, p, i)
  let [title, dialogue, hint] = chapters[n]
  if (q === 1) {
    dialogue = 'The seed weighs five marks. Which stones will level the beam?'
    hint = i === 2 ? 'Touch a stone to add it or lift it off.' : 'Find the weighing stones across the square.'
  }
  if (q === 2 || q === 5) hint += ' With a partner, take turns. Alone, use the west handle again.'
  if (q === 4) {
    title = 'Soren’s tracing'
    dialogue =
      'One chart is cut from brass. One is drawn on glass. Find the place where both pairs of stars become one.'
    hint =
      i === 9
        ? 'Choose the tracing that puts the pin in the missing tooth.'
        : 'Find the broken wheel in Redwatch.'
  }
  if (q >= 6) {
    title = q === 8 ? 'A Nail for the Sky' : 'The corrected sky'
    dialogue =
      q === 8
        ? 'The two holes coincide. For the first time in my life I can set a clock by the moon.'
        : 'Hold the page to the stars. Take their impressions back to the woman who drew the first sky.'
    hint =
      q === 6
        ? 'Set the pin in the axle and copy the sky outside the Broken Axis.'
        : 'Take the express south and the railway to Yewbridge. Return through Tarnholt and Kestrel Rise to Yrsa’s chart in Halion.'
    if (q === 8) hint = 'Both dungeons remain open. Join another party or return by express.'
  }
  if (i === 18) {
    title = 'The covered gallery'
    dialogue = 'Hear that sound? The roof still remembers every star that struck it.'
    hint =
      'Choose your next stop from this side to keep to the west gallery. A falling star marks its impact for three seconds.'
  }
  return travelBook(p, {
    style: 'ridge',
    speaker: q < 3 ? 'Bram · Founder' : 'Soren · Astronomer',
    continent: 'Othrys',
    chapter: n,
    chapters: 4,
    title,
    dialogue,
    hint,
    reward: othrysRewards[n],
    claimed: q >= 6 ? 'Four chapters claimed' : null,
    action: label && !(p.combat > 0 && gates.includes(i)) ? [othrysCommand(w, i), label] : null,
    controls: q === 1 && i === 2 ? scale(p.weights) : q === 4 && i === 9 ? tracing() : null,
    goal: ridgeTask(w, p),
  })
}
export function ridgeRoutes(w, p) {
  const zone = othrysZone(p.x),
    q = p.othrysQuest
  return routeList(w, p, {
    zone,
    points: stations,
    goal: ridgeTask(w, p),
    near: nearStation,
    prompt: ridgePrompt,
    guide: 'cog',
    gates,
    action: 'astrolabe',
    label: othrysRegion(p) + ' · Railway chart',
    style: 'ridge',
    attribute: 'cog',
    connecting: zone ? '' : '<small id="ridgeClock">' + ridgeClock(w.time) + '</small>',
    status(i) {
      const done = q >= ({ 1: 1, 2: 2, 3: 3, 8: 4, 9: 5, 10: 6, 17: 7 }[i] ?? Infinity)
      const locked = q < ({ 3: 2, 10: 5, 15: 4, 16: 4 }[i] ?? 0)
      const d = Math.round(Math.hypot(stations[i].x - p.x, stations[i].z - p.z))
      return [done, locked ? ' · Sealed' : d >= 40 ? ' · ' + d + ' m' : '']
    },
  })
}
export function ridgeSignature(w, p) {
  const z = othrysZone(p.x),
    f = z ? othrysFight(w, z) : null
  return [
    z,
    p.othrysQuest,
    p.weights,
    p.drill,
    stop(p),
    Boolean(p.combat),
    f?.nonce,
    f?.until > w.time,
  ].join()
}
export function ridgeUpdate(w, p, put) {
  put('#ridgeHint', ridgeTask(w, p).hint)
  if (!othrysZone(p.x)) put('#ridgeClock', ridgeClock(w.time))
}
