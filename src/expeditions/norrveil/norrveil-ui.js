import { t as tr, message, label as localName } from '../../i18n/index.js'
import { atSkallvik } from '../lethra/lethra.js'
import { beacons, northZone, northRegion } from './norrveil-plan.js'
import { ridge, atRidge, nearBeacon, northAction, GLYPHS, starSafe } from './norrveil.js'
import { encounter, inChoir } from './norrveil-encounters.js'
import { travelCard, travelBook, routeList } from '../expedition-book.js'

const station = (p) => beacons.findIndex((_, i) => nearBeacon(p, i))
const chapters = [tr('quest.norrveil.whereTheStarsFell'), tr('journey.norrveil.theLastChord'), tr('journey.norrveil.aSkyRestored')]
const chapterFor = (q) => (q < 3 ? 0 : q === 3 ? 1 : 2)
const laneName = [tr('journey.book.west'), tr('journey.book.middle'), tr('journey.book.east')]
export function iceButton(p, free) {
  return travelCard(p, free, atRidge(p), {
    dock: ridge,
    command: 'ice:0',
    style: 'north',
    destination: 'Norrveil',
    crossing: tr('journey.norrveil.icebreakerToHushwater'),
    levels: '21–25',
  })
}
export function northPrompt(w, p) {
  if (atSkallvik(p)) return ['skiff:0', tr('journey.norrveil.boardTheIceSkiffToLethra')]
  if (atRidge(p)) return ['ice:0', tr('journey.norrveil.boardTheIcebreakerToNorrveil')]
  const i = station(p)
  if (i < 0) return
  if (i === 1 || i === 3) return ['starbook', tr('quest.tales.talkTo') + localName(beacons[i].name)]
  const text = message(northAction(w, p, i))
  if (text) return [i ? 'north:' + i : 'ice:1', text]
  if ((i === 9 && w.norrveil.abbey.fighting) || (i === 15 && w.norrveil.meridian.fighting)) return
  if ([2, 4, 9, 10, 15].includes(i)) return ['starbook', tr('journey.norrveil.consultTheStarChart')]
}
function bossTask(p, zone, fight) {
  const i = zone === 1 ? 9 : 15
  const name = zone === 1 ? 'The Hollow Cantor' : 'Hadrun, Eater of Stars'
  if (!inChoir(p, zone)) return { i, name, hint: tr('journey.norrveil.stepIntoTheArenaToJoin') }
  const { phase, remaining, lane } = fight
  const clock = ' · ' + Math.ceil(remaining) + 's'
  const warning = tr('journey.orsava.leaveThe') + laneName[lane] + tr('journey.norrveil.lane')
  const hint = {
    sing: tr('journey.norrveil.strikeBeforeTheChord'),
    chord: warning,
    surface: tr('journey.norrveil.shieldedWaitForTheWake'),
    wake: warning,
    dive: tr('journey.norrveil.castAtTheReflectionAvoid') + laneName[lane],
  }[phase]
  const title = { sing: tr('journey.norrveil.choir'), chord: tr('journey.norrveil.chord'), surface: tr('journey.norrveil.surface'), wake: tr('journey.norrveil.wake'), dive: tr('journey.norrveil.dive') }
  return { i, name: title[phase], hint: hint + clock }
}
export function northTask(w, p) {
  const q = p.northQuest
  const zone = northZone(p.x)
  const { organ, lantern } = w.norrveil
  const go = (i, hint, name = chapters[chapterFor(q)]) => ({ i, name, hint })
  if (zone > 0) {
    const fight = encounter(w, zone)
    if (fight.fighting) return bossTask(p, zone, fight)
    if (q > zone + 2) return go(zone === 1 ? 5 : 11, tr('quest.norrveil.returnToSkallvik'), tr('journey.norrveil.victory'))
    if (fight.until > w.time)
      return go(zone === 1 ? 9 : 15, tr('journey.norrveil.resetsIn') + Math.ceil(fight.until - w.time) + 's')
    if (zone === 1) {
      const pipe = GLYPHS[organ]
      return pipe
        ? go(pipe, tr('journey.norrveil.playThe') + localName(beacons[pipe].name) + ' · ' + organ + '/3')
        : go(9, tr('journey.norrveil.callTheCantorAtTheLectern'))
    }
    const { stand, carrier } = lantern
    if (stand === 2) return go(15, tr('journey.norrveil.awakenHadrunAtTheStarWell'))
    if (carrier === p.id) return go(13 + stand, tr('journey.norrveil.setTheLightOnThe') + localName(beacons[13 + stand].name))
    if (carrier) return go(13 + stand, tr('journey.norrveil.meetTheLanternBearerAtThe'))
    return go(12 + stand, tr('journey.norrveil.liftTheLightAtThe') + localName(beacons[12 + stand].name))
  }
  switch (q) {
    case 0:
      return go(1, tr('journey.norrveil.meetNavigatorYrsaInHushwater'))
    case 1:
      return go(2, starSafe(w) ? tr('quest.norrveil.recoverTheFallenStar') : tr('journey.norrveil.slayTheRimeboundGuards'))
    case 2:
      return go(3, tr('journey.norrveil.findTorvenInSkallvik'))
    case 3:
      return go(4, tr('journey.norrveil.enterTheTiltedAbbeyWest'))
    case 4:
      return go(10, tr('journey.norrveil.enterTheBlackMeridianEast'))
    case 5:
      return go(3, tr('journey.norrveil.takeTheLastStarToTorven'))
    default:
      return go(0, tr('journey.orsava.sailHomeOrChallengeTheLords'), 'Star mantle')
  }
}
export function northObjective(w, p) {
  if (atSkallvik(p)) return [tr('journey.norrveil.lethraLv3843'), tr('journey.norrveil.skiffToStillglass')]
  const { name, hint } = northTask(w, p)
  return [name, hint]
}
export function starSpeaker(p) {
  const i = station(p)
  return i === 1 || (i !== 3 && p.northQuest < 2) ? 'yrsa' : 'torven'
}
export function starBook(w, p) {
  const q = p.northQuest,
    i = station(p),
    chapter = chapterFor(q)
  const yrsa = starSpeaker(p) === 'yrsa'
  const speech = yrsa
    ? [
        tr('journey.norrveil.sorenSentThisChartFromAlderwick'),
        tr('journey.norrveil.youllHearItUnderTheIce'),
        tr('journey.norrveil.myFatherMadeThatLanternAsk'),
      ][Math.min(q, 2)]
    : [
        tr('journey.norrveil.yrsaKeepsTheChartsInHushwater'),
        tr('journey.norrveil.anEmptyLanternWillDoUs'),
        tr('journey.norrveil.aLittleWarmthAfterAllThese'),
        tr('journey.norrveil.moonSunStarITaughtThe'),
        tr('journey.norrveil.stayOffTheBrokenIceWhen'),
        tr('journey.norrveil.giveItHereOneThreadFor'),
        tr('journey.norrveil.lookUpINeverThoughtId'),
      ][q]
  const hint = [
    tr('journey.norrveil.defeatTheRimeboundGuardsOnThe'),
    tr('journey.norrveil.playMoonSunStarAtThe'),
    tr('journey.norrveil.relayTheLightAcrossThreeStands'),
  ][chapter]
  const text = (i === 1 || i === 3) && message(northAction(w, p, i))
  const finish =
    q === 5
      ? tr('journey.norrveil.returnToTorvenInSkallvikTo')
      : tr('journey.norrveil.theStarMantleGrants7Spell')
  return travelBook(p, {
    style: 'north',
    speaker: localName(beacons[yrsa ? 1 : 3].name),
    continent: 'Norrveil',
    chapter,
    title: chapters[chapter],
    dialogue: speech,
    hint: q >= 5 ? finish : hint,
    reward: [
      [180, 360],
      [240, 480],
      [450, 700, 7],
    ][chapter],
    claimed: q === 6 && tr('journey.norrveil.claimedStarMantle'),
    action: text && ['north:' + i, text],
    goal: northTask(w, p),
  })
}
export function starRoutes(w, p) {
  return routeList(w, p, {
    zone: northZone(p.x),
    points: beacons,
    goal: northTask(w, p),
    near: nearBeacon,
    prompt: northPrompt,
    guide: 'ice',
    connecting:
      northZone(p.x) === 0
        ? `<button class="skiffCross" data-do="${atSkallvik(p) ? 'skiff:0' : 'guide:ice' + beacons.length}" ${
            p.combat > 0 ? 'disabled' : ''
          }>
      ${atSkallvik(p) ? tr('journey.norrveil.boardForLethra') : tr('journey.norrveil.lethraLv3843')}<small>${
            atSkallvik(p) ? tr('journey.norrveil.freeCrossingToStillglass') : tr('journey.norrveil.walkToTheIceSkiffIn')
          }</small></button>`
        : '',
    gates: [0, 4, 5, 10, 11],
    action: 'starbook',
    label: tr('journey.norrveil.starChart') + northRegion(p),
    style: 'north',
    attribute: 'beacon',
    status(i) {
      if (GLYPHS.includes(i)) return [GLYPHS.indexOf(i) < w.norrveil.organ]
      if (i >= 12 && i <= 14) return [i < 12 + w.norrveil.lantern.stand]
      return [{ 1: 1, 2: 2, 4: 4, 10: 5, 3: 6 }[i] <= p.northQuest]
    },
  })
}
export function northPanelKey(w, p) {
  const { organ, lantern, abbey, meridian } = w.norrveil
  return [
    p.northQuest,
    northZone(p.x),
    station(p),
    atSkallvik(p),
    p.combat > 0,
    starSafe(w),
    organ,
    lantern.stand,
    lantern.carrier,
    abbey.fighting,
    meridian.fighting,
    abbey.until > w.time,
    meridian.until > w.time,
  ].join()
}
