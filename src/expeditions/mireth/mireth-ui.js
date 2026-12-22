import { atYewbridge } from '../othrys/othrys.js'
import { roots, fogAt, mirethRegion, mirethZone } from './mireth-plan.js'
import { nearRoot, mirethAction, mirethCommand, mirethFight, mirethRewards, inMirethArena } from './mireth.js'
import { travelBook, routeList } from '../expedition-book.js'
import { graft, lights } from './mireth-graft.js'

const chapters = [
  [
    'A Map of Roots',
    'The ink runs where the streets once crossed. Hold the tracing to the water. Do you see two windows in the paper?',
    'Read Iona’s register. Light the lamps at the mill and ferry steps in either order.',
  ],
  [
    'One True Reflection',
    'She planted two orchards. Only one could grow a root.',
    'Raise the lamp, draw the veil, then raise the lamp again. Strike for four seconds. Step across the path of the reflected bolt.',
  ],
  [
    'The Hollow Fruit',
    'I made this seed for a railway. I never thought I’d see it grow.',
    'Open the pear at Bram’s bench. Match the shape of the seed to the scar on the oldest tree.',
  ],
  [
    'Iron in the Sap',
    'Every spring the king feeds a little more of himself to the orchard. Tonight it has reached his throne.',
    'Cut and bind twice. Strike for six seconds and step out of the sap. Shelter on either raised bed.',
  ],
]
const goals = [
  [1, 'Read the street register'],
  [18, 'Light the ferry steps'],
  [3, 'Descend to the Grove'],
  [8, 'Open the pear in Yewbridge'],
  [9, 'Find the scar on the oldest tree'],
  [10, 'Enter the Royal Nursery'],
  [17, 'Lift the throne seed'],
  [19, 'Set the rail switch in Yewbridge'],
]
const signals = {
  lamp: [6, 'Raise lamp · west'],
  veil: [7, 'Draw veil · east'],
  lampAgain: [6, 'Raise the lamp again'],
  cut: [13, 'Cut root · west'],
  bind: [14, 'Bind graft · east'],
  cutAgain: [13, 'Cut the second root'],
  bindAgain: [14, 'Bind the second graft'],
}
const gates = [0, 3, 4, 10, 11, 15, 16]
const encounter = (q) => (q < 2 ? 0 : q === 2 ? 1 : q < 5 ? 2 : 3)
const stop = (p) => roots.findIndex((r) => nearRoot(p, r.i))
const seconds = (t) => Math.max(0, Math.ceil(t)) + 's'
export function orchardClock(time) {
  const f = fogAt(time)
  return (
    (f.warning ? 'Falling spores · fog in ' : f.fog ? 'Spore fog · clears in ' : 'Spore fall in ') +
    seconds(f.remaining)
  )
}
export function orchardTask(w, p) {
  const zone = mirethZone(p.x),
    q = p.mirethQuest
  const aim = (i, hint, name = chapters[encounter(q)][0]) => ({ i, hint, name })
  if (!zone) {
    if (p.othrysQuest === 7)
      return q >= 4 && p.z < 0
        ? aim(16, 'Hand ferry to Iverfen', 'Return to Halion')
        : aim(0, 'Reed barge to Tarnholt', 'Return to Halion')
    if (q === 8)
      return p.z < 0
        ? aim(16, 'Hand ferry to Iverfen', 'Rail restored')
        : aim(0, 'Reed barge to Tarnholt', 'Rail restored')
    if (q >= 4 && p.z > 0) return aim(15, 'Hand ferry to Yewbridge')
    if (q === 1 && p.lamps & 2) return aim(2, 'Light the mill lamp')
    return aim(...goals[q])
  }
  const f = mirethFight(w, zone),
    grove = zone === 1,
    altar = grove ? 5 : 12,
    lead = altar + 1
  if (!f.fighting) {
    if (q >= (grove ? 3 : 6)) return aim(altar - 1, roots[altar - 1].name, 'Cleared')
    if (f.until > w.time) return aim(altar, 'Resting · ' + seconds(f.until - w.time))
    if (p.drill) {
      const i = (grove ? 20 : 22) + (p.drill % 2)
      return aim(i, roots[i].name, 'Practice')
    }
    return aim(altar, grove ? 'Awaken Liora' : 'Awaken Orren')
  }
  if (!inMirethArena(p, zone)) return aim(altar, 'Join the fight')
  const timer = ' · ' + seconds(f.remaining)
  if (f.phase === 'strike')
    return aim(
      altar,
      (grove ? 'Cross your trail' : 'Sidestep the sap') + timer,
      grove ? 'Strike Liora' : 'Strike Orren',
    )
  if (f.phase === 'warning')
    return aim(
      grove ? 6 : p.x < roots[12].x ? 13 : 14,
      (grove ? 'Stand in the rooted pool' : 'Climb onto a dry bed') + timer,
      'Take cover',
    )
  if (f.phase === 'rest')
    return aim(lead, (f.unassisted ? 'Solo lever ready' : 'Take position') + timer, 'Recovery')
  const [station, hint] = signals[f.phase]
  if (station !== lead) {
    if (f.duo && f.first === p.id) return aim(lead, 'Partner answers' + timer, 'Hold position')
    if (!f.duo && nearRoot(p, lead)) return aim(lead, 'Use the solo lever' + timer, 'Solo')
  }
  return aim(station, hint + timer, f.duo ? 'Duet' : 'Solo')
}
export function orchardPrompt(w, p) {
  if (atYewbridge(p)) return ['rail:0', 'Board the cliff railway to Othrys']
  const i = stop(p)
  if (i < 0) return
  const label = mirethAction(w, p, i)
  if (label) return [[1, 2, 8, 9, 17, 18, 19].includes(i) ? 'orchard' : mirethCommand(w, i), label]
  if (roots[i].zone === 0) return ['orchard', 'Read the street register']
}
export function orchardObjective(w, p) {
  if (atYewbridge(p)) return ['Othrys · Lv. 56–61', 'Cliff railway to Chalkhaven']
  const goal = orchardTask(w, p)
  return [goal.name, goal.hint]
}
export const orchardSpeaker = (p) => (p.mirethQuest < 3 ? 'chronicler' : 'armorer')
export function orchardBook(w, p) {
  const q = p.mirethQuest,
    n = encounter(q),
    i = stop(p)
  const label = i >= 0 && mirethAction(w, p, i)
  let [title, dialogue, hint] = chapters[n]
  if (q === 1) {
    dialogue = 'Two names are missing. Give them back their lights and the water will remember the stair.'
    hint = 'The lamps keep their light when you leave.' + lights(p.lamps)
  }
  if (q === 2 || q === 5) hint += ' Trade every second cue. Alone, use the first control again.'
  if (q === 4) {
    title = 'The iron seed'
    dialogue = 'Three straight edges. Three marks in the bark.'
    hint = 'Choose the scar that fits the three sides of the seed.'
  }
  if (q >= 6) {
    title = q === 8 ? 'The Orchard Below' : 'The buried railway'
    dialogue =
      q === 8
        ? 'Listen. The rails are singing all the way up the cliff.'
        : 'Take the pin from the throne and try it in the switch. Gently, now.'
    hint =
      q === 6
        ? 'Lift the seed outside the Nursery.'
        : q === 7
        ? 'Return to the rail switch in Yewbridge.'
        : 'The train to Othrys is waiting on the centre platform in Yewbridge.'
  }
  if (i === 24 || i === 25) {
    title = 'The two walks'
    dialogue = 'In green rain the boughs still breathe.'
    hint =
      'Follow the high leaves east or the lamps west. Choose a destination from this bank to stay on its walk.'
  }
  return travelBook(p, {
    style: 'orchard',
    speaker: q < 3 ? 'Iona · Archivist' : 'Bram · Founder',
    continent: 'Mireth',
    chapter: n,
    chapters: 4,
    title,
    dialogue,
    hint,
    reward: mirethRewards[n],
    claimed: q >= 6 ? 'Four chapters claimed' : null,
    action: label && !(p.combat > 0 && gates.includes(i)) ? [mirethCommand(w, i), label] : null,
    controls: q === 4 && i === 9 ? graft() : null,
    goal: orchardTask(w, p),
  })
}
export function orchardRoutes(w, p) {
  const zone = mirethZone(p.x),
    q = p.mirethQuest
  return routeList(w, p, {
    zone,
    points: roots,
    goal: orchardTask(w, p),
    near: nearRoot,
    prompt: orchardPrompt,
    guide: 'root',
    gates,
    action: 'orchard',
    label: mirethRegion(p) + ' · Street register',
    style: 'orchard',
    attribute: 'root',
    connecting: zone
      ? ''
      : '<small id="mirethClock">' +
        orchardClock(w.time) +
        '</small>' +
        (q === 1 ? lights(p.lamps) : '') +
        `<button class="railCross" data-do="${atYewbridge(p) ? 'rail:0' : 'guide:root' + roots.length}" ${
          p.combat > 0 ? 'disabled' : ''
        }>
          ${atYewbridge(p) ? 'Board for Othrys' : 'Othrys · Lv. 56–61'}
          <small>${
            atYewbridge(p) ? 'Free cliff railway to Chalkhaven' : 'Walk to the train in Yewbridge →'
          }</small>
        </button>`,
    status(i) {
      const done =
        i === 2
          ? p.lamps & 1
          : i === 18
          ? p.lamps & 2
          : q >= ({ 1: 1, 3: 3, 8: 4, 9: 5, 10: 6, 17: 7, 19: 8 }[i] ?? Infinity)
      const locked = q < ({ 3: 2, 10: 5, 15: 4, 16: 4 }[i] ?? 0)
      const d = Math.round(Math.hypot(roots[i].x - p.x, roots[i].z - p.z))
      return [done, locked ? ' · Sealed' : d >= 40 ? ' · ' + d + ' m' : '']
    },
  })
}
export function orchardSignature(w, p) {
  const z = mirethZone(p.x),
    f = z ? mirethFight(w, z) : null
  return [
    z,
    p.mirethQuest,
    p.othrysQuest,
    atYewbridge(p),
    p.lamps,
    p.drill,
    stop(p),
    Boolean(p.combat),
    f?.nonce,
    f?.until > w.time,
  ].join()
}
export function orchardUpdate(w, p, put) {
  put('#orchardHint', orchardTask(w, p).hint)
  if (!mirethZone(p.x)) put('#mirethClock', orchardClock(w.time))
}
