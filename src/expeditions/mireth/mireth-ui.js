import { t as tr, message, label as localName } from '../../i18n/index.js'
import { atYewbridge } from '../othrys/othrys.js'
import { roots, fogAt, mirethRegion, mirethZone } from './mireth-plan.js'
import { nearRoot, mirethAction, mirethCommand, mirethFight, mirethRewards, inMirethArena } from './mireth.js'
import { travelBook, routeList } from '../expedition-book.js'
import { graft, lights } from './mireth-graft.js'

const chapters = [
  [
    'A Map of Roots',
    tr('journey.mireth.theInkRunsWhereTheStreets'),
    tr('journey.mireth.readIonasRegisterLightTheLamps'),
  ],
  [
    'One True Reflection',
    tr('journey.mireth.shePlantedTwoOrchardsOnlyOne'),
    tr('journey.mireth.raiseTheLampDrawTheVeil'),
  ],
  [
    'The Hollow Fruit',
    tr('journey.mireth.iMadeThisSeedForA'),
    tr('journey.mireth.openThePearAtBramsBench'),
  ],
  [
    'Iron in the Sap',
    tr('journey.mireth.everySpringTheKingFeedsA'),
    tr('journey.mireth.cutAndBindTwiceStrikeFor'),
  ],
]
const goals = [
  [1, tr('journey.mireth.readTheStreetRegister')],
  [18, tr('journey.mireth.lightTheFerrySteps')],
  [3, tr('journey.mireth.descendToTheGrove')],
  [8, tr('journey.mireth.openThePearInYewbridge')],
  [9, tr('journey.mireth.findTheScarOnTheOldest')],
  [10, tr('quest.mireth.enterTheRoyalNursery')],
  [17, tr('quest.mireth.liftTheThroneSeed')],
  [19, tr('journey.mireth.setTheRailSwitchInYewbridge')],
]
const signals = {
  lamp: [6, tr('journey.mireth.raiseLampWest')],
  veil: [7, tr('journey.mireth.drawVeilEast')],
  lampAgain: [6, tr('journey.mireth.raiseTheLampAgain')],
  cut: [13, tr('journey.mireth.cutRootWest')],
  bind: [14, tr('journey.mireth.bindGraftEast')],
  cutAgain: [13, tr('journey.mireth.cutTheSecondRoot')],
  bindAgain: [14, tr('journey.mireth.bindTheSecondGraft')],
}
const gates = [0, 3, 4, 10, 11, 15, 16]
const encounter = (q) => (q < 2 ? 0 : q === 2 ? 1 : q < 5 ? 2 : 3)
const stop = (p) => roots.findIndex((r) => nearRoot(p, r.i))
const seconds = (t) => Math.max(0, Math.ceil(t)) + 's'
export function orchardClock(time) {
  const f = fogAt(time)
  return (
    (f.warning ? tr('journey.mireth.fallingSporesFogIn') : f.fog ? tr('journey.mireth.sporeFogClearsIn') : tr('journey.mireth.sporeFallIn')) +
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
        ? aim(16, tr('journey.mireth.handFerryToIverfen'), tr('quest.lethra.returnToHalion'))
        : aim(0, tr('journey.mireth.reedBargeToTarnholt'), tr('quest.lethra.returnToHalion'))
    if (q === 8)
      return p.z < 0
        ? aim(16, tr('journey.mireth.handFerryToIverfen'), tr('journey.mireth.railRestored'))
        : aim(0, tr('journey.mireth.reedBargeToTarnholt'), tr('journey.mireth.railRestored'))
    if (q >= 4 && p.z > 0) return aim(15, tr('journey.mireth.handFerryToYewbridge'))
    if (q === 1 && p.lamps & 2) return aim(2, tr('quest.mireth.lightTheMillLamp'))
    return aim(...goals[q])
  }
  const f = mirethFight(w, zone),
    grove = zone === 1,
    altar = grove ? 5 : 12,
    lead = altar + 1
  if (!f.fighting) {
    if (q >= (grove ? 3 : 6)) return aim(altar - 1, localName(roots[altar - 1].name), tr('journey.dhoram.cleared'))
    if (f.until > w.time) return aim(altar, tr('journey.selka.resting') + seconds(f.until - w.time))
    if (p.drill) {
      const i = (grove ? 20 : 22) + (p.drill % 2)
      return aim(i, localName(roots[i].name), tr('journey.avara.practice'))
    }
    return aim(altar, grove ? tr('quest.mireth.awakenLiora') : tr('quest.mireth.awakenOrren'))
  }
  if (!inMirethArena(p, zone)) return aim(altar, tr('journey.dhoram.joinTheFight'))
  const timer = ' · ' + seconds(f.remaining)
  if (f.phase === 'strike')
    return aim(
      altar,
      (grove ? tr('journey.mireth.crossYourTrail') : tr('journey.mireth.sidestepTheSap')) + timer,
      grove ? tr('journey.mireth.strikeLiora') : tr('journey.mireth.strikeOrren'),
    )
  if (f.phase === 'warning')
    return aim(
      grove ? 6 : p.x < roots[12].x ? 13 : 14,
      (grove ? tr('journey.mireth.standInTheRootedPool') : tr('journey.mireth.climbOntoADryBed')) + timer,
      tr('journey.avara.takeCover'),
    )
  if (f.phase === 'rest')
    return aim(lead, (f.unassisted ? tr('journey.lethra.soloLeverReady') : tr('journey.lethra.takePosition')) + timer, tr('journey.selka.recovery'))
  const [station, hint] = signals[f.phase]
  if (station !== lead) {
    if (f.duo && f.first === p.id) return aim(lead, tr('journey.dhoram.partnerAnswers') + timer, tr('journey.selka.holdPosition'))
    if (!f.duo && nearRoot(p, lead)) return aim(lead, tr('journey.selka.useTheSoloLever') + timer, 'Solo')
  }
  return aim(station, hint + timer, f.duo ? tr('journey.dhoram.duet') : 'Solo')
}
export function orchardPrompt(w, p) {
  if (atYewbridge(p)) return ['rail:0', tr('journey.mireth.boardTheCliffRailwayToOthrys')]
  const i = stop(p)
  if (i < 0) return
  const label = message(mirethAction(w, p, i))
  if (label) return [[1, 2, 8, 9, 17, 18, 19].includes(i) ? 'orchard' : mirethCommand(w, i), label]
  if (roots[i].zone === 0) return ['orchard', tr('journey.mireth.readTheStreetRegister')]
}
export function orchardObjective(w, p) {
  if (atYewbridge(p)) return [tr('journey.mireth.othrysLv5661'), tr('journey.mireth.cliffRailwayToChalkhaven')]
  const goal = orchardTask(w, p)
  return [goal.name, goal.hint]
}
export const orchardSpeaker = (p) => (p.mirethQuest < 3 ? 'chronicler' : 'armorer')
export function orchardBook(w, p) {
  const q = p.mirethQuest,
    n = encounter(q),
    i = stop(p)
  const label = i >= 0 && message(mirethAction(w, p, i))
  let [title, dialogue, hint] = chapters[n]
  if (q === 1) {
    dialogue = tr('journey.mireth.twoNamesAreMissingGiveThem')
    hint = tr('journey.mireth.theLampsKeepTheirLightWhen') + lights(p.lamps)
  }
  if (q === 2 || q === 5) hint += tr('journey.mireth.tradeEverySecondCueAloneUse')
  if (q === 4) {
    title = tr('journey.mireth.theIronSeed')
    dialogue = tr('journey.mireth.threeStraightEdgesThreeMarksIn')
    hint = tr('journey.mireth.chooseTheScarThatFitsThe')
  }
  if (q >= 6) {
    title = q === 8 ? tr('journey.book.theOrchardBelow') : tr('journey.mireth.theBuriedRailway')
    dialogue =
      q === 8
        ? tr('journey.mireth.listenTheRailsAreSingingAll')
        : tr('journey.mireth.takeThePinFromTheThrone')
    hint =
      q === 6
        ? tr('journey.mireth.liftTheSeedOutsideTheNursery')
        : q === 7
        ? tr('journey.mireth.returnToTheRailSwitchIn')
        : tr('journey.mireth.theTrainToOthrysIsWaiting')
  }
  if (i === 24 || i === 25) {
    title = tr('journey.mireth.theTwoWalks')
    dialogue = tr('journey.mireth.inGreenRainTheBoughsStill')
    hint =
      tr('journey.mireth.followTheHighLeavesEastOr')
  }
  return travelBook(p, {
    style: 'orchard',
    speaker: q < 3 ? tr('journey.mireth.ionaArchivist') : tr('journey.mireth.bramFounder'),
    continent: 'Mireth',
    chapter: n,
    chapters: 4,
    title,
    dialogue,
    hint,
    reward: mirethRewards[n],
    claimed: q >= 6 ? tr('journey.lethra.fourChaptersClaimed') : null,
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
    label: mirethRegion(p) + tr('journey.mireth.streetRegister'),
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
          ${atYewbridge(p) ? tr('journey.mireth.boardForOthrys') : tr('journey.mireth.othrysLv5661')}
          <small>${
            atYewbridge(p) ? tr('journey.mireth.freeCliffRailwayToChalkhaven') : tr('journey.mireth.walkToTheTrainInYewbridge')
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
      return [done, locked ? tr('journey.lethra.sealed') : d >= 40 ? ' · ' + d + ' m' : '']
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
