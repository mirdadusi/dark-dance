import { t as tr, message, label as localName } from '../../i18n/index.js'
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
    tr('quest.dhoram.theUnstruckBell'),
    tr('journey.dhoram.sadasSignalLantern'),
    tr('journey.dhoram.theMinersSwearNoOneStruck'),
    tr('journey.dhoram.fitThePrismHereFollowThe'),
  ],
  [
    'The Hanging Choir',
    tr('journey.dhoram.sadasSignalLantern'),
    tr('journey.dhoram.listenBetweenTheNotesWhenThe'),
    tr('journey.dhoram.ringLowInTheWestHigh'),
  ],
  [
    tr('journey.dhoram.theCisternKey'),
    tr('journey.dhoram.torvensTuningFork'),
    tr('journey.dhoram.iDroppedTheForkIntoThe'),
    tr('journey.dhoram.recoverTheForkAtGarnHold'),
  ],
  [
    'Black Crucible',
    tr('journey.dhoram.torvensTuningFork'),
    tr('journey.dhoram.weCastOneBellFromTwo'),
    tr('journey.dhoram.ventInTheEastQuenchIn'),
  ],
]
const stages = [
  [1, tr('journey.dhoram.lightSadasPrism')],
  [2, tr('quest.dhoram.releaseTheBrightCable')],
  [3, tr('quest.dhoram.enterTheHangingChoir')],
  [8, tr('journey.dhoram.searchTheRainCistern')],
  [9, tr('quest.dhoram.matchTorvensPitch')],
  [10, tr('quest.dhoram.enterBlackCrucible')],
]
const phaseCues = {
  low: [6, tr('journey.dhoram.ringLowWest')],
  high: [7, tr('journey.dhoram.answerHighEast')],
  echo: [6, tr('journey.dhoram.echoLowWest')],
  vent: [14, tr('journey.dhoram.ventTheBedEast')],
  quench: [13, tr('journey.dhoram.quenchWest')],
  steam: [14, tr('journey.dhoram.ventAgainEast')],
}
const chapter = (q) => (q < 2 ? 0 : q === 2 ? 1 : q < 5 ? 2 : 3)
const stop = (p) => bells.findIndex((v) => nearBell(p, v.i))
const until = (t) => Math.max(0, Math.ceil(t)) + 's'
const spans = [tr('journey.dhoram.south'), tr('journey.dhoram.middle'), tr('journey.dhoram.north')]

export function ironTask(w, p) {
  const z = dhoramZone(p.x),
    q = p.dhoramQuest
  const go = (i, hint, name = chapters[chapter(q)][0]) => ({ i, hint, name })
  if (!z) {
    if (q < 6) return go(...stages[q])
    const label = q === 6 ? tr('journey.dhoram.theLastJourney') : tr('journey.dhoram.bellRestored')
    return p.z < 0
      ? go(16, tr('journey.dhoram.liftToKarstwatch'), label)
      : go(0, q === 6 ? tr('journey.dhoram.takeTheClapperToVeyra') : tr('quest.orsava.returnToVeyra'), label)
  }
  const choir = z === 1,
    f = dhoramFight(w, z),
    altar = choir ? 5 : 12
  if (!f.fighting) {
    if (q >= (choir ? 3 : 6)) return go(altar - 1, localName(bells[altar - 1].name), tr('journey.dhoram.cleared'))
    if (f.until > w.time) return go(altar, tr('journey.selka.resting') + until(f.until - w.time))
    return go(altar, choir ? tr('journey.dhoram.callTheCantorAtTheOrgan') : tr('journey.dhoram.callInaraAtTheCastingBed'))
  }
  if (!inDhoramArena(p, z)) return go(altar, tr('journey.dhoram.joinTheFight'))
  const { phase, remaining, duo, first } = f
  const timer = ' · ' + until(remaining)
  if (phase === 'strike')
    return go(
      altar,
      (choir ? tr('journey.dhoram.strikeTheCantor') : tr('journey.dhoram.strikeInara')) + timer,
      choir ? tr('journey.dhoram.silence') : tr('journey.dhoram.cooledIron'),
    )
  if (phase === 'warning')
    return go(
      choir ? 6 : 14,
      (choir ? tr('journey.dhoram.runWest') : tr('journey.dhoram.standOnEitherPad')) + timer,
      choir ? tr('journey.dhoram.swingingGallery') : tr('journey.dhoram.steamVents'),
    )
  if (phase === 'rest')
    return go(choir ? 6 : 14, (f.unassisted ? tr('journey.dhoram.extraLeverReady') : tr('journey.selka.getIntoPosition')) + timer, tr('journey.selka.recovery'))
  const [station, hint] = phaseCues[phase]
  const answer = phase === 'high' || phase === 'quench'
  if (answer && duo && first === p.id) return go(choir ? 6 : 14, tr('journey.dhoram.partnerAnswers') + timer, tr('journey.selka.holdPosition'))
  if (answer && !duo && nearBell(p, choir ? 6 : 14))
    return go(choir ? 6 : 14, tr('journey.selka.useTheSoloLever') + timer, 'Solo')
  return go(station, hint + timer, duo ? tr('journey.dhoram.duet') : 'Solo')
}
export function ironObjective(w, p) {
  const goal = ironTask(w, p)
  if (!dhoramZone(p.x)) {
    const a = stormAt(w.time)
    if (Math.abs(p.z - a.z) <= 31 && a.remaining <= 10) {
      const inArc = exposed(p, a.index)
      return [
        spans[a.index] + tr('journey.dhoram.span') + until(a.remaining),
        inArc ? tr('journey.dhoram.runToEitherEdge') : tr('journey.dhoram.keepToTheCoveredWalk'),
      ]
    }
  }
  return [goal.name, goal.hint]
}
const gates = [0, 3, 4, 10, 11, 15, 16]
export function ironPrompt(w, p) {
  const i = stop(p)
  if (i < 0) return
  const label = message(dhoramAction(w, p, i))
  if (label) return [[1, 8, 9].includes(i) ? 'resonance' : dhoramCommand(w, i), label]
  if ([1, 2, 3, 8, 9, 10, 15, 16].includes(i)) return ['resonance', tr('journey.dhoram.readTheBellLedger')]
}
export const ironSpeaker = (p) => (p.dhoramQuest < 3 ? 'sada' : 'torven')
function tuningFrame(p) {
  const phrase = pitches
    .map(
      (note, index) =>
        '<span class="' +
        (index < p.tuning ? 'struck' : index === p.tuning ? 'next' : '') +
        '">' +
        (note === 17 ? tr('journey.dhoram.low') : tr('journey.dhoram.high')) +
        '</span>',
    )
    .join('')
  return (
    '<section class="fork" aria-label="' + tr('journey.dhoram.frame') + '"><div aria-live="polite">' +
    phrase +
    '</div><button class="framed" data-do="bell:17">' + tr('journey.dhoram.low') + '</button><button class="framed" data-do="bell:18">' + tr('journey.dhoram.high') + '</button></section>'
  )
}
export function ironBook(w, p) {
  const i = stop(p),
    q = p.dhoramQuest,
    n = chapter(q)
  let [title, speaker, dialogue, hint] = chapters[n]
  if (n === 1 || n === 3)
    hint += tr('journey.dhoram.splitTheFirstTwoCuesWith')
  if (q >= 6) {
    dialogue = tr('journey.dhoram.theLastStrokeIsYoursCarry')
    hint =
      q === 6
        ? tr('journey.dhoram.rideToKarstwatchAndTakeThe')
        : tr('journey.dhoram.theClapperIsHomeYouCan')
  }
  const label = i >= 0 && message(dhoramAction(w, p, i))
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
    claimed: q >= 6 ? tr('journey.dhoram.allFourRewardsClaimed') : null,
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
    label: dhoramRegion(p) + tr('journey.dhoram.bellLedger'),
    style: 'iron',
    attribute: 'bell',
    status(i) {
      return [
        { 1: 1, 2: 2, 3: 3, 8: 4, 9: 5, 10: 6 }[i] <= p.dhoramQuest,
        [15, 16].includes(i) && p.dhoramQuest < 4 ? tr('journey.dhoram.unpowered') : '',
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
      : (danger ? tr('journey.dhoram.moveToCover') : spans[s.index] + tr('journey.dhoram.bridgeLightningIn')) + until(s.remaining),
  )
}
