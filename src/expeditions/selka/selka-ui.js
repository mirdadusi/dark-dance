import { t as tr, message, label as localName } from '../../i18n/index.js'
import { reeds, selkaZone, selkaRegion, waterPhase, flooded, SURGE_SECONDS } from './selka-plan.js'
import { nearReed, selkaAction, selkaCommand, selkaFight, selkaRewards, inSelkaArena } from './selka.js'
import { travelBook, routeList } from '../expedition-book.js'

const stations = [1, 2, 3, 8, 9, 10, 16]
const titles = [tr('quest.selka.againstTheRiver'), 'The Drowned Mill', tr('journey.selka.theUpstreamCedar'), 'Root Vault']
const chapter = (q) => (q < 2 ? 0 : q < 3 ? 1 : q < 5 ? 2 : 3)
const cues = {
  inlet: [6, tr('journey.selka.openTheWestInlet')],
  drain: [7, tr('journey.selka.drainTheEastPit')],
  ford: [13, tr('journey.selka.crossTheWestFord')],
  gate: [14, tr('journey.selka.dropTheEastGate')],
  back: [13, tr('journey.selka.crossBackWest')],
}
const water = (t) => ({ low: tr('journey.selka.lowWater'), rising: tr('journey.selka.risingWater'), flood: tr('journey.selka.highWater') }[waterPhase(t)])
export function riverTask(w, p) {
  const z = selkaZone(p.x),
    q = p.selkaQuest
  const go = (i, hint, name = titles[chapter(q)]) => ({ i, name, hint })
  if (!z) {
    if (q === 6)
      return p.z > 0
        ? go(0, tr('journey.selka.sailHomeFromReedcross'), tr('journey.selka.riverRestored'))
        : go(16, tr('journey.selka.rideTheLiftToReedcross'), tr('journey.selka.riverRestored'))
    const hints = [
      tr('quest.selka.readLinnsSoundings'),
      tr('journey.selka.winchTheKeyOutOfThe'),
      tr('journey.selka.unlockTheMillToTheWest'),
      tr('journey.selka.fitTheAxleInHighweir'),
      tr('journey.selka.alignTheChartAtTheCedar'),
      tr('journey.selka.openTheVaultInTheEast'),
    ]
    return go(stations[q], hints[q])
  }
  const f = selkaFight(w, z),
    altar = z === 1 ? 5 : 12
  if (!f.fighting) {
    if (q >= (z === 1 ? 3 : 6)) return go(altar - 1, localName(reeds[altar - 1].name), tr('journey.norrveil.victory'))
    if (f.until > w.time) return go(altar, tr('journey.selka.resting') + Math.ceil(f.until - w.time) + 's')
    return go(altar, z === 1 ? tr('journey.selka.summonVessaAtTheWheel') : tr('journey.selka.summonHadrunAtTheShrine'))
  }
  if (!inSelkaArena(p, z)) return go(altar, tr('journey.selka.enterTheArena'))
  const { phase, remaining, first, duo } = f
  const clock = ' · ' + Math.ceil(remaining) + 's'
  if (phase === 'strike')
    return go(altar, (z === 1 ? tr('journey.selka.strikeVessa') : tr('journey.selka.strikeTheReflection')) + clock, tr('journey.selka.wardBroken'))
  if (phase === 'warning')
    return go(
      altar,
      (z === 1 ? tr('journey.selka.leaveTheCentre') : tr('journey.selka.runToTheCentre')) + clock,
      z === 1 ? tr('journey.selka.floodWave') : tr('journey.selka.dividedWake'),
    )
  if (phase === 'rest')
    return go(altar, (f.unassisted ? tr('journey.selka.westLeverReady') : tr('journey.selka.getIntoPosition')) + clock, tr('journey.selka.recovery'))
  const [station, text] = cues[phase] || [altar, tr('journey.selka.watchTheWard')]
  const assist = phase === 'drain' || phase === 'gate'
  if (assist && duo && first === p.id)
    return go(station, tr('journey.selka.partnerTakesTheEastSide') + clock, tr('journey.selka.holdPosition'))
  if (assist && !duo && nearReed(p, station - 1)) return go(station - 1, tr('journey.selka.useTheSoloLever') + clock, 'Solo')
  return go(station, text + clock, duo ? tr('journey.selka.cooperativeWard') : tr('journey.selka.soloWard'))
}
export function riverObjective(w, p) {
  const { name, hint } = riverTask(w, p)
  if (selkaZone(p.x)) return [name, hint]
  return [water(w.time) + (flooded(p, w.time) ? tr('journey.eirn.wading') : ''), hint]
}
const stationAt = (p) => reeds.findIndex((_, i) => nearReed(p, i))
export function riverPrompt(w, p) {
  const i = stationAt(p)
  if (i < 0) return
  const name = message(selkaAction(w, p, i))
  if (name) {
    if ([1, 8, 9].includes(i)) return ['soundings', name]
    return [selkaCommand(w, i), name]
  }
  if ([1, 2, 3, 8, 9, 10, 15, 16].includes(i)) return ['soundings', tr('journey.selka.readTheRiverJournal')]
}
const records = [
  [
    tr('journey.selka.linnsSoundings'),
    tr('journey.selka.everyRainBringsTheOldRoofs'),
    tr('journey.selka.turnTheTollhouseWinchOnEither'),
  ],
  [
    tr('journey.selka.linnsSoundings'),
    tr('journey.selka.thereWasNoRiverInOur'),
    tr('journey.selka.fightPastTheSentriesAndSummon'),
  ],
  [
    tr('journey.selka.yrsasBearings'),
    tr('journey.selka.iMarkedACedarWhoseRoots'),
    tr('journey.selka.fitTheMillAxleAtThe'),
  ],
  [
    tr('journey.selka.yrsasBearings'),
    tr('journey.selka.countThePawsOnTheBank'),
    tr('journey.selka.crossWestDropTheEastGate'),
  ],
]
export const riverSpeaker = (p) => (p.selkaQuest < 3 ? 'linn' : 'yrsa')
export function riverBook(w, p) {
  const i = stationAt(p),
    n = chapter(p.selkaQuest)
  const [speaker, dialogue, info] = records[n]
  const label = i >= 0 && message(selkaAction(w, p, i))
  const goal = riverTask(w, p)
  const tactics =
    n === 1 || n === 3
      ? tr('journey.selka.withAlliesSplitTheFirstTwo')
      : ''
  return travelBook(p, {
    style: 'reed',
    speaker,
    continent: 'Selka',
    chapter: n,
    chapters: 4,
    title: titles[n],
    dialogue,
    hint: info + tactics,
    reward: selkaRewards[n],
    claimed: p.selkaQuest === 6 ? tr('journey.selka.riverRestoredAllFourRewardsClaimed') : null,
    action: label && !(p.combat > 0 && gates.includes(i)) ? [selkaCommand(w, i), label] : null,
    goal,
  })
}
const gates = [0, 3, 4, 10, 11, 15, 16]
export function riverRoutes(w, p) {
  const zone = selkaZone(p.x),
    goal = riverTask(w, p)
  const sheet = routeList(w, p, {
    zone,
    points: reeds,
    goal,
    near: nearReed,
    prompt: riverPrompt,
    guide: 'reed',
    gates,
    action: 'soundings',
    label: selkaRegion(p) + tr('journey.selka.journal'),
    style: 'reed',
    attribute: 'reed',
    status(i) {
      const done = { 1: 1, 2: 2, 3: 3, 8: 4, 9: 5, 10: 6 }[i] <= p.selkaQuest
      return [done, [15, 16].includes(i) && p.selkaQuest < 4 ? tr('journey.selka.broken') : '']
    },
  })
  return sheet
}
export function riverSignature(w, p) {
  const z = selkaZone(p.x),
    f = z > 0 ? selkaFight(w, z) : null
  return [
    z,
    p.selkaQuest,
    stationAt(p),
    Boolean(p.combat),
    f?.nonce,
    f?.until > w.time,
    waterPhase(w.time),
  ].join()
}
export function riverUpdate(w, p, put) {
  const t = w.time % SURGE_SECONDS
  const wait = Math.ceil((t < 75 ? 75 : t < 90 ? 90 : 120) - t)
  const clock = water(w.time) + ' · ' + tr(t < 75 ? 'journey.selka.toRise' : t < 90 ? 'journey.selka.toFlood' : 'journey.selka.toLow', { seconds: wait })
  put('#reedHint', selkaZone(p.x) === 0 ? clock : riverTask(w, p).hint)
}
