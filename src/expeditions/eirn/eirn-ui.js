import { t as tr, message, label as localName } from '../../i18n/index.js'
import { ports, onEirn, inNave, inShallows, risingTide, TIDE_SECONDS, tideLevel } from './eirn-plan.js'
import { atFen, nearPort, portAction, bellName, title, fen } from './eirn.js'
import { atGullwatch } from '../selka/selka.js'
import { xpUntil } from '../../core/ascent.js'
import { WAYPOINTS } from '../../world/places.js'

export const tideText = (t) =>
  tideLevel(t) > 0.5
    ? tr('journey.eirn.highTide')
    : tideLevel(t) < -0.34
    ? tr('journey.eirn.lowTide')
    : risingTide(t)
    ? tr('journey.eirn.floodTide')
    : tr('journey.eirn.ebbTide')
export const atStation = (p) => ports.findIndex((v) => nearPort(p, v.i))
export function coastalPrompt(w, p) {
  if (atFen(p)) return ['sail:0', tr('journey.eirn.boardTheFerryToEirn')]
  if (!onEirn(p.x)) return
  if (atGullwatch(p)) return ['river:0', tr('journey.eirn.boardTheRiverCutterToSelka')]
  const i = atStation(p)
  if (i === 0) return ['sail:1', tr('journey.eirn.sailToTheFenOfBells')]
  if (i < 0) return
  if ([1, 3].includes(i)) return ['logbook', tr('quest.tales.talkTo') + localName(ports[i].name)]
  const label = message(portAction(w, p, i))
  if (label) return [i === 8 ? 'logbook' : 'coast:' + i, label]
  if (i <= 8 && !w.eirn.fighting) return ['logbook', tr('journey.eirn.readTheShipsJournal')]
}
const west = [tr('journey.eirn.west'), tr('journey.eirn.central'), tr('journey.eirn.east')]
export function eirnTask(w, p) {
  const s = w.eirn,
    q = p.eirnQuest
  if (s.fighting && inNave(p)) {
    const wave =
      s.surge <= 2.5
        ? west[s.lane] + (s.surge <= 0 ? tr('journey.eirn.aisleFlooded') : tr('journey.eirn.aisle') + Math.ceil(s.surge) + 's')
        : ''
    return {
      i: s.exposed > 0 ? 8 : 9 + s.bell,
      name: wave || 'Salt Cathedral',
      hint:
        s.exposed > 0
          ? tr('journey.eirn.strikeVessa') + Math.ceil(s.exposed) + 's'
          : tr('quest.eirn.ringThe') + localName(bellName(s.bell)).toLowerCase(),
    }
  }
  if (q === 0) return { i: 1, name: tr('quest.eirn.theBellRope'), hint: tr('journey.eirn.meetFerrymanLinn') }
  if (q === 1) return { i: 2, name: tr('quest.eirn.theBellRope'), hint: tr('journey.eirn.searchTheWeddingSkiff') }
  if (q === 2) return { i: 3, name: tr('quest.eirn.theBellRope'), hint: tr('journey.eirn.takeTheRopeToMaera') }
  if (q === 3) {
    for (let j = 0; j < 3; j++)
      if (!(s.mask & (1 << j)))
        return { i: 4 + j, name: tr('quest.eirn.orchardOfMasts'), hint: tr('journey.eirn.turnThe') + localName(ports[j + 4].name).toLowerCase() }
    return { i: 7, name: tr('quest.eirn.orchardOfMasts'), hint: tr('journey.eirn.recoverTheShipsLog') }
  }
  if (q === 5) return { i: 1, name: tr('quest.eirn.theNamesBelow'), hint: tr('quest.eirn.returnLinnsRing') }
  if (q === 6 && !s.fighting)
    return { i: 0, name: tr('journey.eirn.saltBlessing'), hint: tr('journey.eirn.sailHomeOrChallengeVessaAgain') }
  return {
    i: 8,
    name: tr('quest.eirn.theNamesBelow'),
    hint: s.fighting
      ? tr('journey.eirn.joinTheFightInTheNave')
      : s.until > w.time
      ? tr('journey.eirn.vessaReturnsIn') + Math.ceil(s.until - w.time) + 's'
      : tr('journey.eirn.awakenVessaAtTheAltar'),
  }
}

export function eirnObjective(w, p) {
  if (atGullwatch(p)) return [tr('journey.eirn.selkaLv2631'), tr('journey.eirn.riverCutterToReedcross')]
  const goal = eirnTask(w, p)
  return [
    w.eirn.fighting && inNave(p) ? goal.name : tideText(w.time) + (inShallows(p, w.time) ? tr('journey.eirn.wading') : ''),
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
 <b>${here ? tr('journey.eirn.boardForEirn') : tr('journey.book.eirnLv1620')}</b><small>${
    here ? tr('journey.eirn.crossToWidowsSound') : free ? tr('journey.eirn.travelToTheFenFerry') : tr('journey.eirn.fenFerry1PassageScroll')
  }</small></button>`
}
const stories = [
  [
    tr('quest.eirn.theBellRope'),
    'Linn',
    tr('journey.eirn.iTiedABellToOur'),
    tr('journey.eirn.searchTheBrokenSkiffWestOf'),
    tr('journey.eirn.120Gold260Xp'),
  ],
  [
    tr('quest.eirn.orchardOfMasts'),
    'Maera',
    tr('journey.eirn.youveFoundTheRopeSeeThose'),
    tr('journey.eirn.turnTheThreeCapstansEachHolds'),
    tr('journey.eirn.80Gold210Xp'),
  ],
  [
    tr('quest.eirn.theNamesBelow'),
    'Vessa',
    tr('journey.eirn.onceForTheCrewTwiceFor'),
    tr('journey.eirn.ringTheMissingBellToExpose'),
    tr('journey.eirn.300Gold450Xp12Max'),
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
  const action = station > 0 && message(portAction(w, p, station))
  const last = station === 1 && q >= 5
  const handIn = station === 3 && q === 2
  const claimed = q === 6 || (!last && visit < chapter)
  const reward = stories[last ? 2 : handIn ? 0 : visit][4].replace(/ · (\d+) XP/, (text, xp) => {
    const earned = Math.min(xpUntil(p), Number(xp))
    return claimed ? text : earned ? ' · ' + earned + ' XP' : ''
  })
  const line =
    station === 3 && q < 2
      ? tr('journey.eirn.ifYouMeanToRaiseThose')
      : last
      ? q === 5
        ? tr('journey.eirn.iKnowThatBandICarved')
        : tr('journey.eirn.theSkiffIsQuietNowI')
      : quote
  const hint = handIn
    ? tr('journey.eirn.giveMaeraTheRopeToComplete')
    : last
    ? q === 5
      ? tr('journey.eirn.giveLinnTheRingHisSalt')
      : tr('journey.eirn.theSaltBlessingIsYoursThe')
    : desc
  const wait = station === 8 && w.time < s.until
  return `<section class="seaStory">
   <div class="ePortrait p${art}"><strong>${[localName(ports[1].name), localName(ports[3].name), title][art]}</strong></div>
   <div class="eText"><small>Eirn &nbsp; / &nbsp; ${tr('journey.book.chapter', { chapter: last ? 'III' : ['I', 'II', 'III'][visit], total: 'III' })}</small>
   <h3>${last ? stories[2][0] : name}</h3>
   <p>${tr('journey.city.quoted', { text: line })}</p>
   <div>${hint}</div>
   ${visit === 2 && q >= 4 ? '<b>' + tr('journey.eirn.missing') + localName(bellName(s.bell)) + '</b>' : ''}
   <small>${claimed ? tr('journey.eirn.claimed') : handIn ? tr('journey.eirn.onDelivery') : ''}${reward}</small>
   ${
     action
       ? `<button class="primary" data-do="coast:${station}">${action}</button>`
       : `<button class="framed" data-do="map">${
           wait ? tr('journey.eirn.vessaIsRestingChart') : goal.hint + ' ↗'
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
      const [action, name] = (here && coastalPrompt(w, p)) || ['guide:port' + i, localName(v.name)]
      return `<button class="seaStep" data-do="${action}" data-stop-id="${i}" ${
        !here && p.combat > 0 ? 'disabled' : ''
      }><span>${done ? '✓' : j ? '◇' : '✦'}</span>${name}</button>`
    })
    .join('')
  return `<section class="coastLog"><div class="waveRow"><b id="localTide">${tideText(
    w.time,
  )}</b><span id="tideClock"></span></div>
 <div class="waveMeter"><i id="waterLine"></i></div>
 <button class="eOpen" data-do="logbook"><small>${tr('journey.eirn.journal')}</small><strong>${goal.name}</strong></button>
 <small>${goal.hint}</small>
 <button class="riverCross" data-do="${atGullwatch(p) ? 'river:0' : 'guide:port' + ports.length}" ${
    p.combat > 0 ? 'disabled' : ''
  }>
 <b>${atGullwatch(p) ? tr('journey.eirn.boardForSelka') : tr('journey.eirn.selkaLv2631')}</b><small>${
    atGullwatch(p) ? tr('journey.eirn.freeCrossingToReedcross') : tr('journey.eirn.walkToTheCutterInGullwatch')
  }</small></button>${rows}</section>`
}
export function updateTide(t) {
  const half = TIDE_SECONDS / 2
  document.querySelector('#localTide').textContent = tideText(t)
  document.querySelector('#tideClock').textContent =
    tr(risingTide(t) ? 'journey.eirn.toHigh' : 'journey.eirn.toLow', { seconds: Math.ceil(half - (t % half)) })
  document.querySelector('#waterLine').style.width = (tideLevel(t) + 0.42) * 100 + '%'
}
