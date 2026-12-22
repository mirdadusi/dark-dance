import { t as tr, message, label as localName } from '../../i18n/index.js'
import { atTarnholt } from '../mireth/mireth.js'
import { lines, avaraZone, avaraRegion, windAt } from './avara-plan.js'
import { nearLine, avaraAction, avaraCommand, avaraFight, avaraRewards, inAvaraArena } from './avara.js'
import { travelBook, routeList } from '../expedition-book.js'
import { rigging } from './avara-rigging.js'

const chapters = [
  [
    'Against the Wind',
    tr('journey.avara.allNightTheMissingBellHas'),
    tr('journey.avara.readYrsasChartThenTieThe'),
  ],
  [
    'The Last Prisoner',
    tr('journey.avara.theLastCageIsEmptySave'),
    tr('journey.avara.lowerTheCageOnTheLeft'),
  ],
  [
    'The Silent Loom',
    tr('journey.avara.bringMeTheIronTongueI'),
    tr('journey.avara.fitTheClapperAtTheLoom'),
  ],
  [
    'Soundings in Air',
    tr('journey.avara.sheRingsForTheShipBeneath'),
    tr('journey.avara.haulStarboardThenPortTwiceStrike'),
  ],
]
const goals = [
  [1, tr('quest.avara.readYrsasChart')],
  [2, tr('quest.avara.tieTheContraryLine')],
  [3, tr('quest.avara.enterTheSkyGaol')],
  [8, tr('journey.avara.mountTheClapperAtTarnholt')],
  [9, tr('journey.avara.pluckTheLines')],
  [10, tr('journey.avara.enterTheBasilica')],
  [17, tr('quest.avara.traceTheDrownedForest')],
  [8, tr('journey.avara.registerTheTracingAtTheLoom')],
]
const cues = {
  lower: [6, tr('journey.avara.lowerCageWest')],
  brake: [7, tr('journey.avara.setBrakeEast')],
  starboard: [14, tr('journey.avara.haulStarboardEast')],
  port: [13, tr('journey.avara.haulPortWest')],
  starboardAgain: [14, tr('journey.avara.againStarboard')],
  portAgain: [13, tr('journey.avara.againPort')],
}
const gates = [0, 3, 4, 10, 11, 15, 16, 18, 19]
const stop = (p) => lines.findIndex((pt) => nearLine(p, pt.i))
const chapter = (q) => (q < 2 ? 0 : q === 2 ? 1 : q < 5 ? 2 : 3)
const seconds = (t) => Math.max(0, Math.ceil(t)) + 's'

export function windClock(time) {
  const wind = windAt(time)
  return (
    (wind.gust ? tr('journey.avara.rideOpen') : wind.warning ? tr('journey.avara.whitePennantsLiftIn') : tr('journey.avara.pennantsTurnIn')) +
    seconds(wind.remaining)
  )
}
export function windTask(w, p) {
  const z = avaraZone(p.x),
    q = p.avaraQuest
  const go = (i, hint, name = chapters[chapter(q)][0]) => ({ i, hint, name })
  if (!z) {
    if (p.gust) return go(p.gust > 0 ? 19 : 18, tr('journey.avara.landingIn') + seconds(Math.abs(p.gust)), tr('journey.avara.aboveTheRavine'))
    if (p.othrysQuest === 7) return q>=4 && p.z<0 ? go(16,tr('journey.avara.sailCarToKestrelRise'),tr('quest.lethra.returnToHalion')) : go(0,tr('journey.avara.kiteFerryToHalion'),tr('quest.lethra.returnToHalion'))
    if (q >= 8)
      return p.z < 0
        ? go(16, tr('journey.avara.sailCarToKestrelRise'), tr('journey.avara.channelCharted'))
        : go(0, tr('journey.avara.kiteFerryToHalion'), tr('journey.avara.channelCharted'))
    if (q >= 4 && p.z > 0) return go(15, tr('journey.avara.sailCarToTarnholt'))
    if (q < 3 && p.z < 0 && windAt(w.time).gust) return go(19, tr('journey.avara.rideTheSouthboundGust'))
    if (q === 3 && p.z > 42 && p.z < 145 && windAt(w.time).gust) return go(18, tr('journey.avara.rideTheNorthboundGust'))
    return go(...goals[q])
  }
  const prison = z === 1,
    f = avaraFight(w, z),
    altar = prison ? 5 : 12,
    lead = prison ? 6 : 14
  if (!f.fighting) {
    if (q >= (prison ? 3 : 6)) return go(altar - 1, localName(lines[altar - 1].name), tr('journey.dhoram.cleared'))
    if (f.until > w.time) return go(altar, tr('journey.selka.resting') + seconds(f.until - w.time))
    if (p.drill)
      return go(
        prison ? 21 : p.drill === 2 ? 23 : 22,
        prison ? tr('journey.avara.tryTheBrake') : p.drill === 2 ? tr('journey.avara.haulStarboard') : tr('journey.avara.haulPort'),
        tr('journey.avara.practice'),
      )
    return go(altar, prison ? tr('quest.avara.awakenVarro') : tr('quest.avara.awakenVesper'))
  }
  if (!inAvaraArena(p, z)) return go(altar, tr('journey.avara.joinTheCrew'))
  const left = ' · ' + seconds(f.remaining)
  if (f.phase === 'strike')
    return go(
      altar,
      (prison ? tr('journey.avara.dodgeTheChain') : tr('journey.avara.holdTheCentreKeel')) + left,
      prison ? tr('journey.avara.strikeVarro') : tr('journey.avara.strikeVesper'),
    )
  if (f.phase === 'warning')
    return go(
      prison ? 6 : 12,
      (prison ? tr('journey.avara.shelterAtEitherWinch') : tr('journey.avara.standOnTheCentreKeel')) + left,
      tr('journey.avara.takeCover'),
    )
  if (f.phase === 'rest')
    return go(lead, (f.unassisted ? tr('journey.lethra.soloLeverReady') : tr('journey.lethra.takePosition')) + left, tr('journey.selka.recovery'))
  const [station, hint] = cues[f.phase]
  if (station !== lead) {
    if (f.duo && f.first === p.id) return go(lead, tr('journey.dhoram.partnerAnswers') + left, tr('journey.selka.holdPosition'))
    if (!f.duo && nearLine(p, lead)) return go(lead, tr('journey.selka.useTheSoloLever') + left, 'Solo')
  }
  return go(station, hint + left, f.duo ? tr('journey.dhoram.duet') : 'Solo')
}

export function windObjective(w, p) {
  if (atTarnholt(p)) return [tr('journey.avara.mirethLv5055'), tr('journey.avara.reedBargeToIverfen')]
  const goal = windTask(w, p)
  if (!p.gust && [18, 19].includes(stop(p))) return ['The Ravine', windClock(w.time)]
  return [goal.name, goal.hint]
}
export function windPrompt(w, p) {
  if (atTarnholt(p)) return ['rush:0', tr('journey.avara.boardTheReedBargeToMireth')]
  if (p.gust) return
  const i = stop(p)
  if (i < 0) return
  const text = message(avaraAction(w, p, i))
  if (text) return [[1, 2, 8, 9, 17].includes(i) ? 'spindle' : avaraCommand(w, i), text]
  if (i === 18 || i === 19) return ['spindle', tr('journey.avara.checkTheWind')]
  if ([1, 2, 3, 8, 9, 10, 15, 16, 17].includes(i)) return ['spindle', tr('journey.avara.readTheWindLedger')]
}
export const windSpeaker = (p) => (p.avaraQuest < 3 ? 'yrsa' : 'weaver')

export function windBook(w, p) {
  const q = p.avaraQuest,
    n = chapter(q),
    i = stop(p)
  let [title, dialogue, hint] = chapters[n]
  const label = i >= 0 && message(avaraAction(w, p, i))
  let controls
  if (q === 2 || q === 5) hint += tr('journey.avara.tradeEverySecondCueAlonePlay')
  if (q === 1 && i === 2) {
    title = tr('journey.avara.theWestWinch')
    dialogue = tr('journey.avara.watchTheTugOfEachPennant')
    hint = tr('journey.avara.chooseTheLineThatPullsAgainst')
    controls = rigging(false, 0)
  }
  if (q === 4 && i === 9) {
    title = tr('journey.avara.theKnottedLines')
    dialogue = tr('journey.avara.theFewestKnotsSingFirst')
    hint = tr('journey.avara.pluckAllThreeInOrderA')
    controls = rigging(true, p.knots)
  }
  if (q >= 6) {
    title = q === 8 ? 'A Bell in the Grass' : tr('journey.avara.theForestBelow')
    dialogue =
      q === 8
        ? tr('journey.avara.iveMarkedTheChannelFindThe')
        : tr('journey.avara.theThreadsAreRootsFollowThem')
    hint =
      q === 6
        ? tr('journey.avara.takeATracingOnTheSail')
        : q === 7
        ? tr('journey.avara.registerTheTracingAtTheLoomLabel')
        : tr('journey.avara.sailToIverfenFromTheReed')
  }
  if (i === 18 || i === 19) {
    title = tr('journey.avara.aboveTheRavine')
    dialogue = tr('journey.avara.thePennantsFlyWhiteTenSeconds')
    hint = tr('journey.avara.rideDuringTheThirtySecondGust')
  }
  return travelBook(p, {
    style: 'wind',
    speaker: q < 3 ? tr('journey.lethra.yrsaNavigator') : tr('journey.avara.linnetWeaver'),
    continent: 'Avara',
    chapter: n,
    chapters: 4,
    title,
    dialogue,
    hint,
    reward: avaraRewards[n],
    claimed: q >= 6 ? tr('journey.lethra.fourChaptersClaimed') : null,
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
        ${atTarnholt(p) ? tr('journey.avara.boardForMireth') : tr('journey.avara.mirethLv5055')}
        <small>${
          atTarnholt(p) ? tr('journey.avara.freeReedBargeToIverfen') : tr('journey.avara.walkToTheReedBargeIn')
        }</small></button>`,
    status(i) {
      const done = ({ 1: 1, 2: 2, 3: 3, 8: 4, 9: 5, 10: 6, 17: 7 }[i] ?? Infinity) <= p.avaraQuest
      const locked = ({ 3: 2, 10: 5, 15: 4, 16: 4 }[i] ?? 0) > p.avaraQuest
      const meters = Math.round(Math.hypot(lines[i].x - p.x, lines[i].z - p.z))
      return [done, locked ? tr('journey.lethra.sealed') : meters >= 40 ? ' · ' + meters + ' m' : '']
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
