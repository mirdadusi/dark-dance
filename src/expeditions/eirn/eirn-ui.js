import { ports, onEirn, inNave, inShallows, risingTide, TIDE_SECONDS, tideLevel } from './eirn-plan.js'
import { atFen, nearPort, portAction, bellName, title, fen } from './eirn.js'
import { atGullwatch } from '../selka/selka.js'
import { xpUntil } from '../../core/ascent.js'
import { WAYPOINTS } from '../../world/places.js'

export const tideText = (t) =>
  tideLevel(t) > 0.5
    ? 'High tide'
    : tideLevel(t) < -0.34
    ? 'Low tide'
    : risingTide(t)
    ? 'Flood tide'
    : 'Ebb tide'
export const atStation = (p) => ports.findIndex((v) => nearPort(p, v.i))
export function coastalPrompt(w, p) {
  if (atFen(p)) return ['sail:0', 'Board the ferry to Eirn']
  if (!onEirn(p.x)) return
  if (atGullwatch(p)) return ['river:0', 'Board the river cutter to Selka']
  const i = atStation(p)
  if (i === 0) return ['sail:1', 'Sail to the Fen of Bells']
  if (i < 0) return
  if ([1, 3].includes(i)) return ['logbook', 'Talk to ' + ports[i].name]
  const label = portAction(w, p, i)
  if (label) return [i === 8 ? 'logbook' : 'coast:' + i, label]
  if (i <= 8 && !w.eirn.fighting) return ['logbook', 'Read the ship’s journal']
}
const west = ['West', 'Central', 'East']
export function eirnTask(w, p) {
  const s = w.eirn,
    q = p.eirnQuest
  if (s.fighting && inNave(p)) {
    const wave =
      s.surge <= 2.5
        ? west[s.lane] + (s.surge <= 0 ? ' aisle flooded' : ' aisle · ' + Math.ceil(s.surge) + 's')
        : ''
    return {
      i: s.exposed > 0 ? 8 : 9 + s.bell,
      name: wave || 'Salt Cathedral',
      hint:
        s.exposed > 0
          ? 'Strike Vessa · ' + Math.ceil(s.exposed) + 's'
          : 'Ring the ' + bellName(s.bell).toLowerCase(),
    }
  }
  if (q === 0) return { i: 1, name: 'The Bell Rope', hint: 'Meet Ferryman Linn' }
  if (q === 1) return { i: 2, name: 'The Bell Rope', hint: 'Search the wedding skiff' }
  if (q === 2) return { i: 3, name: 'The Bell Rope', hint: 'Take the rope to Maera' }
  if (q === 3) {
    for (let j = 0; j < 3; j++)
      if (!(s.mask & (1 << j)))
        return { i: 4 + j, name: 'Orchard of Masts', hint: 'Turn the ' + ports[j + 4].name.toLowerCase() }
    return { i: 7, name: 'Orchard of Masts', hint: 'Recover the ship’s log' }
  }
  if (q === 5) return { i: 1, name: 'The Names Below', hint: 'Return Linn’s ring' }
  if (q === 6 && !s.fighting)
    return { i: 0, name: 'Salt blessing', hint: 'Sail home or challenge Vessa again' }
  return {
    i: 8,
    name: 'The Names Below',
    hint: s.fighting
      ? 'Join the fight in the nave'
      : s.until > w.time
      ? 'Vessa returns in ' + Math.ceil(s.until - w.time) + 's'
      : 'Awaken Vessa at the altar',
  }
}

export function eirnObjective(w, p) {
  if (atGullwatch(p)) return ['Selka · Lv. 26–31', 'River cutter to Reedcross']
  const goal = eirnTask(w, p)
  return [
    w.eirn.fighting && inNave(p) ? goal.name : tideText(w.time) + (inShallows(p, w.time) ? ' · Wading' : ''),
    goal.hint,
  ]
}
export function crossingButton(p, free) {
  const n = WAYPOINTS.indexOf(fen)
  const here = atFen(p)
  const action = here ? 'sail:0' : (free ? 'travel:' : 'scroll:1:') + n
  return `<button data-do="${action}" class="eirnCross" ${
    p.combat > 0 || (!free && !p.scrolls[1]) ? 'disabled' : ''
  }>
 <b>${here ? 'Board for Eirn' : 'Eirn · Lv. 16–20'}</b><small>${
    here ? 'Cross to Widow’s Sound' : free ? 'Travel to the Fen ferry' : 'Fen ferry · 1 Passage scroll'
  }</small></button>`
}
const stories = [
  [
    'The Bell Rope',
    'Linn',
    'I tied a bell to our wedding skiff so Vessa could find her way home in the fog. Last night I heard it ring. Will you bring me the rope?',
    'Search the broken skiff west of the lighthouse. Take the rope to Keeper Maera in Gullwatch.',
    '120 gold · 260 XP',
  ],
  [
    'Orchard of Masts',
    'Maera',
    'You’ve found the rope. See those masts, growing out of the bay? One belongs to the ship that took her. We can still pull it up.',
    'Turn the three capstans. Each holds its place, even if you leave. Search the flagship north of the wrecks for the names of the lost.',
    '80 gold · 210 XP',
  ],
  [
    'The Names Below',
    'Vessa',
    'Once for the crew, twice for my love. But where is the bell that should toll for me?',
    'Ring the missing bell to expose Vessa for fourteen seconds. Leave the marked aisle before it floods. Ring or strike, then survive in the nave for credit.',
    '300 gold · 450 XP · +12 max mana',
  ],
]
export function logbook(w, p) {
  const s = w.eirn,
    station = atStation(p),
    q = p.eirnQuest
  const chapter = q <= 1 ? 0 : q <= 3 ? 1 : 2
  const visit = station === 1 ? 0 : station === 3 ? 1 : station === 8 ? 2 : chapter
  const art = visit
  const [name, , quote, desc] = stories[visit]
  const goal = eirnTask(w, p)
  const action = station > 0 && portAction(w, p, station)
  const last = station === 1 && q >= 5
  const handIn = station === 3 && q === 2
  const claimed = q === 6 || (!last && visit < chapter)
  const reward = stories[last ? 2 : handIn ? 0 : visit][4].replace(/ · (\d+) XP/, (text, xp) => {
    const earned = Math.min(xpUntil(p), Number(xp))
    return claimed ? text : earned ? ' · ' + earned + ' XP' : ''
  })
  const line =
    station === 3 && q < 2
      ? 'If you mean to raise those masts, start with Linn in Widow’s Sound. His rope is the only one that never rots.'
      : last
      ? q === 5
        ? 'I know that band. I carved our names inside with the point of a sail needle. May I hold it again?'
        : 'The skiff is quiet now. I can hear the gulls again.'
      : quote
  const hint = handIn
    ? 'Give Maera the rope to complete The Bell Rope and begin work on the three capstans.'
    : last
    ? q === 5
      ? 'Give Linn the ring. His salt blessing permanently increases your maximum mana.'
      : 'The salt blessing is yours. The altar can call Vessa again once the sea grows still.'
    : desc
  const wait = station === 8 && w.time < s.until
  return `<section class="seaStory">
   <div class="ePortrait p${art}"><strong>${[ports[1].name, ports[3].name, title][art]}</strong></div>
   <div class="eText"><small>Eirn &nbsp; / &nbsp; ${last ? 'III' : ['I', 'II', 'III'][visit]} of III</small>
   <h3>${last ? stories[2][0] : name}</h3>
   <p>“${line}”</p>
   <div>${hint}</div>
   ${visit === 2 && q >= 4 ? '<b>Missing from the log · ' + bellName(s.bell) + '</b>' : ''}
   <small>${claimed ? 'Claimed · ' : handIn ? 'On delivery · ' : ''}${reward}</small>
   ${
     action
       ? `<button class="primary" data-do="coast:${station}">${action}</button>`
       : `<button class="framed" data-do="map">${
           wait ? 'Vessa is resting · Chart' : goal.hint + ' ↗'
         }</button>`
   }
   </div></section>`
}
export function coastRoutes(w, p) {
  const s = w.eirn,
    goal = eirnTask(w, p)
  const keys = [goal.i, ...ports.map((a) => a.i).filter((i) => i !== goal.i && (i < 9 || s.fighting))]
  const rows = keys
    .map((i, j) => {
      const v = ports[i],
        done = i >= 4 && i < 7 && s.mask & (1 << (i - 4))
      const here = nearPort(p, i)
      const [action, name] = (here && coastalPrompt(w, p)) || ['guide:port' + i, v.name]
      return `<button class="seaStep" data-do="${action}" data-stop-id="${i}" ${
        !here && p.combat > 0 ? 'disabled' : ''
      }><span>${done ? '✓' : j ? '◇' : '✦'}</span>${name}</button>`
    })
    .join('')
  return `<section class="coastLog"><div class="waveRow"><b id="localTide">${tideText(
    w.time,
  )}</b><span id="tideClock"></span></div>
 <div class="waveMeter"><i id="waterLine"></i></div>
 <button class="eOpen" data-do="logbook"><small>Ship’s journal ↗</small><strong>${goal.name}</strong></button>
 <small>${goal.hint}</small>
 <button class="riverCross" data-do="${atGullwatch(p) ? 'river:0' : 'guide:port' + ports.length}" ${
    p.combat > 0 ? 'disabled' : ''
  }>
 <b>${atGullwatch(p) ? 'Board for Selka' : 'Selka · Lv. 26–31'}</b><small>${
    atGullwatch(p) ? 'Free crossing to Reedcross' : 'Walk to the cutter in Gullwatch →'
  }</small></button>${rows}</section>`
}
export function updateTide(t) {
  const half = TIDE_SECONDS / 2
  document.querySelector('#localTide').textContent = tideText(t)
  document.querySelector('#tideClock').textContent =
    Math.ceil(half - (t % half)) + 's to ' + (risingTide(t) ? 'high' : 'low')
  document.querySelector('#waterLine').style.width = (tideLevel(t) + 0.42) * 100 + '%'
}
