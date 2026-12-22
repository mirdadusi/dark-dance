import { t as tr, message, label as localName } from '../../i18n/index.js'
import { atVeyra } from '../dhoram/dhoram.js'
import { stops, orsavaZone, inOrsava, sunRegion } from './orsava-plan.js'
import { atScar, nearStop, scar, guideSafe, stopAction, inArena, sunSpeed } from './orsava.js'
import { travelCard, travelBook, routeList } from '../expedition-book.js'

const station = (p) => stops.findIndex((_, i) => nearStop(p, i))
const speakers = [null, 'iven', 'nima', 'sada']
export function bargeButton(p, free) {
  return travelCard(p, free, atScar(p), {
    dock: scar,
    command: 'barge:0',
    style: 'sun',
    destination: 'Orsava',
    crossing: tr('journey.orsava.crossToCinderSteps'),
    levels: '19–23',
  })
}
export function sunPrompt(w, p) {
  if (atScar(p)) return ['barge:0', tr('journey.orsava.boardTheBargeToOrsava')]
  if (!inOrsava(p.x)) return
  if(atVeyra(p))return ['cage:0',tr('journey.orsava.boardTheFreightCageToDhoram')]
  const i = station(p)
  if (i === -1) return
  if (speakers[i]) return ['compass', tr('quest.tales.talkTo') + localName(stops[i].name)]
  const label = message(stopAction(w, p, i))
  if (label) return [i ? 'sun:' + i : 'barge:1', label]
  if (i === 4 || i === 9)
    return ['compass', i === 4 ? tr('journey.orsava.kilnSealedReadCompass') : tr('journey.orsava.courtSealedReadCompass')]
}
const quest = [tr('quest.orsava.findNima'), 'Kiln of Mirrors', tr('quest.orsava.aFurnaceForTheSun')]
const seconds = (t) => Math.max(0, Math.ceil(t)) + 's'
export function sunTask(w, p) {
  const zone = orsavaZone(p.x)
  const q = p.sunQuest
  const { kiln, court, mirrors } = w.orsava
  const go = (i, hint, name = quest[q < 3 ? 0 : q === 3 ? 1 : 2]) => ({ i, name, hint })
  if (zone === 1) {
    if (kiln.fighting) {
      if (!inArena(p, zone)) return go(8, tr('journey.orsava.joinTheFightBeyondTheLock'), quest[1])
      if (kiln.echo > 0)
        return go(
          8,
          tr('journey.orsava.leaveThe') + [tr('journey.book.west'), tr('journey.book.middle'), tr('journey.book.east')][kiln.lane] + tr('journey.orsava.lane') + seconds(kiln.echo),
          ['Bolt', 'Fire', 'Frost', '', 'Storm'][kiln.spell] + tr('journey.orsava.reflection'),
        )
      return go(8, tr('journey.orsava.strikeTheManyFacedOne'), tr('journey.orsava.dodgeTheReflection'))
    }
    const i = mirrors.findIndex((n) => n < 2)
    if (i >= 0)
      return go(6 + i, tr('journey.eirn.turnThe') + localName(stops[6 + i].name).toLowerCase() + ' · ' + mirrors[i] + '/2', quest[1])
    if (q > 3) return go(5, tr('quest.orsava.returnToVeyra'), tr('journey.orsava.kilnCleared'))
    return go(
      8,
      kiln.until > w.time ? tr('journey.orsava.lockResetsIn') + seconds(kiln.until - w.time) : tr('journey.orsava.openTheCopperLock'),
    )
  }
  if (zone === 2) {
    if (court.fighting) {
      if (!inArena(p, zone)) return go(11, tr('journey.orsava.joinTheFightAtTheCage'))
      if (court.open > 0) return go(11, tr('journey.orsava.strikeAzra') + seconds(court.open), tr('journey.orsava.cageBroken'))
      return go(
        12 + court.anchor,
        p.tether
          ? tr('journey.orsava.holdStillUntilTheTurn')
          : court.held
          ? tr('journey.orsava.allyAnchoredStandReady')
          : tr('quest.orsava.holdThe') + localName(stops[12 + court.anchor].name).toLowerCase(),
        tr('journey.orsava.inversion') + seconds(court.turn),
      )
    }
    if (q > 4) return go(10, tr('quest.orsava.returnToVeyra'), tr('journey.orsava.courtCleared'))
    return go(
      11,
      court.until > w.time
        ? tr('journey.orsava.cageResetsIn') + seconds(court.until - w.time)
        : tr('journey.orsava.awakenAzraAtTheSolarCage'),
    )
  }
  if (!q) return go(1, tr('journey.orsava.meetGlassmakerIven'))
  if (q === 1) return go(2, guideSafe(w) ? tr('journey.orsava.speakWithNima') : tr('journey.orsava.slayTheMirrorHounds'))
  if (q === 2) return go(3, tr('journey.orsava.takeTheCompassToSada'))
  if (q === 3) return go(4, tr('journey.orsava.enterTheWestGate'))
  if (q === 4) return go(9, tr('journey.orsava.enterTheEastGate'))
  if (q === 5) return go(1, tr('journey.orsava.bringTheEmberToIven'))
  return go(0, tr('journey.orsava.sailHomeOrChallengeTheLords'), 'Sun-etched mantle')
}
export function sunObjective(w, p) {
  if(atVeyra(p))return [tr('journey.orsava.dhoramLv3237'),tr('journey.orsava.freightCageToKarstwatch')]
  const task = sunTask(w, p)
  const road = orsavaZone(p.x) === 0 && Math.abs(p.z) < 24
  return [road ? (sunSpeed(p, w.time) < 5 ? tr('journey.orsava.hotSandFindShade') : tr('journey.orsava.inTheShade')) : task.name, task.hint]
}
export function compassSpeaker(p) {
  const i = station(p)
  return speakers[i] || (p.sunQuest < 2 || p.sunQuest >= 5 ? 'iven' : 'sada')
}
export function compassBook(w, p) {
  const i = station(p),
    q = p.sunQuest,
    voice = compassSpeaker(p)
  const chapter = q < 3 ? 0 : q === 3 ? 1 : 2
  const goal = sunTask(w, p)
  const action = speakers[i] && message(stopAction(w, p, i))
  const reward = [
    [160, 330],
    [210, 420],
    [400, 610, 6],
  ][chapter]
  const dialogue = {
    iven:
      q === 6
        ? tr('journey.orsava.atDuskLookUpTheresOnly')
        : q === 5
        ? tr('journey.orsava.feelHowLightItIsAll')
        : tr('journey.orsava.iCountedThreeShadowsThisMorning'),
    nima:
      q === 0
        ? tr('journey.orsava.ivenSentYouNoThenGo')
        : q === 1 && !guideSafe(w)
        ? tr('journey.orsava.behindYouLookForTheRipple')
        : tr('journey.orsava.takeMyCompassTheNeedleIs'),
    sada:
      q < 2
        ? tr('journey.orsava.myPeopleMadeTheMirrorsBeneath')
        : q <= 3
        ? tr('journey.orsava.weDarkElvesKeptTheCity')
        : tr('journey.orsava.oneOfYouMustHoldThe'),
  }
  const guide = [
    tr('journey.orsava.followTheMovingShadeNorthDefeat'),
    tr('journey.orsava.turnEachMirrorTwiceOpenThe'),
    tr('journey.orsava.useTheGlowingAnchorAndStay'),
  ][chapter]
  const hint =
    i === 3 && q === 2
      ? tr('journey.orsava.giveSadaTheGlassCompassTo')
      : i === 2 && q === 1 && guideSafe(w)
      ? tr('journey.orsava.helpNimaUpTakeHerCompass')
      : q === 6
      ? tr('journey.orsava.yourMantleGrants6SpellPower')
      : q === 5
      ? tr('journey.orsava.returnTheEmberToIvenAt')
      : guide
  return travelBook(p, {
    style: 'glass',
    speaker: localName(stops[speakers.indexOf(voice)].name),
    continent: 'Orsava',
    chapter,
    title: quest[chapter],
    dialogue: dialogue[voice],
    hint,
    reward,
    claimed: q === 6 && tr('journey.orsava.claimedSunEtchedMantle'),
    action: action && ['sun:' + i, action],
    goal,
  })
}
export function compassRoutes(w, p) {
  const connecting = orsavaZone(p.x)===0 ? `<button class="cageCross" data-do="${atVeyra(p)?'cage:0':'guide:sun'+stops.length}" ${p.combat>0?'disabled':''}>
    ${atVeyra(p)?tr('journey.orsava.boardForDhoram'):tr('journey.orsava.dhoramLv3237')}<small>${atVeyra(p)?tr('journey.orsava.freeCrossingToKarstwatch'):tr('journey.orsava.walkToTheFreightCageIn')}</small></button>` : ''
  return routeList(w, p, {
    zone: orsavaZone(p.x),
    points: stops,
    goal: sunTask(w, p),
    near: nearStop,
    prompt: sunPrompt,
    guide: 'sun',
    gates: [0, 4, 5, 9, 10],
    action: 'compass',
    label: tr('journey.orsava.glassCompass') + sunRegion(p),
    style: 'sun',
    connecting,
    attribute: 'stop',
    status(i) {
      if (i === 6 || i === 7) {
        const n = w.orsava.mirrors[i - 6]
        return [n === 2, ' · ' + n + '/2']
      }
      return [(i === 4 && p.sunQuest >= 4) || (i === 9 && p.sunQuest >= 5)]
    },
  })
}
export function sunPanelKey(w, p) {
  const s = w.orsava
  return [
    p.sunQuest,
    atVeyra(p),
    orsavaZone(p.x),
    station(p),
    p.combat > 0,
    p.tether,
    guideSafe(w),
    ...s.mirrors,
    s.kiln.fighting,
    s.court.fighting,
    s.court.anchor,
    s.court.open > 0,
    s.court.held,
    s.kiln.until > w.time,
    s.court.until > w.time,
  ].join()
}
