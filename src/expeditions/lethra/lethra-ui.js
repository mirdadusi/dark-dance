import { t as tr, message, label as localName } from '../../i18n/index.js'
import { nearStation } from '../othrys/othrys.js'
import { atHalion } from '../avara/avara.js'
import { dials, lethraZone, lethraRegion, eclipseAt } from './lethra-plan.js'
import { nearDial, lethraAction, lethraCommand, lethraFight, lethraRewards, inLethraArena } from './lethra.js'
import { travelBook, routeList } from '../expedition-book.js'

const chapters = [
  [
    'An Hour Without Stars',
    tr('journey.lethra.atNoonIWatchedMyShadow'),
    tr('journey.lethra.readTheDrownedDialAtThe'),
  ],
  [
    'Vault of Parallax',
    tr('journey.lethra.twoMasksWaitAboveTheSplit'),
    tr('journey.lethra.moonInTheEastThenSun'),
  ],
  [
    'The Brass Meridian',
    tr('journey.lethra.iTookABearingFromThe'),
    tr('journey.lethra.mountTheLensInHalionTo'),
  ],
  [
    'Crown of Night',
    tr('journey.lethra.iHaveClosedTheseShuttersA'),
    tr('journey.lethra.passShadeEastWestCloseThe'),
  ],
]
const stages = [
  [1, tr('quest.lethra.readTheDrownedDial')],
  [2, tr('journey.lethra.findTheMissingHour')],
  [3, tr('quest.lethra.enterTheVaultOfParallax')],
  [8, tr('journey.lethra.mountTheLensAtHalion')],
  [9, tr('journey.lethra.setTheMeridianRing')],
  [10, tr('quest.lethra.enterTheCrownOfNight')],
  [17, tr('quest.lethra.alignTheLastShadow')],
]
const chapter = (q) => (q < 2 ? 0 : q === 2 ? 1 : q < 5 ? 2 : 3)
const stop = (p) => dials.findIndex((pt) => nearDial(p, pt.i))
const gates = [0, 3, 4, 10, 11, 15, 16]
const symbols = {
  moon: [7, tr('journey.lethra.moonLensEast')],
  sun: [6, tr('journey.lethra.sunLensWest')],
  east: [14, tr('journey.lethra.coverTheEastLight')],
  west: [13, tr('journey.lethra.passShadeWest')],
  shutterEast: [14, tr('journey.lethra.closeEastShutter')],
  shutterWest: [13, tr('journey.lethra.closeWestShutter')],
}
const seconds = (t) => Math.max(0, Math.ceil(t)) + 's'
export function lunarTask(w, p) {
  const z = lethraZone(p.x),
    q = p.lethraQuest
  const go = (i, hint, name = chapters[chapter(q)][0]) => ({ i, hint, name })
  if (!z) {
    if (q >= 4 && q < 7 && p.z > 0) return go(15, tr('journey.lethra.starGateToHalion'))
    if (q < 7) return go(...stages[q])
    const title = q === 7 ? tr('journey.lethra.theLastCrossing') : tr('journey.lethra.theHourRestored')
    return p.z < 0
      ? go(16, tr('journey.lethra.starGateToStillglass'), title)
      : go(0, q === 7 ? tr('journey.lethra.compareTheChartsInSkallvik') : tr('quest.norrveil.returnToSkallvik'), title)
  }
  const vault = z === 1,
    f = lethraFight(w, z),
    altar = vault ? 5 : 12
  if (!f.fighting) {
    if (q >= (vault ? 3 : 6)) return go(altar - 1, localName(dials[altar - 1].name), tr('journey.dhoram.cleared'))
    if (f.until > w.time) return go(altar, tr('journey.selka.resting') + seconds(f.until - w.time))
    return go(altar, vault ? tr('quest.orsava.awakenTheManyFacedOne') : tr('quest.orsava.awakenAzra'))
  }
  if (!inLethraArena(p, z)) return go(altar, tr('journey.lethra.enterTheGallery'))
  const timer = ' · ' + seconds(f.remaining)
  if (f.phase === 'strike')
    return go(
      altar,
      (vault ? tr('journey.lethra.strikeTheUnreflectedMask') : tr('journey.lethra.strikeAzra')) + timer,
      vault ? tr('journey.lethra.oneShadow') : tr('journey.lethra.totalEclipse'),
    )
  if (f.phase === 'warning')
    return go(vault ? 6 : 14, (vault ? tr('journey.lethra.shelterWest') : tr('journey.lethra.shelterEast')) + timer, tr('journey.lethra.flare'))
  if (f.phase === 'rest')
    return go(vault ? 7 : 14, (f.unassisted ? tr('journey.lethra.soloLeverReady') : tr('journey.lethra.takePosition')) + timer, tr('journey.selka.recovery'))
  const [station, hint] = symbols[f.phase]
  const east = vault ? 7 : 14
  if (station !== east) {
    if (f.duo && f.first === p.id) return go(east, tr('journey.dhoram.partnerAnswers') + timer, tr('journey.selka.holdPosition'))
    if (!f.duo && nearDial(p, east)) return go(east, tr('journey.selka.useTheSoloLever') + timer, 'Solo')
  }
  return go(station, hint + timer, f.duo ? tr('journey.dhoram.duet') : 'Solo')
}
export function lunarObjective(w, p) {
  if (p.othrysQuest === 7 && !lethraZone(p.x)) return ['The Last Turn', tr('journey.lethra.returnTheChartToYrsaIn')]
  if (atHalion(p)) return [tr('journey.lethra.avaraLv4449'), tr('journey.lethra.kiteFerryToKestrelRise')]
  const goal = lunarTask(w, p)
  return [goal.name, goal.hint]
}
export function lunarPrompt(w, p) {
  if (p.othrysQuest === 7 && nearStation(p, 19)) return ['cog:19', tr('journey.lethra.returnTheChartToYrsa')]
  if (atHalion(p)) return ['kite:0', tr('journey.lethra.boardTheKiteFerryToAvara')]
  const i = stop(p)
  if (i < 0) return
  const label = message(lethraAction(w, p, i))
  if (label) return [[1, 2, 8, 9, 17].includes(i) ? 'orrery' : lethraCommand(w, i), label]
  if ([1, 2, 3, 8, 9, 10, 15, 16, 17].includes(i)) return ['orrery', tr('journey.lethra.readTheLunarCharts')]
}
export const lunarSpeaker = (p) => (p.lethraQuest < 3 ? 'astronomer' : 'yrsa')

// A single polar drawing for both puzzles. Artwork and text share the same
// state. No canvas hit testing, drag gesture or color perception required.
const bearings = [tr('journey.lethra.n'), tr('journey.lethra.ne'), tr('journey.lethra.e'), tr('journey.lethra.se'), tr('journey.lethra.s'), tr('journey.lethra.sw'), tr('journey.lethra.w'), tr('journey.lethra.nw')]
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
    ? key(21, '↶', tr('journey.lethra.turnLeft')) + key(23, tr('journey.lethra.lock')) + key(22, '↷', tr('journey.lethra.turnRight'))
    : key(18, 'V') + key(19, 'VII') + key(20, 'IX')
  return (
    '<section class="lunarDial" aria-label="' +
    (ring ? tr('journey.lethra.meridianRing') : tr('journey.lethra.belfryClock')) +
    '">' +
    graphic +
    '<div><output aria-live="polite">' +
    (ring ? tr('journey.lethra.needle') + bearings[bearing] + tr('journey.lethra.starNw') : tr('journey.lethra.lakeVMirrorAtXii')) +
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
    hint += tr('journey.lethra.tradeEverySecondCueWithA')
  let controls
  if (q === 1 && i === 2) {
    title = tr('quest.lethra.theMissingHour')
    dialogue = tr('journey.lethra.theLakeShowsFiveTheTower')
    hint = tr('journey.lethra.chooseTheReflectedHour')
    controls = instrument(false, 0)
  }
  if (q === 4 && i === 9) {
    title = tr('journey.lethra.theMeridianRing')
    dialogue = tr('journey.lethra.oneMarkWestOfNorthThere')
    hint = tr('journey.lethra.turnTheNeedleThenLockIt')
    controls = instrument(true, p.bearing)
  }
  if (q >= 6) {
    title = q === 8 ? tr('journey.lethra.theHourRestored') : 'An Hour Without Stars'
    dialogue =
      q === 6
        ? tr('journey.lethra.theRoofIsOpenPutThe')
        : tr('journey.lethra.iThoughtWeHadLostAn')
    hint =
      q === 6
        ? tr('journey.lethra.outsideTheCrownFindTheRestored')
        : q === 7
        ? tr('journey.lethra.useTheStarGateInHalion')
        : tr('journey.lethra.yourChartsAgreeBothGuardiansCan')
  }
  const label = i >= 0 && message(lethraAction(w, p, i))
  return travelBook(p, {
    style: 'lunar',
    speaker: q < 3 ? tr('journey.lethra.sorenCourtAstronomer') : tr('journey.lethra.yrsaNavigator'),
    continent: 'Lethra',
    chapter: n,
    chapters: 4,
    title,
    dialogue,
    hint,
    reward: lethraRewards[n],
    claimed: q >= 6 ? tr('journey.lethra.fourChaptersClaimed') : null,
    action: label && !controls && !(p.combat > 0 && gates.includes(i)) ? [lethraCommand(w, i), label] : null,
    controls,
    goal: lunarTask(w, p),
  })
}
function skyClock(time) {
  const e = eclipseAt(time)
  return (e.totality ? tr('journey.lethra.totalityEndsIn') : tr('journey.lethra.eclipseIn')) + seconds(e.remaining)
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
    label: lethraRegion(p) + tr('journey.lethra.lunarCharts'),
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
          nearStation(p, 19) ? tr('journey.lethra.returnTheChartToYrsa') : tr('journey.lethra.findYrsasOriginalChart')
        }</small></button>`
          : ''
      }
      <button class="kiteCross" data-do="${atHalion(p) ? 'kite:0' : 'guide:dial' + dials.length}" ${
          p.combat > 0 ? 'disabled' : ''
        }>
      ${atHalion(p) ? tr('journey.lethra.boardForAvara') : tr('journey.lethra.avaraLv4449')}
      <small>${
        atHalion(p) ? tr('journey.lethra.freeKiteFerryToKestrelRise') : tr('journey.lethra.walkToTheKiteFerryIn')
      }</small></button>`,
    status(i) {
      return [
        { 1: 1, 2: 2, 3: 3, 8: 4, 9: 5, 10: 6, 17: 7 }[i] <= p.lethraQuest,
        (i === 15 || i === 16) && p.lethraQuest < 4 ? tr('journey.lethra.sealed') : '',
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
