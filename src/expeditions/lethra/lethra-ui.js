import { nearStation } from '../othrys/othrys.js'
import { atHalion } from '../avara/avara.js'
import { dials, lethraZone, lethraRegion, eclipseAt } from './lethra-plan.js'
import { nearDial, lethraAction, lethraCommand, lethraFight, lethraRewards, inLethraArena } from './lethra.js'
import { travelBook, routeList } from '../expedition-book.js'

const chapters = [
  [
    'An Hour Without Stars',
    'At noon I watched my shadow leave me. It crossed the lake alone and climbed the belfry steps.',
    'Read the drowned dial. At the tower, reflect its hour across the line from XII to VI.',
  ],
  [
    'Vault of Parallax',
    'Two masks wait above the split stair. Only one casts a shadow. Read the marks above it backwards.',
    'Moon in the east, then Sun in the west. Attack for four seconds. Shelter at the west lens when the mirrors flare.',
  ],
  [
    'The Brass Meridian',
    'I took a bearing from the highest dome. Even when the sun returns, you can find it on the brass.',
    'Mount the lens in Halion to open the star gates. At the ring, align the needle with the engraved northwest star.',
  ],
  [
    'Crown of Night',
    'I have closed these shutters a thousand times. Tonight something on the other side is holding them open.',
    'Pass shade east, west. Close the shutters east, west. Strike Azra for five seconds. Shelter east during a flare.',
  ],
]
const stages = [
  [1, 'Read the drowned dial'],
  [2, 'Find the missing hour'],
  [3, 'Enter the Vault of Parallax'],
  [8, 'Mount the lens at Halion'],
  [9, 'Set the meridian ring'],
  [10, 'Enter the Crown of Night'],
  [17, 'Align the last shadow'],
]
const chapter = (q) => (q < 2 ? 0 : q === 2 ? 1 : q < 5 ? 2 : 3)
const stop = (p) => dials.findIndex((pt) => nearDial(p, pt.i))
const gates = [0, 3, 4, 10, 11, 15, 16]
const symbols = {
  moon: [7, 'Moon lens · east'],
  sun: [6, 'Sun lens · west'],
  east: [14, 'Cover the east light'],
  west: [13, 'Pass shade west'],
  shutterEast: [14, 'Close east shutter'],
  shutterWest: [13, 'Close west shutter'],
}
const seconds = (t) => Math.max(0, Math.ceil(t)) + 's'
export function lunarTask(w, p) {
  const z = lethraZone(p.x),
    q = p.lethraQuest
  const go = (i, hint, name = chapters[chapter(q)][0]) => ({ i, hint, name })
  if (!z) {
    if (q >= 4 && q < 7 && p.z > 0) return go(15, 'Star gate to Halion')
    if (q < 7) return go(...stages[q])
    const title = q === 7 ? 'The last crossing' : 'The hour restored'
    return p.z < 0
      ? go(16, 'Star gate to Stillglass', title)
      : go(0, q === 7 ? 'Compare the charts in Skallvik' : 'Return to Skallvik', title)
  }
  const vault = z === 1,
    f = lethraFight(w, z),
    altar = vault ? 5 : 12
  if (!f.fighting) {
    if (q >= (vault ? 3 : 6)) return go(altar - 1, dials[altar - 1].name, 'Cleared')
    if (f.until > w.time) return go(altar, 'Resting · ' + seconds(f.until - w.time))
    return go(altar, vault ? 'Awaken the Many-Faced One' : 'Awaken Azra')
  }
  if (!inLethraArena(p, z)) return go(altar, 'Enter the gallery')
  const timer = ' · ' + seconds(f.remaining)
  if (f.phase === 'strike')
    return go(
      altar,
      (vault ? 'Strike the unreflected mask' : 'Strike Azra') + timer,
      vault ? 'One shadow' : 'Total eclipse',
    )
  if (f.phase === 'warning')
    return go(vault ? 6 : 14, (vault ? 'Shelter west' : 'Shelter east') + timer, 'Flare')
  if (f.phase === 'rest')
    return go(vault ? 7 : 14, (f.unassisted ? 'Solo lever ready' : 'Take position') + timer, 'Recovery')
  const [station, hint] = symbols[f.phase]
  const east = vault ? 7 : 14
  if (station !== east) {
    if (f.duo && f.first === p.id) return go(east, 'Partner answers' + timer, 'Hold position')
    if (!f.duo && nearDial(p, east)) return go(east, 'Use the solo lever' + timer, 'Solo')
  }
  return go(station, hint + timer, f.duo ? 'Duet' : 'Solo')
}
export function lunarObjective(w, p) {
  if (p.othrysQuest === 7 && !lethraZone(p.x)) return ['The Last Turn', 'Return the chart to Yrsa in Halion']
  if (atHalion(p)) return ['Avara · Lv. 44–49', 'Kite ferry to Kestrel Rise']
  const goal = lunarTask(w, p)
  return [goal.name, goal.hint]
}
export function lunarPrompt(w, p) {
  if (p.othrysQuest === 7 && nearStation(p, 19)) return ['cog:19', 'Return the chart to Yrsa']
  if (atHalion(p)) return ['kite:0', 'Board the kite ferry to Avara']
  const i = stop(p)
  if (i < 0) return
  const label = lethraAction(w, p, i)
  if (label) return [[1, 2, 8, 9, 17].includes(i) ? 'orrery' : lethraCommand(w, i), label]
  if ([1, 2, 3, 8, 9, 10, 15, 16, 17].includes(i)) return ['orrery', 'Read the lunar charts']
}
export const lunarSpeaker = (p) => (p.lethraQuest < 3 ? 'astronomer' : 'yrsa')

// A single polar drawing for both puzzles. Artwork and text share the same
// state. No canvas hit testing, drag gesture or color perception required.
const bearings = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
function instrument(ring, bearing) {
  const count = ring ? 8 : 12
  const angle = ring ? 45 * bearing : 150
  const marks = Array.from(
    { length: count },
    (_, i) =>
      '<path d="M0 -41v' + (i % (count / 4) ? 5 : 9) + '" transform="rotate(' + (i * 360) / count + ')"/>',
  ).join('')
  const hand =
    '<path d="M-3 3L0 -35L3 3L0 10Z" fill="#ffdfa1" stroke="#f8c679" transform="rotate(' + angle + ')"/>'
  const clue = ring
    ? '<path d="M0 -43l4 7-4 7-4-7z" transform="rotate(-45)" fill="#a2e3ff"/>'
    : '<path stroke-dasharray="3 3" d="M0 -44V44"/>'
  const graphic =
    '<svg viewBox="-48 -48 96 96" aria-hidden="true" fill="none" stroke="#b4d6ed"><circle r="45" fill="#070f1c"/><circle r="30" stroke-opacity=".35"/>' +
    marks +
    clue +
    hand +
    '<circle r="4" fill="#2d415d"/></svg>'
  const key = (i, label, aria = label) =>
    '<button class="framed" data-do="dial:' + i + '" aria-label="' + aria + '">' + label + '</button>'
  const inputs = ring
    ? key(21, '↶', 'Turn left') + key(23, 'Lock') + key(22, '↷', 'Turn right')
    : key(18, 'V') + key(19, 'VII') + key(20, 'IX')
  return (
    '<section class="lunarDial" aria-label="' +
    (ring ? 'Meridian ring' : 'Belfry clock') +
    '">' +
    graphic +
    '<div><output aria-live="polite">' +
    (ring ? 'Needle · ' + bearings[bearing] + '  /  Star · NW' : 'Lake · V  /  Mirror at XII') +
    '</output><div class="dialKeys">' +
    inputs +
    '</div></div></section>'
  )
}

export function lunarBook(w, p) {
  const q = p.lethraQuest,
    i = stop(p),
    n = chapter(q)
  let [title, dialogue, hint] = chapters[n]
  if (q === 2 || q === 5)
    hint += ' Trade every second cue with a partner. Alone, use the east pad for both sides.'
  let controls
  if (q === 1 && i === 2) {
    title = 'The missing hour'
    dialogue = 'The lake shows five. The tower hand points the other way.'
    hint = 'Choose the reflected hour.'
    controls = instrument(false, 0)
  }
  if (q === 4 && i === 9) {
    title = 'The meridian ring'
    dialogue = 'One mark west of north. There the shadow will meet the dome.'
    hint = 'Turn the needle, then lock it.'
    controls = instrument(true, p.bearing)
  }
  if (q >= 6) {
    title = q === 8 ? 'The hour restored' : 'An Hour Without Stars'
    dialogue =
      q === 6
        ? 'The roof is open. Put the shadow back where it belongs.'
        : 'I thought we had lost an hour. It was waiting for us on the lake.'
    hint =
      q === 6
        ? 'Outside the Crown, find the restored sundial.'
        : q === 7
        ? 'Use the star gate in Halion, then take the skiff back to Skallvik.'
        : 'Your charts agree. Both guardians can be challenged again.'
  }
  const label = i >= 0 && lethraAction(w, p, i)
  return travelBook(p, {
    style: 'lunar',
    speaker: q < 3 ? 'Soren · Court astronomer' : 'Yrsa · Navigator',
    continent: 'Lethra',
    chapter: n,
    chapters: 4,
    title,
    dialogue,
    hint,
    reward: lethraRewards[n],
    claimed: q >= 6 ? 'Four chapters claimed' : null,
    action: label && !controls && !(p.combat > 0 && gates.includes(i)) ? [lethraCommand(w, i), label] : null,
    controls,
    goal: lunarTask(w, p),
  })
}
function skyClock(time) {
  const e = eclipseAt(time)
  return (e.totality ? 'Totality ends in ' : 'Eclipse in ') + seconds(e.remaining)
}
export function lunarRoutes(w, p) {
  const zone = lethraZone(p.x)
  const goal = lunarTask(w, p)
  return routeList(w, p, {
    zone,
    points: dials,
    goal,
    near: nearDial,
    prompt: lunarPrompt,
    guide: 'dial',
    gates,
    action: 'orrery',
    label: lethraRegion(p) + ' · Lunar charts',
    style: 'lunar',
    attribute: 'dial',
    connecting: zone
      ? ''
      : `<small id="eclipseClock">${skyClock(w.time)}</small>
      ${
        p.othrysQuest === 7
          ? `<button class="railCross returnChart" data-do="${
              nearStation(p, 19) ? 'cog:19' : 'guide:dial' + (dials.length + 1)
            }" ${p.combat > 0 ? 'disabled' : ''}>
        A Nail for the Sky<small>${
          nearStation(p, 19) ? 'Return the chart to Yrsa' : 'Find Yrsa’s original chart →'
        }</small></button>`
          : ''
      }
      <button class="kiteCross" data-do="${atHalion(p) ? 'kite:0' : 'guide:dial' + dials.length}" ${
          p.combat > 0 ? 'disabled' : ''
        }>
      ${atHalion(p) ? 'Board for Avara' : 'Avara · Lv. 44–49'}
      <small>${
        atHalion(p) ? 'Free kite ferry to Kestrel Rise' : 'Walk to the kite ferry in Halion →'
      }</small></button>`,
    status(i) {
      return [
        { 1: 1, 2: 2, 3: 3, 8: 4, 9: 5, 10: 6, 17: 7 }[i] <= p.lethraQuest,
        (i === 15 || i === 16) && p.lethraQuest < 4 ? ' · Sealed' : '',
      ]
    },
  })
}
export function lunarSignature(w, p) {
  const z = lethraZone(p.x),
    f = z ? lethraFight(w, z) : null
  return [
    z,
    p.lethraQuest,
    p.othrysQuest,
    nearStation(p, 19),
    p.bearing,
    atHalion(p),
    stop(p),
    Boolean(p.combat),
    f?.nonce,
    f?.until > w.time,
  ].join()
}
export function lunarUpdate(w, p, put) {
  put('#lunarHint', lunarTask(w, p).hint)
  if (!lethraZone(p.x)) put('#eclipseClock', skyClock(w.time))
}
