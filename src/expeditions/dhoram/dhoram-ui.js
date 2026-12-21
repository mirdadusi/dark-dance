import { bells, dhoramZone, dhoramRegion, stormAt, exposed } from './dhoram-plan.js'
import {
  nearBell,
  dhoramAction,
  dhoramCommand,
  dhoramFight,
  dhoramRewards,
  inDhoramArena,
  pitches,
} from './dhoram.js'
import { travelBook, routeList } from '../expedition-book.js'

const chapters = [
  [
    'The Unstruck Bell',
    'Sada’s signal lantern',
    'The miners swear no one struck that bell. Yet I felt its note in the glass all the way across the desert.',
    'Fit the prism here. Follow the bright cable to its release. On each bridge, the covered edges shelter you from lightning.',
  ],
  [
    'The Hanging Choir',
    'Sada’s signal lantern',
    'Listen between the notes. When the echo stops, you have four heartbeats to strike.',
    'Ring low in the west, high in the east, then low again. Attack the Cantor in the silence. If the floor swings, run west to the hinged wall.',
  ],
  [
    'The Cistern Key',
    'Torven’s tuning fork',
    'I dropped the fork into the cistern to silence it. Three notes came back up through the stones.',
    'Recover the fork at Garn Hold to power the lifts. Play low, high, low at the tuning frame. A wrong note restarts the phrase.',
  ],
  [
    'Black Crucible',
    'Torven’s tuning fork',
    'We cast one bell from two moulds. There was a flaw in the iron where the halves met. Strike there.',
    'Vent in the east, quench in the west, then vent again. Strike Inara as the steel cools. Stand on a control pad to avoid the white seams.',
  ],
]
const stages = [
  [1, 'Light Sada’s prism'],
  [2, 'Release the bright cable'],
  [3, 'Enter the Hanging Choir'],
  [8, 'Search the rain cistern'],
  [9, 'Match Torven’s pitch'],
  [10, 'Enter Black Crucible'],
]
const phaseCues = {
  low: [6, 'Ring low · west'],
  high: [7, 'Answer high · east'],
  echo: [6, 'Echo low · west'],
  vent: [14, 'Vent the bed · east'],
  quench: [13, 'Quench · west'],
  steam: [14, 'Vent again · east'],
}
const chapter = (q) => (q < 2 ? 0 : q === 2 ? 1 : q < 5 ? 2 : 3)
const stop = (p) => bells.findIndex((v) => nearBell(p, v.i))
const until = (t) => Math.max(0, Math.ceil(t)) + 's'
const spans = ['South', 'Middle', 'North']

export function ironTask(w, p) {
  const z = dhoramZone(p.x),
    q = p.dhoramQuest
  const go = (i, hint, name = chapters[chapter(q)][0]) => ({ i, hint, name })
  if (!z) {
    if (q < 6) return go(...stages[q])
    const label = q === 6 ? 'The last journey' : 'Bell restored'
    return p.z < 0
      ? go(16, 'Lift to Karstwatch', label)
      : go(0, q === 6 ? 'Take the clapper to Veyra' : 'Return to Veyra', label)
  }
  const choir = z === 1,
    f = dhoramFight(w, z),
    altar = choir ? 5 : 12
  if (!f.fighting) {
    if (q >= (choir ? 3 : 6)) return go(altar - 1, bells[altar - 1].name, 'Cleared')
    if (f.until > w.time) return go(altar, 'Resting · ' + until(f.until - w.time))
    return go(altar, choir ? 'Call the Cantor at the organ' : 'Call Inara at the casting bed')
  }
  if (!inDhoramArena(p, z)) return go(altar, 'Join the fight')
  const { phase, remaining, duo, first } = f
  const timer = ' · ' + until(remaining)
  if (phase === 'strike')
    return go(
      altar,
      (choir ? 'Strike the Cantor' : 'Strike Inara') + timer,
      choir ? 'Silence' : 'Cooled iron',
    )
  if (phase === 'warning')
    return go(
      choir ? 6 : 14,
      (choir ? 'Run west' : 'Stand on either pad') + timer,
      choir ? 'Swinging gallery' : 'Steam vents',
    )
  if (phase === 'rest')
    return go(choir ? 6 : 14, (f.unassisted ? 'Extra lever ready' : 'Get into position') + timer, 'Recovery')
  const [station, hint] = phaseCues[phase]
  const answer = phase === 'high' || phase === 'quench'
  if (answer && duo && first === p.id) return go(choir ? 6 : 14, 'Partner answers' + timer, 'Hold position')
  if (answer && !duo && nearBell(p, choir ? 6 : 14))
    return go(choir ? 6 : 14, 'Use the solo lever' + timer, 'Solo')
  return go(station, hint + timer, duo ? 'Duet' : 'Solo')
}
export function ironObjective(w, p) {
  const goal = ironTask(w, p)
  if (!dhoramZone(p.x)) {
    const a = stormAt(w.time)
    if (Math.abs(p.z - a.z) <= 31 && a.remaining <= 10) {
      const inArc = exposed(p, a.index)
      return [
        spans[a.index] + ' span · ' + until(a.remaining),
        inArc ? 'Run to either edge' : 'Keep to the covered walk',
      ]
    }
  }
  return [goal.name, goal.hint]
}
const gates = [0, 3, 4, 10, 11, 15, 16]
export function ironPrompt(w, p) {
  const i = stop(p)
  if (i < 0) return
  const label = dhoramAction(w, p, i)
  if (label) return [[1, 8, 9].includes(i) ? 'resonance' : dhoramCommand(w, i), label]
  if ([1, 2, 3, 8, 9, 10, 15, 16].includes(i)) return ['resonance', 'Read the bell ledger']
}
export const ironSpeaker = (p) => (p.dhoramQuest < 3 ? 'sada' : 'torven')
function tuningFrame(p) {
  const phrase = pitches
    .map(
      (note, index) =>
        '<span class="' +
        (index < p.tuning ? 'struck' : index === p.tuning ? 'next' : '') +
        '">' +
        (note === 17 ? 'Low' : 'High') +
        '</span>',
    )
    .join('')
  return (
    '<section class="fork" aria-label="Tuning frame"><div aria-live="polite">' +
    phrase +
    '</div><button class="framed" data-do="bell:17">Low</button><button class="framed" data-do="bell:18">High</button></section>'
  )
}
export function ironBook(w, p) {
  const i = stop(p),
    q = p.dhoramQuest,
    n = chapter(q)
  let [title, speaker, dialogue, hint] = chapters[n]
  if (n === 1 || n === 3)
    hint += ' Split the first two cues with a partner. Alone, use the same pad three times.'
  if (q >= 6) {
    dialogue = 'The last stroke is yours. Carry the clapper back across the gorge and listen to what follows.'
    hint =
      q === 6
        ? 'Ride to Karstwatch and take the freight cage to Veyra.'
        : 'The clapper is home. You can challenge both guardians again.'
  }
  const label = i >= 0 && dhoramAction(w, p, i)
  return travelBook(p, {
    style: 'iron',
    speaker,
    continent: 'Dhoram',
    chapter: n,
    chapters: 4,
    title,
    dialogue,
    hint,
    reward: dhoramRewards[n],
    claimed: q >= 6 ? 'All four rewards claimed' : null,
    action: label && i !== 9 && !(p.combat > 0 && gates.includes(i)) ? [dhoramCommand(w, i), label] : null,
    controls: i === 9 && q === 4 ? tuningFrame(p) : undefined,
    goal: ironTask(w, p),
  })
}
export function ironRoutes(w, p) {
  return routeList(w, p, {
    zone: dhoramZone(p.x),
    points: bells,
    goal: ironTask(w, p),
    near: nearBell,
    prompt: ironPrompt,
    guide: 'bell',
    gates,
    action: 'resonance',
    label: dhoramRegion(p) + ' · Bell ledger',
    style: 'iron',
    attribute: 'bell',
    status(i) {
      return [
        { 1: 1, 2: 2, 3: 3, 8: 4, 9: 5, 10: 6 }[i] <= p.dhoramQuest,
        [15, 16].includes(i) && p.dhoramQuest < 4 ? ' · Unpowered' : '',
      ]
    },
  })
}
export function ironSignature(w, p) {
  const z = dhoramZone(p.x),
    f = z ? dhoramFight(w, z) : null
  return [z, p.dhoramQuest, p.tuning, stop(p), Boolean(p.combat), f?.nonce, f?.until > w.time].join()
}
export function ironUpdate(w, p, put) {
  const s = stormAt(w.time)
  const danger = exposed(p, s.index) && s.warning
  put(
    '#ironHint',
    dhoramZone(p.x)
      ? ironTask(w, p).hint
      : (danger ? 'Move to cover · ' : spans[s.index] + ' bridge · Lightning in ') + until(s.remaining),
  )
}
