import { t as tr, message, label as localName } from '../../i18n/index.js'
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
    tr('journey.othrys.whenAStarFallsHereThe'),
    tr('journey.othrys.readTheScaleByTheStation'),
  ],
  [
    'Two Faces of Iron',
    tr('journey.othrys.iStruckTheFirstSideOnce'),
    tr('journey.othrys.stampTurnTheDieAndStamp'),
  ],
  [
    'The Missing Tooth',
    tr('journey.othrys.theShadowsWereRightIDrew'),
    tr('journey.othrys.mountTheFinishedPinAtThe'),
  ],
  [
    'The Last Turn',
    tr('journey.othrys.theLastManWhoWoundThis'),
    tr('journey.othrys.windEachChainAndCatchIts'),
  ],
]
const goals = [
  [1, tr('quest.othrys.readBramsScale')],
  [2, tr('journey.othrys.weighTheIronSeed')],
  [3, tr('journey.othrys.takeTheForgeLift')],
  [8, tr('quest.othrys.mountTheFinishedPin')],
  [9, tr('journey.othrys.matchTheNorthernStars')],
  [10, tr('journey.othrys.descendTheCraterStair')],
  [17, tr('quest.othrys.copyTheFixedSky')],
]
const signals = {
  stamp: [6, tr('journey.othrys.stampWest')],
  turn: [7, tr('journey.othrys.turnDieEast')],
  stampAgain: [6, tr('journey.othrys.stampReverseWest')],
  wind: [13, tr('journey.othrys.windOuterWest')],
  lock: [14, tr('journey.othrys.lockOuterEast')],
  windMiddle: [13, tr('journey.othrys.windMiddleWest')],
  lockMiddle: [14, tr('journey.othrys.lockMiddleEast')],
  windInner: [13, tr('journey.othrys.windInnerWest')],
  lockInner: [14, tr('journey.othrys.lockInnerEast')],
}
const gates = [0, 3, 4, 10, 11, 15, 16]
const encounter = (q) => (q < 2 ? 0 : q === 2 ? 1 : q < 5 ? 2 : 3)
const stop = (p) => stations.findIndex((r) => r.zone >= 0 && nearStation(p, r.i))
const seconds = (t) => Math.max(0, Math.ceil(t)) + 's'
export function ridgeClock(time) {
  const f = starfallAt(time)
  return (
    (f.warning ? tr('journey.othrys.dustRisingStarfallIn') : f.falling ? tr('journey.othrys.starfallClearsIn') : tr('journey.othrys.dustRisesIn')) +
    seconds(f.remaining)
  )
}
export function ridgeTask(w, p) {
  const z = othrysZone(p.x),
    q = p.othrysQuest
  const aim = (i, hint, name = chapters[encounter(q)][0]) => ({ i, hint, name })
  if (!z) {
    if (q >= 7) {
      const title = q === 7 ? tr('quest.lethra.returnToHalion') : tr('journey.othrys.skyRestored')
      return p.z < 190 ? aim(16, tr('journey.othrys.expressToChalkhaven'), title) : aim(0, tr('journey.othrys.cliffRailwayToYewbridge'), title)
    }
    if (q >= 4 && p.z > 190) return aim(15, tr('journey.othrys.expressToRedwatch'))
    return aim(...goals[q])
  }
  const f = othrysFight(w, z),
    forge = z === 1,
    altar = forge ? 5 : 12,
    lead = altar + 1
  if (!f.fighting) {
    if (q >= (forge ? 3 : 6)) return aim(altar - 1, localName(stations[altar - 1].name), tr('journey.dhoram.cleared'))
    if (f.until > w.time) return aim(altar, tr('journey.selka.resting') + seconds(f.until - w.time))
    if (p.drill) {
      const i = (forge ? 20 : 22) + (p.drill % 2)
      return aim(i, localName(stations[i].name), tr('journey.avara.practice'))
    }
    return aim(altar, forge ? tr('quest.dhoram.awakenInara') : tr('quest.othrys.awakenKharon'))
  }
  if (!inOthrysArena(p, z)) return aim(altar, tr('journey.dhoram.joinTheFight'))
  const timer = ' · ' + seconds(f.remaining)
  if (f.phase === 'strike')
    return aim(
      altar,
      (forge ? tr('journey.othrys.dodgeTheHammer') : tr('journey.othrys.stepThroughTheGap')) + timer,
      forge ? tr('journey.dhoram.strikeInara') : tr('journey.othrys.strikeKharon'),
    )
  if (f.phase === 'warning')
    return aim(
      forge ? (p.x < stations[5].x ? 6 : 7) : 12,
      (forge ? tr('journey.othrys.standUnderARib') : tr('journey.othrys.findTheBreak')) + timer,
      tr('journey.avara.takeCover'),
    )
  if (f.phase === 'rest')
    return aim(lead, (f.unassisted ? tr('journey.lethra.soloLeverReady') : tr('journey.lethra.takePosition')) + timer, tr('journey.selka.recovery'))
  const [station, hint] = signals[f.phase]
  if (station !== lead) {
    if (f.duo && f.first === p.id) return aim(lead, tr('journey.dhoram.partnerAnswers') + timer, tr('journey.selka.holdPosition'))
    if (!f.duo && nearStation(p, lead)) return aim(lead, tr('journey.selka.useTheSoloLever') + timer, 'Solo')
  }
  return aim(station, hint + timer, f.duo ? tr('journey.dhoram.duet') : 'Solo')
}
export function ridgePrompt(w, p) {
  const i = stop(p)
  if (i < 0) return
  const label = message(othrysAction(w, p, i))
  if (label) return [[1, 2, 8, 9, 17].includes(i) ? 'astrolabe' : othrysCommand(w, i), label]
  if (stations[i].zone === 0) return ['astrolabe', tr('journey.othrys.readTheRailwayChart')]
}
export function ridgeObjective(w, p) {
  const task = ridgeTask(w, p)
  if (!othrysZone(p.x)) {
    const s = starfallAt(w.time)
    if (s.falling || s.warning)
      return [
        s.falling ? tr('journey.othrys.starfall') + seconds(s.remaining) : tr('journey.othrys.dustRising') + seconds(s.remaining),
        p.x < stations[0].x - 8 ? tr('journey.othrys.stayInTheWestGallery') : tr('journey.othrys.shelterInTheWestGallery'),
      ]
  }
  return [task.name, task.hint]
}
export const ridgeSpeaker = (p) => (p.othrysQuest < 3 ? 'armorer' : 'astronomer')
export function ridgeBook(w, p) {
  const q = p.othrysQuest,
    n = encounter(q),
    i = stop(p),
    label = i >= 0 && message(othrysAction(w, p, i))
  let [title, dialogue, hint] = chapters[n]
  if (q === 1) {
    dialogue = tr('journey.othrys.theSeedWeighsFiveMarksWhich')
    hint = i === 2 ? tr('journey.othrys.touchAStoneToAddIt') : tr('journey.othrys.findTheWeighingStonesAcrossThe')
  }
  if (q === 2 || q === 5) hint += tr('journey.othrys.withAPartnerTakeTurnsAlone')
  if (q === 4) {
    title = tr('journey.othrys.sorensTracing')
    dialogue =
      tr('journey.othrys.oneChartIsCutFromBrass')
    hint =
      i === 9
        ? tr('journey.othrys.chooseTheTracingThatPutsThe')
        : tr('journey.othrys.findTheBrokenWheelInRedwatch')
  }
  if (q >= 6) {
    title = q === 8 ? tr('journey.book.aNailForTheSky') : tr('journey.othrys.theCorrectedSky')
    dialogue =
      q === 8
        ? tr('journey.othrys.theTwoHolesCoincideForThe')
        : tr('journey.othrys.holdThePageToTheStars')
    hint =
      q === 6
        ? tr('journey.othrys.setThePinInTheAxle')
        : tr('journey.othrys.takeTheExpressSouthAndThe')
    if (q === 8) hint = tr('journey.othrys.bothDungeonsRemainOpenJoinAnother')
  }
  if (i === 18) {
    title = tr('journey.othrys.theCoveredGallery')
    dialogue = tr('journey.othrys.hearThatSoundTheRoofStill')
    hint =
      tr('journey.othrys.chooseYourNextStopFromThis')
  }
  return travelBook(p, {
    style: 'ridge',
    speaker: q < 3 ? tr('journey.mireth.bramFounder') : tr('journey.othrys.sorenAstronomer'),
    continent: 'Othrys',
    chapter: n,
    chapters: 4,
    title,
    dialogue,
    hint,
    reward: othrysRewards[n],
    claimed: q >= 6 ? tr('journey.lethra.fourChaptersClaimed') : null,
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
    label: othrysRegion(p) + tr('journey.othrys.railwayChart'),
    style: 'ridge',
    attribute: 'cog',
    connecting: zone ? '' : '<small id="ridgeClock">' + ridgeClock(w.time) + '</small>',
    status(i) {
      const done = q >= ({ 1: 1, 2: 2, 3: 3, 8: 4, 9: 5, 10: 6, 17: 7 }[i] ?? Infinity)
      const locked = q < ({ 3: 2, 10: 5, 15: 4, 16: 4 }[i] ?? 0)
      const d = Math.round(Math.hypot(stations[i].x - p.x, stations[i].z - p.z))
      return [done, locked ? tr('journey.lethra.sealed') : d >= 40 ? ' · ' + d + ' m' : '']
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
