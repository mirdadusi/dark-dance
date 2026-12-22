import { atTarnholt } from '../mireth/mireth.js'
import { lines, avaraZone, avaraRegion, windAt } from './avara-plan.js'
import { nearLine, avaraAction, avaraCommand, avaraFight, avaraRewards, inAvaraArena } from './avara.js'
import { travelBook, routeList } from '../expedition-book.js'
import { rigging } from './avara-rigging.js'

const chapters = [
  [
    'Against the Wind',
    'All night the missing bell has been ringing beneath the grass. I felt it through the soles of my boots.',
    'Read Yrsa’s chart, then tie the rope pulling west at the winch. It lowers the prison stair.',
  ],
  [
    'The Last Prisoner',
    'The last cage is empty, save for a coat. The clapper sewn into its hem is heavy enough to bring the prison down.',
    'Lower the cage on the left. Set the brake on the right. Strike for five seconds. Dodge the chain and shelter at either winch.',
  ],
  [
    'The Silent Loom',
    'Bring me the iron tongue. I can make the bell speak through the sails.',
    'Fit the clapper at the loom in Tarnholt. Pluck the lines from fewest knots to most.',
  ],
  [
    'Soundings in Air',
    'She rings for the ship beneath her feet. Level the deck and you’ll hear the forest answer.',
    'Haul starboard then port twice. Strike for five seconds. Stay on the centre keel between the waves.',
  ],
]
const goals = [
  [1, 'Read Yrsa’s chart'],
  [2, 'Tie the contrary line'],
  [3, 'Enter the Sky Gaol'],
  [8, 'Mount the clapper at Tarnholt'],
  [9, 'Pluck the lines'],
  [10, 'Enter the Basilica'],
  [17, 'Trace the drowned forest'],
  [8, 'Register the tracing at the loom'],
]
const cues = {
  lower: [6, 'Lower cage · west'],
  brake: [7, 'Set brake · east'],
  starboard: [14, 'Haul starboard · east'],
  port: [13, 'Haul port · west'],
  starboardAgain: [14, 'Again · starboard'],
  portAgain: [13, 'Again · port'],
}
const gates = [0, 3, 4, 10, 11, 15, 16, 18, 19]
const stop = (p) => lines.findIndex((pt) => nearLine(p, pt.i))
const chapter = (q) => (q < 2 ? 0 : q === 2 ? 1 : q < 5 ? 2 : 3)
const seconds = (t) => Math.max(0, Math.ceil(t)) + 's'

export function windClock(time) {
  const wind = windAt(time)
  return (
    (wind.gust ? 'Ride open · ' : wind.warning ? 'White pennants · lift in ' : 'Pennants turn in ') +
    seconds(wind.remaining)
  )
}
export function windTask(w, p) {
  const z = avaraZone(p.x),
    q = p.avaraQuest
  const go = (i, hint, name = chapters[chapter(q)][0]) => ({ i, hint, name })
  if (!z) {
    if (p.gust) return go(p.gust > 0 ? 19 : 18, 'Landing in ' + seconds(Math.abs(p.gust)), 'Above the ravine')
    if (p.othrysQuest === 7) return q>=4 && p.z<0 ? go(16,'Sail car to Kestrel Rise','Return to Halion') : go(0,'Kite ferry to Halion','Return to Halion')
    if (q >= 8)
      return p.z < 0
        ? go(16, 'Sail car to Kestrel Rise', 'Channel charted')
        : go(0, 'Kite ferry to Halion', 'Channel charted')
    if (q >= 4 && p.z > 0) return go(15, 'Sail car to Tarnholt')
    if (q < 3 && p.z < 0 && windAt(w.time).gust) return go(19, 'Ride the southbound gust')
    if (q === 3 && p.z > 42 && p.z < 145 && windAt(w.time).gust) return go(18, 'Ride the northbound gust')
    return go(...goals[q])
  }
  const prison = z === 1,
    f = avaraFight(w, z),
    altar = prison ? 5 : 12,
    lead = prison ? 6 : 14
  if (!f.fighting) {
    if (q >= (prison ? 3 : 6)) return go(altar - 1, lines[altar - 1].name, 'Cleared')
    if (f.until > w.time) return go(altar, 'Resting · ' + seconds(f.until - w.time))
    if (p.drill)
      return go(
        prison ? 21 : p.drill === 2 ? 23 : 22,
        prison ? 'Try the brake' : p.drill === 2 ? 'Haul starboard' : 'Haul port',
        'Practice',
      )
    return go(altar, prison ? 'Awaken Varro' : 'Awaken Vesper')
  }
  if (!inAvaraArena(p, z)) return go(altar, 'Join the crew')
  const left = ' · ' + seconds(f.remaining)
  if (f.phase === 'strike')
    return go(
      altar,
      (prison ? 'Dodge the chain' : 'Hold the centre keel') + left,
      prison ? 'Strike Varro' : 'Strike Vesper',
    )
  if (f.phase === 'warning')
    return go(
      prison ? 6 : 12,
      (prison ? 'Shelter at either winch' : 'Stand on the centre keel') + left,
      'Take cover',
    )
  if (f.phase === 'rest')
    return go(lead, (f.unassisted ? 'Solo lever ready' : 'Take position') + left, 'Recovery')
  const [station, hint] = cues[f.phase]
  if (station !== lead) {
    if (f.duo && f.first === p.id) return go(lead, 'Partner answers' + left, 'Hold position')
    if (!f.duo && nearLine(p, lead)) return go(lead, 'Use the solo lever' + left, 'Solo')
  }
  return go(station, hint + left, f.duo ? 'Duet' : 'Solo')
}

export function windObjective(w, p) {
  if (atTarnholt(p)) return ['Mireth · Lv. 50–55', 'Reed barge to Iverfen']
  const goal = windTask(w, p)
  if (!p.gust && [18, 19].includes(stop(p))) return ['The Ravine', windClock(w.time)]
  return [goal.name, goal.hint]
}
export function windPrompt(w, p) {
  if (atTarnholt(p)) return ['rush:0', 'Board the reed barge to Mireth']
  if (p.gust) return
  const i = stop(p)
  if (i < 0) return
  const text = avaraAction(w, p, i)
  if (text) return [[1, 2, 8, 9, 17].includes(i) ? 'spindle' : avaraCommand(w, i), text]
  if (i === 18 || i === 19) return ['spindle', 'Check the wind']
  if ([1, 2, 3, 8, 9, 10, 15, 16, 17].includes(i)) return ['spindle', 'Read the Wind Ledger']
}
export const windSpeaker = (p) => (p.avaraQuest < 3 ? 'yrsa' : 'weaver')

export function windBook(w, p) {
  const q = p.avaraQuest,
    n = chapter(q),
    i = stop(p)
  let [title, dialogue, hint] = chapters[n]
  const label = i >= 0 && avaraAction(w, p, i)
  let controls
  if (q === 2 || q === 5) hint += ' Trade every second cue. Alone, play both at the first control.'
  if (q === 1 && i === 2) {
    title = 'The west winch'
    dialogue = 'Watch the tug of each pennant.'
    hint = 'Choose the line that pulls against the other three.'
    controls = rigging(false, 0)
  }
  if (q === 4 && i === 9) {
    title = 'The knotted lines'
    dialogue = 'The fewest knots sing first.'
    hint = 'Pluck all three in order. A slip restarts the phrase.'
    controls = rigging(true, p.knots)
  }
  if (q >= 6) {
    title = q === 8 ? 'A Bell in the Grass' : 'The forest below'
    dialogue =
      q === 8
        ? 'I’ve marked the channel. Find the reed barge by the green lamps in Tarnholt.'
        : 'The threads are roots. Follow them through the cloth and you can see the streets of Mireth.'
    hint =
      q === 6
        ? 'Take a tracing on the sail bridge outside the Basilica.'
        : q === 7
        ? 'Register the tracing at the loom in Tarnholt.'
        : 'Sail to Iverfen from the reed pier. Both wardens can be challenged again.'
  }
  if (i === 18 || i === 19) {
    title = 'Above the ravine'
    dialogue = 'The pennants fly white ten seconds before the lift.'
    hint = 'Ride during the thirty-second gust, or walk the covered road below.'
  }
  return travelBook(p, {
    style: 'wind',
    speaker: q < 3 ? 'Yrsa · Navigator' : 'Linnet · Weaver',
    continent: 'Avara',
    chapter: n,
    chapters: 4,
    title,
    dialogue,
    hint,
    reward: avaraRewards[n],
    claimed: q >= 6 ? 'Four chapters claimed' : null,
    action: label && !controls && !(p.combat > 0 && gates.includes(i)) ? [avaraCommand(w, i), label] : null,
    controls,
    goal: windTask(w, p),
  })
}

export function windRoutes(w, p) {
  const zone = avaraZone(p.x)
  const wind = windAt(w.time)
  return routeList(w, p, {
    zone,
    points: lines,
    goal: windTask(w, p),
    near: nearLine,
    prompt: windPrompt,
    guide: 'line',
    gates,
    action: 'spindle',
    label: avaraRegion(p) + ' · Wind Ledger',
    style: 'wind',
    attribute: 'line',
    connecting: zone
      ? ''
      : '<small id="windClock" data-wind="' +
        (wind.gust ? 'open' : wind.warning ? 'warning' : 'still') +
        '">' +
        windClock(w.time) +
        `</small><button class="rushCross" data-do="${
          atTarnholt(p) ? 'rush:0' : 'guide:line' + lines.length
        }" ${p.combat > 0 ? 'disabled' : ''}>
        ${atTarnholt(p) ? 'Board for Mireth' : 'Mireth · Lv. 50–55'}
        <small>${
          atTarnholt(p) ? 'Free reed barge to Iverfen' : 'Walk to the reed barge in Tarnholt →'
        }</small></button>`,
    status(i) {
      const done = ({ 1: 1, 2: 2, 3: 3, 8: 4, 9: 5, 10: 6, 17: 7 }[i] ?? Infinity) <= p.avaraQuest
      const locked = ({ 3: 2, 10: 5, 15: 4, 16: 4 }[i] ?? 0) > p.avaraQuest
      const meters = Math.round(Math.hypot(lines[i].x - p.x, lines[i].z - p.z))
      return [done, locked ? ' · Sealed' : meters >= 40 ? ' · ' + meters + ' m' : '']
    },
  })
}
export function windSignature(w, p) {
  const z = avaraZone(p.x),
    f = z ? avaraFight(w, z) : null,
    wind = windAt(w.time)
  return [
    z,
    p.avaraQuest,
    atTarnholt(p),
    p.knots,
    p.drill,
    stop(p),
    Boolean(p.gust),
    Boolean(p.combat),
    f?.nonce,
    f?.until > w.time,
    wind.warning,
    wind.gust,
  ].join()
}
export function windUpdate(w, p, put) {
  put('#windHint', windTask(w, p).hint)
  if (!avaraZone(p.x)) put('#windClock', windClock(w.time))
}
